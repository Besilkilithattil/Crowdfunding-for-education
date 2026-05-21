// Hardhat deployment script for Crowdfunding contract
// Run with: npx hardhat run contracts/hardhat-deploy.js --network sepolia

const hre = require("hardhat");

async function main() {
  console.log("🚀 Starting Crowdfunding contract deployment...\n");

  // Get the contract factory
  const Crowdfunding = await hre.ethers.getContractFactory("Crowdfunding");
  
  console.log("📦 Deploying contract...");
  const crowdfunding = await Crowdfunding.deploy();

  console.log("⏳ Waiting for deployment confirmation...");
  await crowdfunding.waitForDeployment();
  
  const address = await crowdfunding.getAddress();

  console.log("\n✅ Crowdfunding contract deployed successfully!");
  console.log("═══════════════════════════════════════════════════");
  console.log("📍 Contract Address:", address);
  console.log("═══════════════════════════════════════════════════");
  
  console.log("\n📝 NEXT STEPS:");
  console.log("1. Copy the contract address above");
  console.log("2. Open src/services/blockchainService.ts");
  console.log("3. Update the CONTRACT_ADDRESS constant:");
  console.log(`   const CONTRACT_ADDRESS = '${address}';`);
  console.log("\n4. Verify your contract on Etherscan (optional):");
  console.log(`   npx hardhat verify --network sepolia ${address}`);
  
  // Get deployment transaction details
  const deploymentTx = crowdfunding.deploymentTransaction();
  if (deploymentTx) {
    console.log("\n🔗 Transaction Details:");
    console.log("   Transaction Hash:", deploymentTx.hash);
    console.log("   Block Number:", await deploymentTx.blockNumber);
  }

  console.log("\n🎉 Deployment Complete!");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("\n❌ Deployment Failed:");
    console.error(error);
    process.exit(1);
  });
