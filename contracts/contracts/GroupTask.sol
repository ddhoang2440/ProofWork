// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/AccessControl.sol";

contract GroupTask is AccessControl {
    bytes32 public constant AGENT_ROLE = keccak256("AGENT_ROLE");

    enum TaskStatus { Pending, Submitted, Confirmed, Rejected }

    struct Task {
        uint256 id;
        uint256 groupId;
        string title;
        TaskStatus status;
        address creator;      // người tạo task = người nộp bằng chứng
        bytes32 proofHash;
        uint256 confirmCount; // 0 hoặc 1 (agent đã confirm)
        uint256 rejectCount;  // 0 hoặc 1 (agent đã reject)
    }

    struct Certificate {
        uint256 taskId;
        string title;
        address assignee;
        uint256 completedAt;
    }

    uint256 public nextGroupId = 1;
    uint256 public nextTaskId = 1;

    mapping(uint256 => address) public groupCreators;
    mapping(uint256 => mapping(address => bool)) public groupMembers;
    mapping(uint256 => Task) private tasks;
    mapping(uint256 => Certificate) private certificates;
    mapping(uint256 => uint256[]) private groupTasks;

    // Tên event khớp 100% yêu cầu
    event GroupCreated(uint256 indexed groupId, string name);
    event TaskCreated(uint256 indexed taskId, uint256 indexed groupId, string title);
    event TaskSubmitted(uint256 indexed taskId, bytes32 proofHash);
    event TaskConfirmed(uint256 indexed taskId);
    event TaskRejected(uint256 indexed taskId, string reason);

    constructor() {
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
    }

    // 1. createGroup(string name) -> uint256 groupId
    //    Caller trở thành creator và được đánh dấu là member.
    function createGroup(string calldata name) external returns (uint256) {
        uint256 groupId = nextGroupId++;
        groupCreators[groupId] = msg.sender;
        groupMembers[groupId][msg.sender] = true;
        emit GroupCreated(groupId, name);
        return groupId;
    }

    // 2. createTask(uint256 groupId, string title) -> uint256 taskId
    //    Chỉ member group được tạo task.
    function createTask(uint256 groupId, string calldata title) external returns (uint256) {
        require(groupCreators[groupId] != address(0), "Group does not exist");
        require(groupMembers[groupId][msg.sender], "Not a group member");

        uint256 taskId = nextTaskId++;
        tasks[taskId] = Task({
            id: taskId,
            groupId: groupId,
            title: title,
            status: TaskStatus.Pending,
            creator: msg.sender,
            proofHash: bytes32(0),
            confirmCount: 0,
            rejectCount: 0
        });

        groupTasks[groupId].push(taskId);
        emit TaskCreated(taskId, groupId, title);
        return taskId;
    }

    // 3. submitEvidence(uint256 taskId, bytes32 proofHash)
    //    Chỉ creator task, task phải Pending.
    function submitEvidence(uint256 taskId, bytes32 proofHash) external {
        Task storage t = tasks[taskId];
        require(msg.sender == t.creator, "Only task creator can submit");
        require(t.status == TaskStatus.Pending, "Task not Pending");

        t.proofHash = proofHash;
        t.status = TaskStatus.Submitted;
        emit TaskSubmitted(taskId, proofHash);
    }

    // 4. confirmCompletion(uint256 taskId)
    //    onlyRole(AGENT_ROLE), task phải Submitted, emit TaskConfirmed.
    function confirmCompletion(uint256 taskId) external onlyRole(AGENT_ROLE) {
        Task storage t = tasks[taskId];
        require(t.status == TaskStatus.Submitted, "Task not Submitted");

        t.status = TaskStatus.Confirmed;
        t.confirmCount = 1;
        certificates[taskId] = Certificate(
            taskId,
            t.title,
            t.creator,
            block.timestamp
        );
        emit TaskConfirmed(taskId);
    }

    // 5. rejectCompletion(uint256 taskId, string reason)
    //    onlyRole(AGENT_ROLE), task phải Submitted, emit TaskRejected.
    function rejectCompletion(uint256 taskId, string calldata reason)
        external
        onlyRole(AGENT_ROLE)
    {
        Task storage t = tasks[taskId];
        require(t.status == TaskStatus.Submitted, "Task not Submitted");

        t.status = TaskStatus.Rejected;
        t.rejectCount = 1;
        emit TaskRejected(taskId, reason);
    }

    // 6. getTask(uint256 taskId) -> Task
    function getTask(uint256 taskId) external view returns (Task memory) {
        return tasks[taskId];
    }

    // 7. getTasksByGroup(uint256 groupId) -> uint256[]
    function getTasksByGroup(uint256 groupId)
        external
        view
        returns (uint256[] memory)
    {
        return groupTasks[groupId];
    }

    // 8. getCertificate(uint256 taskId) -> Certificate
    //    Chỉ trả khi task Confirmed.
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

    // 9. grantAgentRole(address agent)
    //    onlyRole(DEFAULT_ADMIN_ROLE)
    function grantAgentRole(address agent)
        external
        onlyRole(DEFAULT_ADMIN_ROLE)
    {
        grantRole(AGENT_ROLE, agent);
    }
}