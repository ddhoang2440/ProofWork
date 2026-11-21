import * as fs from "fs";
import * as path from "path";

export function exportContractData(address: string) {
  const abiSource = path.join(__dirname, "../artifacts/contracts/GroupTask.sol/GroupTask.json");
  const abiDestDir = path.join(__dirname, "../../shared/abi");
  const addressDest = path.join(__dirname, "../../shared/addresses.json");

  if (!fs.existsSync(abiDestDir)) fs.mkdirSync(abiDestDir, { recursive: true });

  const artifact = JSON.parse(fs.readFileSync(abiSource, "utf8"));
  fs.writeFileSync(
    path.join(abiDestDir, "GroupTask.json"),
    JSON.stringify(artifact.abi, null, 2)
  );
  fs.writeFileSync(addressDest, JSON.stringify({ "43113": address }, null, 2));
  console.log("✅ Đã export ABI và Address ra thư mục shared/");
}

// Cho phép chạy `npm run export` độc lập (re-export ABI + giữ address cũ)
if (require.main === module) {
  const addressDest = path.join(__dirname, "../../shared/addresses.json");
  if (!fs.existsSync(addressDest)) {
    console.error("❌ Chưa có shared/addresses.json. Chạy deploy trước.");
    process.exit(1);
  }
  const { "43113": addr } = JSON.parse(fs.readFileSync(addressDest, "utf8"));
  exportContractData(addr);
}