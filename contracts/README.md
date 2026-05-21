# Crowdfunding Smart Contract Deployment Guide

This directory contains the Solidity smart contract for the blockchain-based crowdfunding system.

## 📋 Contract Overview: Crowdfunding.sol

The main contract handles:
- ✅ Campaign creation with metadata
- ✅ ETH donations with transparent tracking
- ✅ Fund withdrawal by campaign owners
- ✅ Campaign progress monitoring
- ✅ Donor history and verification

## 🚀 Deployment Instructions

### Option 1: Using Remix IDE (Recommended - No Setup Required)

**Step 1: Prepare Your Wallet**
1. Install [MetaMask](https://metamask.io/download/)
2. Add Sepolia Testnet to MetaMask:
   - Network Name: `Sepolia`
   - RPC URL: `https://sepolia.infura.io/v3/`
   - Chain ID: `11155111`
   - Currency Symbol: `ETH`
   - Block Explorer: `https://sepolia.etherscan.io`

3. Get test ETH from faucets:
   - https://sepoliafaucet.com/
   - https://www.infura.io/faucet/sepolia
   - https://faucet.quicknode.com/ethereum/sepolia

**Step 2: Deploy on Remix**
1. Go to [Remix IDE](https://remix.ethereum.org/)
2. Create a new file: `contracts/Crowdfunding.sol`
3. Copy and paste the contract code from this directory
4. Go to "Solidity Compiler" tab (left sidebar)
   - Select compiler version: `0.8.0` or higher
   - Click "Compile Crowdfunding.sol"
5. Go to "Deploy & Run Transactions" tab
   - Environment: Select "Injected Provider - MetaMask"
   - Confirm MetaMask connection
   - Select Sepolia network in MetaMask
   - Click "Deploy"
   - Confirm transaction in MetaMask popup
6. Wait for deployment (usually 15-30 seconds)
7. **COPY THE CONTRACT ADDRESS** from the deployed contracts section

**Step 3: Update Your Application**
1. Open `src/services/blockchainService.ts`
2. Find line with `CONTRACT_ADDRESS = '0x...'`
3. Replace with your deployed contract address:
   ```typescript
   const CONTRACT_ADDRESS = '0xYourDeployedContractAddress';
   ```
4. Save the file

**Step 4: Verify on Block Explorer**
1. Go to https://sepolia.etherscan.io
2. Paste your contract address
3. You should see the contract deployment transaction

---

### Option 2: Using Mumbai Polygon Testnet (Lower Fees)

**Setup Mumbai Network**
- Network Name: `Mumbai Testnet`
- RPC URL: `https://rpc-mumbai.maticvigil.com/`
- Chain ID: `80001`
- Currency Symbol: `MATIC`
- Block Explorer: `https://mumbai.polygonscan.com`

**Get Test MATIC**
- https://faucet.polygon.technology/

**Deploy using same Remix steps above, but:**
- Select Mumbai network in MetaMask
- Verify at https://mumbai.polygonscan.com

---

### Option 3: Using Hardhat (For Advanced Users)

**Setup**
```bash
# Install dependencies
npm install --save-dev hardhat @nomicfoundation/hardhat-toolbox ethers

# Initialize Hardhat project in contracts directory
cd contracts
npx hardhat init
# Select: "Create a JavaScript project"
```

**Use the provided deployment script**
```bash
# Deploy to Sepolia
npx hardhat run hardhat-deploy.js --network sepolia

# Deploy to Mumbai
npx hardhat run hardhat-deploy.js --network mumbai
```

**Configure hardhat.config.js**
- Copy `hardhat.config.example.js` to `hardhat.config.js`
- Add your Infura/Alchemy API key
- Add your wallet private key (NEVER commit this!)

---

## 🔑 Important Security Notes

⚠️ **NEVER commit private keys or seed phrases to version control**
⚠️ **Use test networks only - never deploy to mainnet without proper audit**
⚠️ **Keep your MetaMask recovery phrase secure**
⚠️ **The .gitignore file excludes hardhat.config.js to prevent accidental commits**

---

## 📊 After Deployment Checklist

Use the `DEPLOYMENT_CHECKLIST.md` file to track your deployment progress.

- [ ] Contract deployed successfully
- [ ] Contract address copied
- [ ] Updated `CONTRACT_ADDRESS` in `src/services/blockchainService.ts`
- [ ] Verified contract on block explorer
- [ ] Tested creating a campaign
- [ ] Tested making a donation
- [ ] Tested viewing campaign details

---

## 🧪 Testing Your Deployment

After updating the contract address, test these flows:

1. **Create Campaign**: Go to Student Dashboard → Create Campaign
   - Fill in campaign details
   - Connect MetaMask
   - Confirm blockchain transaction
   - Verify blockchain_campaign_id is set

2. **View Campaign**: Check if blockchain campaign ID is displayed on campaign detail page

3. **Make Donation**: Try donating via MetaMask
   - Select "Crypto (ETH)" tab
   - Enter amount
   - Confirm transaction
   - Wait for confirmation

4. **Check Transaction**: View transaction on Etherscan/Polygonscan
   - Copy transaction hash
   - View on block explorer
   - Verify success

---

## 📚 Useful Resources

- [Remix Documentation](https://remix-ide.readthedocs.io/)
- [Sepolia Faucets](https://sepoliafaucet.com/)
- [MetaMask Guide](https://metamask.io/faqs/)
- [Solidity Documentation](https://docs.soliditylang.org/)
- [Hardhat Documentation](https://hardhat.org/getting-started/)
- [Etherscan Sepolia](https://sepolia.etherscan.io)
- [Polygonscan Mumbai](https://mumbai.polygonscan.com)

---

## 🐛 Troubleshooting

**"Insufficient funds" error**
- Get more test tokens from faucets
- Make sure you're on the correct network

**"Contract deployment failed"**
- Check compiler version (must be 0.8.0+)
- Ensure MetaMask is connected to test network
- Verify you have enough test ETH for gas

**"Cannot read properties of undefined"**
- Ensure CONTRACT_ADDRESS is updated in blockchainService.ts
- Confirm contract is deployed on the network you're using
- Check MetaMask is connected to the same network

**"Transaction reverted"**
- Check campaign deadline is in the future
- Ensure donation amount is greater than 0
- Verify campaign exists on blockchain

---

## 📝 Contract Functions Reference

### Write Functions (Require Gas)
- `createCampaign(title, description, target, deadline, imageUrl)`: Create new campaign
- `donateToCampaign(campaignId)`: Donate ETH to campaign (payable)
- `withdrawFunds(campaignId)`: Withdraw collected funds (owner only)

### Read Functions (Free)
- `getCampaign(campaignId)`: Get campaign details
- `getCampaigns()`: Get all campaigns
- `getDonators(campaignId)`: Get donor list and amounts
- `numberOfCampaigns()`: Total campaign count

---

## 🎯 Quick Start Commands

**Remix IDE (Easiest)**:
1. Visit https://remix.ethereum.org/
2. Copy contract code
3. Compile & Deploy
4. Update CONTRACT_ADDRESS

**Hardhat**:
```bash
cd contracts
npm install --save-dev hardhat @nomicfoundation/hardhat-toolbox
npx hardhat init
cp hardhat.config.example.js hardhat.config.js
# Edit hardhat.config.js with your keys
npx hardhat run hardhat-deploy.js --network sepolia
```

---

## 📞 Need Help?

- Check `DEPLOYMENT_CHECKLIST.md` for step-by-step guidance
- Review troubleshooting section above
- Verify MetaMask connection and network
- Check block explorer for transaction status
