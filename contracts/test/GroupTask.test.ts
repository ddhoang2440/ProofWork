import { expect } from "chai";
import { ethers } from "hardhat";
import { loadFixture } from "@nomicfoundation/hardhat-toolbox/network-helpers";

describe("GroupTask", function () {
  async function deployFixture() {
    const [owner, agent, member2, member3, outsider] = await ethers.getSigners();
    const GroupTask = await ethers.getContractFactory("GroupTask");
    const contract = await GroupTask.deploy();
    await contract.grantAgentRole(agent.address);

    // owner tạo group gồm 3 thành viên: owner, member2, member3
    await contract.createGroup("Test Group", [
      owner.address,
      member2.address,
      member3.address,
    ]);

    // owner tạo task giao cho member2
    await contract.createTask(
      1,
      "Build Frontend",
      "Hoàn thiện 3 màn hình React + ethers v6",
      member2.address
    );

    return { contract, owner, agent, member2, member3, outsider };
  }

  it("1. createGroup thành công kèm 3 thành viên + emit event", async function () {
    const { contract, owner, member2, member3 } = await loadFixture(deployFixture);
    const group = await contract.getGroup(1);
    expect(group.name).to.equal("Test Group");
    expect(group.members).to.deep.equal([owner.address, member2.address, member3.address]);

    await expect(contract.createGroup("Group 2", [member2.address]))
      .to.emit(contract, "GroupCreated")
      .withArgs(2, "Group 2", owner.address, [owner.address, member2.address]);
  });

  it("1b. addMember thêm thành viên mới vào group", async function () {
    const { contract, outsider } = await loadFixture(deployFixture);
    await expect(contract.addMember(1, outsider.address))
      .to.emit(contract, "MemberAdded")
      .withArgs(1, outsider.address);
    expect(await contract.groupMembers(1, outsider.address)).to.equal(true);
  });

  it("2. createTask giao cho member trong group thành công", async function () {
    const { contract, owner, member3 } = await loadFixture(deployFixture);
    await expect(
      contract.createTask(1, "Task 2", "Mô tả task 2", member3.address)
    )
      .to.emit(contract, "TaskCreated")
      .withArgs(2, 1, "Task 2", member3.address);

    const task = await contract.getTask(2);
    expect(task.title).to.equal("Task 2");
    expect(task.creator).to.equal(owner.address);
    expect(task.assignee).to.equal(member3.address);
  });

  it("2b. createTask giao cho người ngoài nhóm hoặc gọi bởi non-member -> revert", async function () {
    const { contract, member2, outsider } = await loadFixture(deployFixture);
    await expect(
      contract.createTask(1, "Invalid Assignee", "Desc", outsider.address)
    ).to.be.revertedWith("Assignee not in group");

    await expect(
      contract.connect(outsider).createTask(1, "Hack", "Desc", member2.address)
    ).to.be.revertedWith("Not a group member");
  });

  it("3. submitEvidence bởi assignee -> thành công", async function () {
    const { contract, member2 } = await loadFixture(deployFixture);
    const url = "https://github.com/org/repo/commit/123456";
    const hash = ethers.id(url);

    await expect(contract.connect(member2).submitEvidence(1, url, hash))
      .to.emit(contract, "TaskSubmitted")
      .withArgs(1, member2.address, url, hash);

    const task = await contract.getTask(1);
    expect(task.status).to.equal(1); // Submitted
    expect(task.evidence).to.equal(url);
  });

  it("3b. submitEvidence bởi người không được giao task -> revert", async function () {
    const { contract, owner } = await loadFixture(deployFixture);
    await expect(
      contract.connect(owner).submitEvidence(1, "https://link", ethers.id("proof"))
    ).to.be.revertedWith("Only assignee can submit");
  });

  it("4. confirmCompletion đủ 2 chữ ký (Agent + Member) -> Confirmed + cấp Certificate", async function () {
    const { contract, owner, agent, member2 } = await loadFixture(deployFixture);
    await contract.connect(member2).submitEvidence(1, "https://github.com/pr/1", ethers.id("pr1"));

    // Chữ ký 1: Agent
    await expect(contract.connect(agent).confirmCompletion(1))
      .to.emit(contract, "TaskConfirmSigned")
      .withArgs(1, agent.address, 1);

    let task = await contract.getTask(1);
    expect(task.status).to.equal(1); // Vẫn Submitted vì mới 1/2

    // Chữ ký 2: Member (owner)
    await expect(contract.connect(owner).confirmCompletion(1))
      .to.emit(contract, "TaskConfirmed")
      .withArgs(1);

    task = await contract.getTask(1);
    expect(task.status).to.equal(2); // Confirmed

    const cert = await contract.getCertificate(1);
    expect(cert.taskId).to.equal(1);
    expect(cert.assignee).to.equal(member2.address);
    expect(cert.verifiers).to.deep.equal([agent.address, owner.address]);

    const userCerts = await contract.getCertificatesByUser(member2.address);
    expect(userCerts.map((id) => Number(id))).to.deep.equal([1]);
  });

  it("4b. Assignee tự confirm task của mình -> revert", async function () {
    const { contract, member2 } = await loadFixture(deployFixture);
    await contract.connect(member2).submitEvidence(1, "https://github.com/pr/1", ethers.id("pr1"));
    await expect(
      contract.connect(member2).confirmCompletion(1)
    ).to.be.revertedWith("Assignee cannot self-confirm");
  });

  it("5. confirmCompletion bởi người ngoài nhóm & không có AGENT_ROLE -> revert", async function () {
    const { contract, member2, outsider } = await loadFixture(deployFixture);
    await contract.connect(member2).submitEvidence(1, "https://github.com/pr/1", ethers.id("pr1"));
    await expect(
      contract.connect(outsider).confirmCompletion(1)
    ).to.be.revertedWith("Not authorized to confirm");
  });

  it("6. confirmCompletion khi chưa Submitted -> revert", async function () {
    const { contract, agent } = await loadFixture(deployFixture);
    await expect(contract.connect(agent).confirmCompletion(1)).to.be.revertedWith(
      "Task not Submitted"
    );
  });

  it("7. Cơ chế ghi đè: Agent confirm nhưng 2 member reject -> Rejected", async function () {
    const { contract, owner, agent, member2, member3 } = await loadFixture(deployFixture);
    await contract.connect(member2).submitEvidence(1, "https://github.com/pr/1", ethers.id("pr1"));

    // Agent confirm trước
    await contract.connect(agent).confirmCompletion(1);

    // 2 member reject
    await contract.connect(owner).rejectCompletion(1, "Chưa đủ test");
    await expect(contract.connect(member3).rejectCompletion(1, "Sai giao diện"))
      .to.emit(contract, "TaskRejected")
      .withArgs(1, "Sai giao diện");

    const task = await contract.getTask(1);
    expect(task.status).to.equal(3); // Rejected
  });

  it("7b. Cơ chế ghi đè: Agent reject nhưng 2 member confirm -> vẫn Confirmed", async function () {
    const { contract, owner, agent, member2, member3 } = await loadFixture(deployFixture);
    await contract.connect(member2).submitEvidence(1, "https://github.com/pr/1", ethers.id("pr1"));

    // Agent reject
    await contract.connect(agent).rejectCompletion(1, "Link khó đọc");

    // 2 member confirm
    await contract.connect(owner).confirmCompletion(1);
    await expect(contract.connect(member3).confirmCompletion(1))
      .to.emit(contract, "TaskConfirmed")
      .withArgs(1);

    const task = await contract.getTask(1);
    expect(task.status).to.equal(2); // Confirmed
  });

  it("8. getCertificate khi chưa Confirmed -> revert", async function () {
    const { contract } = await loadFixture(deployFixture);
    await expect(contract.getCertificate(1)).to.be.revertedWith("Task not Confirmed");
  });
});
