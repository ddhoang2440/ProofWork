import { ethers } from "hardhat";
import * as fs from "fs";
import * as path from "path";
import * as dotenv from "dotenv";
dotenv.config();

async function main() {
  const addressPath = path.join(__dirname, "../../shared/addresses.json");
  if (!fs.existsSync(addressPath)) {
    throw new Error("Chưa có addresses.json. Chạy `npm run deploy:fuji` trước.");
  }
  const addresses = JSON.parse(fs.readFileSync(addressPath, "utf8"));
  const contractAddress = addresses["43113"];
  if (!contractAddress) throw new Error("Chưa có địa chỉ contract cho chain 43113");

  const signers = await ethers.getSigners();
  const creator = signers[0];
  const provider = creator.provider!;

  // Lấy thêm ví thành viên (từ env hoặc tạo ví phụ nếu chạy local/testnet)
  const member2 = process.env.MEMBER2_PRIVATE_KEY
    ? new ethers.Wallet(process.env.MEMBER2_PRIVATE_KEY, provider)
    : signers[1] ?? ethers.Wallet.createRandom(provider);
  const member3 = process.env.MEMBER3_PRIVATE_KEY
    ? new ethers.Wallet(process.env.MEMBER3_PRIVATE_KEY, provider)
    : signers[2] ?? ethers.Wallet.createRandom(provider);

  const agentKey = process.env.AGENT_PRIVATE_KEY;
  if (!agentKey) throw new Error("Missing AGENT_PRIVATE_KEY in .env");
  const agent = new ethers.Wallet(agentKey, provider);

  const groupTaskAsCreator = await ethers.getContractAt(
    "GroupTask",
    contractAddress,
    creator
  );

  // Idempotency check
  const existing = await groupTaskAsCreator.getTasksByGroup(1);
  if (existing.length > 0) {
    console.log("⚠️ Contract đã có dữ liệu (group 1). Bỏ qua seed để tránh revert.");
    return;
  }

  const groupTaskAsMember2 = groupTaskAsCreator.connect(member2) as typeof groupTaskAsCreator;
  const groupTaskAsMember3 = groupTaskAsCreator.connect(member3) as typeof groupTaskAsCreator;
  const groupTaskAsAgent = groupTaskAsCreator.connect(agent) as typeof groupTaskAsCreator;

  console.log(`Contract: ${contractAddress}`);
  console.log(`Creator:  ${creator.address}`);
  console.log(`Member 2: ${member2.address}`);
  console.log(`Member 3: ${member3.address}`);
  console.log(`Agent:    ${agent.address}`);

  // 1. Tạo group gồm 3 thành viên
  let tx = await groupTaskAsCreator.createGroup("Nhóm Đồ Án Tốt Nghiệp", [
    creator.address,
    member2.address,
    member3.address,
  ]);
  await tx.wait();
  const groupId = 1;
  console.log(`✅ Group #${groupId} đã tạo với 3 thành viên`);

  // 2. Tạo 3 task giao cho 3 thành viên khác nhau
  const taskConfigs = [
    {
      title: "Viết Smart Contract GroupTask",
      description: "Hoàn thiện GroupTask.sol, unit test và deploy Fuji",
      assignee: creator,
      contractAssignee: groupTaskAsCreator,
      coSigner: groupTaskAsMember2,
      evidence: "https://github.com/team/group-task-dapp/commit/a1b2c3d",
    },
    {
      title: "Làm UI React 3 màn hình",
      description: "Xây dựng CreatePage, ConfirmPage, CertificatePage kết nối Core Wallet",
      assignee: member2,
      contractAssignee: groupTaskAsMember2,
      coSigner: groupTaskAsCreator,
      evidence: "https://github.com/team/group-task-dapp/commit/e4f5g6h",
    },
    {
      title: "Tích hợp AI Agent NestJS",
      description: "Lắng nghe TaskSubmitted qua WebSocket và gọi LLM đánh giá",
      assignee: member3,
      contractAssignee: groupTaskAsMember3,
      coSigner: groupTaskAsCreator,
      evidence: "https://github.com/team/group-task-dapp/commit/i7j8k9l",
    },
  ];

  for (let i = 0; i < taskConfigs.length; i++) {
    const cfg = taskConfigs[i];
    const taskId = i + 1;

    tx = await groupTaskAsCreator.createTask(
      groupId,
      cfg.title,
      cfg.description,
      cfg.assignee.address
    );
    await tx.wait();
    console.log(`✅ Task #${taskId}: ${cfg.title} -> giao cho ${cfg.assignee.address}`);

    // Assignee nộp bằng chứng
    const proofHash = ethers.id(cfg.evidence);
    tx = await cfg.contractAssignee.submitEvidence(taskId, cfg.evidence, proofHash);
    await tx.wait();
    console.log(`  ↳ Task #${taskId} submitted evidence`);

    // 1 chữ ký từ Agent + 1 chữ ký từ thành viên khác -> đủ ngưỡng 2 chữ ký -> Confirmed
    tx = await groupTaskAsAgent.confirmCompletion(taskId);
    await tx.wait();
    console.log(`  ↳ Task #${taskId} signed by Agent (1/2)`);

    tx = await cfg.coSigner.confirmCompletion(taskId);
    await tx.wait();
    console.log(`  ↳ Task #${taskId} signed by Member (2/2) -> Certificate created`);
  }

  console.log("🎉 Seed xong: 1 group (3 members) + 3 tasks + 3 certificates");
}

main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
