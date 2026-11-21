import { expect } from "chai";
import { ethers } from "hardhat";
import { loadFixture } from "@nomicfoundation/hardhat-toolbox/network-helpers";

describe("GroupTask", function () {
  async function deployFixture() {
    const [owner, agent, member1] = await ethers.getSigners();
    const GroupTask = await ethers.getContractFactory("GroupTask");
    const contract = await GroupTask.deploy();
    await contract.grantAgentRole(agent.address);

    // owner tạo group -> owner tự động là member
    await contract.createGroup("Test Group");
    // owner là member -> tạo task OK
    await contract.createTask(1, "Test Task");

    return { contract, owner, agent, member1 };
  }

  it("1. createGroup thành công + emit event", async function () {
    const { contract } = await loadFixture(deployFixture);
    await expect(contract.createGroup("Group 2"))
      .to.emit(contract, "GroupCreated")
      .withArgs(2, "Group 2");
  });

  it("2. createTask thành công (member)", async function () {
    const { contract, owner } = await loadFixture(deployFixture);
    await expect(contract.createTask(1, "Task 2"))
      .to.emit(contract, "TaskCreated")
      .withArgs(2, 1, "Task 2");
    const task = await contract.getTask(2);
    expect(task.title).to.equal("Task 2");
    expect(task.creator).to.equal(owner.address);
  });

  it("2b. createTask bởi non-member -> revert", async function () {
    const { contract, member1 } = await loadFixture(deployFixture);
    await expect(
      contract.connect(member1).createTask(1, "Hack")
    ).to.be.revertedWith("Not a group member");
  });

  it("3. submitEvidence thành công (creator)", async function () {
    const { contract, owner } = await loadFixture(deployFixture);
    const hash = ethers.id("proof");
    await expect(contract.submitEvidence(1, hash))
      .to.emit(contract, "TaskSubmitted")
      .withArgs(1, hash);
    const task = await contract.getTask(1);
    expect(task.status).to.equal(1); // Submitted
  });

  it("3b. submitEvidence bởi non-creator -> revert", async function () {
    const { contract, member1 } = await loadFixture(deployFixture);
    await expect(
      contract.connect(member1).submitEvidence(1, ethers.id("proof"))
    ).to.be.revertedWith("Only task creator can submit");
  });

  it("4. confirmCompletion bởi agent -> thành công + certificate", async function () {
    const { contract, agent } = await loadFixture(deployFixture);
    await contract.submitEvidence(1, ethers.id("proof"));
    await expect(contract.connect(agent).confirmCompletion(1))
      .to.emit(contract, "TaskConfirmed")
      .withArgs(1);
    const task = await contract.getTask(1);
    expect(task.status).to.equal(2); // Confirmed
    const cert = await contract.getCertificate(1);
    expect(cert.taskId).to.equal(1);
  });

  it("5. confirmCompletion bởi non-agent -> revert", async function () {
    const { contract, owner, member1 } = await loadFixture(deployFixture);
    await contract.submitEvidence(1, ethers.id("proof"));
    const AGENT_ROLE = await contract.AGENT_ROLE();
    await expect(contract.confirmCompletion(1))
      .to.be.revertedWithCustomError(contract, "AccessControlUnauthorizedAccount")
      .withArgs(owner.address, AGENT_ROLE);
    await expect(contract.connect(member1).confirmCompletion(1))
      .to.be.revertedWithCustomError(contract, "AccessControlUnauthorizedAccount")
      .withArgs(member1.address, AGENT_ROLE);
  });

  it("6. confirmCompletion khi chưa Submitted -> revert", async function () {
    const { contract, agent } = await loadFixture(deployFixture);
    await expect(contract.connect(agent).confirmCompletion(1))
      .to.be.revertedWith("Task not Submitted");
  });

  it("7. rejectCompletion bởi agent -> thành công + emit reason", async function () {
    const { contract, agent } = await loadFixture(deployFixture);
    await contract.submitEvidence(1, ethers.id("proof"));
    await expect(contract.connect(agent).rejectCompletion(1, "Bad proof"))
      .to.emit(contract, "TaskRejected")
      .withArgs(1, "Bad proof");
    const task = await contract.getTask(1);
    expect(task.status).to.equal(3); // Rejected
  });

  it("7b. rejectCompletion bởi non-agent -> revert", async function () {
    const { contract } = await loadFixture(deployFixture);
    await contract.submitEvidence(1, ethers.id("proof"));
    await expect(contract.rejectCompletion(1, "x")).to.be.revertedWithCustomError(
      contract,
      "AccessControlUnauthorizedAccount"
    );
  });

  it("8. getCertificate khi chưa Confirmed -> revert", async function () {
    const { contract } = await loadFixture(deployFixture);
    await expect(contract.getCertificate(1)).to.be.revertedWith("Task not Confirmed");
  });
});