// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/AccessControl.sol";

contract GroupTask is AccessControl {
    bytes32 public constant AGENT_ROLE = keccak256("AGENT_ROLE");

    enum TaskStatus { Pending, Submitted, Confirmed, Rejected }

    struct Group {
        uint256 id;
        string name;
        address creator;
        address[] members;
        uint256 completedCount;
    }

    struct Task {
        uint256 id;
        uint256 groupId;
        string title;
        string description;
        TaskStatus status;
        address creator;      // nhóm trưởng / người tạo task
        address assignee;     // thành viên được giao task & nộp bằng chứng
        string evidence;      // link file/commit URL hoặc hash chuỗi
        bytes32 proofHash;    // hash của bằng chứng
        uint256 confirmCount;
        uint256 rejectCount;
        string rejectReason;
    }

    struct Certificate {
        uint256 taskId;
        uint256 groupId;
        string title;
        address assignee;
        address[] verifiers;
        uint256 completedAt;
    }

    uint256 public nextGroupId = 1;
    uint256 public nextTaskId = 1;

    mapping(uint256 => Group) private groups;
    mapping(uint256 => mapping(address => bool)) public groupMembers;
    mapping(uint256 => Task) private tasks;
    mapping(uint256 => Certificate) private certificates;
    mapping(uint256 => uint256[]) private groupTasks;
    mapping(address => uint256[]) private userCertificates;

    // Tracking chữ ký xác nhận / từ chối theo từng task
    mapping(uint256 => mapping(address => bool)) public hasConfirmed;
    mapping(uint256 => mapping(address => bool)) public hasRejected;
    mapping(uint256 => address[]) private taskConfirmers;
    mapping(uint256 => address[]) private taskRejecters;

    // Event giữ đúng tên cốt lõi + bổ sung thông tin cần thiết
    event GroupCreated(uint256 indexed groupId, string name, address indexed creator, address[] members);
    event MemberAdded(uint256 indexed groupId, address indexed member);
    event TaskCreated(uint256 indexed taskId, uint256 indexed groupId, string title, address indexed assignee);
    event TaskSubmitted(uint256 indexed taskId, address indexed assignee, string evidence, bytes32 proofHash);
    event TaskConfirmSigned(uint256 indexed taskId, address indexed signer, uint256 confirmCount);
    event TaskRejectSigned(uint256 indexed taskId, address indexed signer, string reason, uint256 rejectCount);
    event TaskConfirmed(uint256 indexed taskId);
    event TaskRejected(uint256 indexed taskId, string reason);

    constructor() {
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
    }

    // 1. Tạo nhóm kèm danh sách thành viên (tự động thêm creator nếu chưa có trong danh sách)
    function createGroup(string calldata name, address[] calldata members)
        external
        returns (uint256)
    {
        require(bytes(name).length > 0, "Group name required");

        uint256 groupId = nextGroupId++;
        Group storage g = groups[groupId];
        g.id = groupId;
        g.name = name;
        g.creator = msg.sender;

        // Luôn thêm creator vào nhóm trước
        groupMembers[groupId][msg.sender] = true;
        g.members.push(msg.sender);

        // Thêm các thành viên được truyền vào (bỏ qua địa chỉ 0 hoặc trùng lặp)
        for (uint256 i = 0; i < members.length; i++) {
            address m = members[i];
            if (m != address(0) && !groupMembers[groupId][m]) {
                groupMembers[groupId][m] = true;
                g.members.push(m);
            }
        }

        emit GroupCreated(groupId, name, msg.sender, g.members);
        return groupId;
    }

    // Bổ sung thêm thành viên sau khi tạo nhóm (chỉ trưởng nhóm)
    function addMember(uint256 groupId, address member) external {
        require(groups[groupId].creator != address(0), "Group does not exist");
        require(msg.sender == groups[groupId].creator, "Only group creator");
        require(member != address(0), "Invalid member address");
        require(!groupMembers[groupId][member], "Already a member");

        groupMembers[groupId][member] = true;
        groups[groupId].members.push(member);
        emit MemberAdded(groupId, member);
    }

    // 2. Tạo task giao cho một thành viên trong nhóm
    function createTask(
        uint256 groupId,
        string calldata title,
        string calldata description,
        address assignee
    ) external returns (uint256) {
        require(groups[groupId].creator != address(0), "Group does not exist");
        require(groupMembers[groupId][msg.sender], "Not a group member");
        require(groupMembers[groupId][assignee], "Assignee not in group");
        require(bytes(title).length > 0, "Title required");

        uint256 taskId = nextTaskId++;
        tasks[taskId] = Task({
            id: taskId,
            groupId: groupId,
            title: title,
            description: description,
            status: TaskStatus.Pending,
            creator: msg.sender,
            assignee: assignee,
            evidence: "",
            proofHash: bytes32(0),
            confirmCount: 0,
            rejectCount: 0,
            rejectReason: ""
        });

        groupTasks[groupId].push(taskId);
        emit TaskCreated(taskId, groupId, title, assignee);
        return taskId;
    }

    // 3. Thành viên được giao task nộp bằng chứng (URL / commit / hash)
    function submitEvidence(
        uint256 taskId,
        string calldata evidence,
        bytes32 proofHash
    ) external {
        Task storage t = tasks[taskId];
        require(t.id != 0, "Task does not exist");
        require(msg.sender == t.assignee, "Only assignee can submit");
        require(
            t.status == TaskStatus.Pending || t.status == TaskStatus.Rejected,
            "Task cannot be submitted"
        );
        require(
            bytes(evidence).length > 0 || proofHash != bytes32(0),
            "Evidence required"
        );

        // Reset phiếu cũ nếu nộp lại sau khi bị Rejected
        if (t.status == TaskStatus.Rejected) {
            _resetVotes(taskId, t);
        }

        t.evidence = evidence;
        t.proofHash = proofHash != bytes32(0) ? proofHash : keccak256(bytes(evidence));
        t.status = TaskStatus.Submitted;
        t.rejectReason = "";

        emit TaskSubmitted(taskId, msg.sender, t.evidence, t.proofHash);
    }

    // 4. Ký xác nhận hoàn thành:
    //    - Cho phép thành viên trong nhóm (trừ assignee) HOẶC AI Agent (AGENT_ROLE)
    //    - Đủ 2 chữ ký confirm -> TaskConfirmed + tạo Certificate
    function confirmCompletion(uint256 taskId) external {
        Task storage t = tasks[taskId];
        require(t.id != 0, "Task does not exist");
        require(t.status == TaskStatus.Submitted, "Task not Submitted");

        bool isAgent = hasRole(AGENT_ROLE, msg.sender);
        bool isMember = groupMembers[t.groupId][msg.sender];
        require(isAgent || isMember, "Not authorized to confirm");
        require(msg.sender != t.assignee, "Assignee cannot self-confirm");
        require(!hasConfirmed[taskId][msg.sender], "Already confirmed");
        require(!hasRejected[taskId][msg.sender], "Already rejected");

        hasConfirmed[taskId][msg.sender] = true;
        taskConfirmers[taskId].push(msg.sender);
        t.confirmCount++;

        emit TaskConfirmSigned(taskId, msg.sender, t.confirmCount);

        if (t.confirmCount >= 2) {
            t.status = TaskStatus.Confirmed;
            groups[t.groupId].completedCount++;

            certificates[taskId] = Certificate({
                taskId: taskId,
                groupId: t.groupId,
                title: t.title,
                assignee: t.assignee,
                verifiers: taskConfirmers[taskId],
                completedAt: block.timestamp
            });
            userCertificates[t.assignee].push(taskId);

            emit TaskConfirmed(taskId);
        }
    }

    // 5. Từ chối xác nhận kèm lý do:
    //    - Cho phép thành viên trong nhóm (trừ assignee) HOẶC AI Agent (AGENT_ROLE)
    //    - Đủ 2 chữ ký reject -> TaskRejected (ưu tiên ghi đè)
    function rejectCompletion(uint256 taskId, string calldata reason) external {
        Task storage t = tasks[taskId];
        require(t.id != 0, "Task does not exist");
        require(t.status == TaskStatus.Submitted, "Task not Submitted");

        bool isAgent = hasRole(AGENT_ROLE, msg.sender);
        bool isMember = groupMembers[t.groupId][msg.sender];
        require(isAgent || isMember, "Not authorized to reject");
        require(msg.sender != t.assignee, "Assignee cannot self-reject");
        require(!hasRejected[taskId][msg.sender], "Already rejected");
        require(!hasConfirmed[taskId][msg.sender], "Already confirmed");

        hasRejected[taskId][msg.sender] = true;
        taskRejecters[taskId].push(msg.sender);
        t.rejectCount++;
        t.rejectReason = reason;

        emit TaskRejectSigned(taskId, msg.sender, reason, t.rejectCount);

        if (t.rejectCount >= 2) {
            t.status = TaskStatus.Rejected;
            emit TaskRejected(taskId, reason);
        }
    }

    function _resetVotes(uint256 taskId, Task storage t) internal {
        address[] storage cList = taskConfirmers[taskId];
        for (uint256 i = 0; i < cList.length; i++) {
            hasConfirmed[taskId][cList[i]] = false;
        }
        delete taskConfirmers[taskId];

        address[] storage rList = taskRejecters[taskId];
        for (uint256 i = 0; i < rList.length; i++) {
            hasRejected[taskId][rList[i]] = false;
        }
        delete taskRejecters[taskId];

        t.confirmCount = 0;
        t.rejectCount = 0;
    }

    // 6. Xem thông tin nhóm
    function getGroup(uint256 groupId) external view returns (Group memory) {
        require(groups[groupId].creator != address(0), "Group does not exist");
        return groups[groupId];
    }

    // 7. Xem chi tiết task
    function getTask(uint256 taskId) external view returns (Task memory) {
        return tasks[taskId];
    }

    // 8. Lấy danh sách taskId của group
    function getTasksByGroup(uint256 groupId)
        external
        view
        returns (uint256[] memory)
    {
        return groupTasks[groupId];
    }

    // 9. Xem chứng chỉ của 1 task (chỉ khi Confirmed)
    function getCertificate(uint256 taskId)
        external
        view
        returns (Certificate memory)
    {
        require(
            tasks[taskId].status == TaskStatus.Confirmed,
            "Task not Confirmed"
        );
        return certificates[taskId];
    }

    // 10. Tra cứu danh sách taskId đã có chứng chỉ của một địa chỉ ví (màn 3)
    function getCertificatesByUser(address user)
        external
        view
        returns (uint256[] memory)
    {
        return userCertificates[user];
    }

    // 11. Cấp quyền AGENT_ROLE
    function grantAgentRole(address agent)
        external
        onlyRole(DEFAULT_ADMIN_ROLE)
    {
        grantRole(AGENT_ROLE, agent);
    }
}
