require("@nomicfoundation/hardhat-toolbox");

// INSTRUCTIONS:
// 1. Rename this file to hardhat.config.js
// 2. Add your Infura/Alchemy API key
// 3. Add your wallet private key (NEVER commit the real config file!)
// 4. Run: npx hardhat run contracts/hardhat-deploy.js --network sepolia

module.exports = {
  solidity: {
    version: "0.8.0",
    settings: {
      optimizer: {
        enabled: true,
        runs: 200
      }
    }
  },
  networks: {
    // Base Sepolia Testnet (recommended)
    baseSepolia: {
      url: "https://sepolia.base.org",
      accounts: ["YOUR_PRIVATE_KEY_HERE"], // NEVER commit this!
      chainId: 84532,
      gasPrice: "auto"
    },

    // For local testing with Hardhat node
    localhost: {
      url: "http://127.0.0.1:8545"
    }
  },
  
  // Contract verification settings (optional)
  etherscan: {
    apiKey: {
      baseSepolia: "YOUR_BASESCAN_API_KEY" // Get from basescan.org
    },
    customChains: [
      {
        network: "baseSepolia",
        chainId: 84532,
        urls: {
          apiURL: "https://api-sepolia.basescan.org/api",
          browserURL: "https://sepolia.basescan.org"
        }
      }
    ]
  },
  
  paths: {
    sources: "./contracts",
    tests: "./test",
    cache: "./cache",
    artifacts: "./artifacts"
  }
};
