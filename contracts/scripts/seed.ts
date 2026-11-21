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

  // Signer creator = deployer (hardhat dùng DEPLOYER_PRIVATE_KEY theo config)
  const [creator] = await ethers.getSigners();
  const groupTaskAsCreator = await ethers.getContractAt(
    "GroupTask",
    contractAddress,
    creator
  );

  // 🔽 IDEMPOTENCY CHECK — đặt Ở ĐÂY, sau khi có contract instance
  const existing = await groupTaskAsCreator.getTasksByGroup(1);
  if (existing.length > 0) {
    console.log("⚠️ Contract đã có dữ liệu (group 1). Bỏ qua seed để tránh revert.");
    return;
  }
  // 🔼

  // Signer agent = ví riêng từ AGENT_PRIVATE_KEY
  const agentKey = process.env.AGENT_PRIVATE_KEY;
  if (!agentKey) throw new Error("Missing AGENT_PRIVATE_KEY in .env");
  const provider = creator.provider!;
  const agent = new ethers.Wallet(agentKey, provider);
  const groupTaskAsAgent = groupTaskAsCreator.connect(
    agent
  ) as typeof groupTaskAsCreator;

  console.log(`Contract: ${contractAddress}`);
  console.log(`Creator:  ${creator.address}`);
  console.log(`Agent:    ${agent.address}`);

  // 1. Tạo group
  let tx = await groupTaskAsCreator.createGroup("Nhóm Đồ Án Tốt Nghiệp");
  await tx.wait();
  const groupId = 1;
  console.log(`✅ Group #${groupId}`);

  // 2. Tạo 3 task
  const titles = [
    "Viết Smart Contract GroupTask",
    "Làm UI React 3 màn hình",
    "Tích hợp AI Agent",
  ];
  const taskIds: number[] = [];
  for (let i = 0; i < titles.length; i++) {
    tx = await groupTaskAsCreator.createTask(groupId, titles[i]);
    await tx.wait();
    taskIds.push(i + 1);
    console.log(`✅ Task #${i + 1}: ${titles[i]}`);
  }

  // 3. Submit evidence + agent confirm -> sinh 3 certificate
  for (const taskId of taskIds) {
    const proofHash = ethers.id(`proof-task-${taskId}-${Date.now()}`);
    tx = await groupTaskAsCreator.submitEvidence(taskId, proofHash);
    await tx.wait();
    console.log(`  ↳ Task #${taskId} submitted evidence`);

    tx = await groupTaskAsAgent.confirmCompletion(taskId);
    await tx.wait();
    console.log(`  ↳ Task #${taskId} confirmed by agent -> certificate created`);
  }

  console.log("🎉 Seed xong: 1 group + 3 tasks + 3 certificates");
}

main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});