# Smart Contract Deployment Checklist

Use this checklist to ensure successful deployment of the Crowdfunding smart contract.

## Pre-Deployment

- [ ] **MetaMask Installed**: Browser extension installed and set up
- [ ] **Test Network Added**: Sepolia or Mumbai network configured
- [ ] **Test Tokens Obtained**: At least 0.1 ETH/MATIC in wallet
- [ ] **Contract Code Reviewed**: Checked Crowdfunding.sol for any issues
- [ ] **Network Selected**: MetaMask is on the correct test network

## Deployment Process

### Method 1: Remix IDE (Easiest)
- [ ] Opened [Remix IDE](https://remix.ethereum.org/)
- [ ] Created Crowdfunding.sol file
- [ ] Pasted contract code
- [ ] Compiled successfully (no errors)
- [ ] Selected "Injected Provider - MetaMask"
- [ ] Confirmed MetaMask connection
- [ ] Clicked "Deploy" button
- [ ] Confirmed transaction in MetaMask
- [ ] Waited for deployment confirmation
- [ ] **CONTRACT ADDRESS COPIED**: ________________________________

### Method 2: Hardhat (Advanced)
- [ ] Installed Hardhat: `npm install --save-dev hardhat`
- [ ] Initialized project: `npx hardhat init`
- [ ] Created hardhat.config.js (from example)
- [ ] Added API keys and private key
- [ ] Compiled: `npx hardhat compile`
- [ ] Deployed: `npx hardhat run contracts/hardhat-deploy.js --network sepolia`
- [ ] **CONTRACT ADDRESS COPIED**: ________________________________

## Post-Deployment

- [ ] **Updated blockchainService.ts**: 
  ```
  const CONTRACT_ADDRESS = 'YOUR_ADDRESS_HERE';
  ```
- [ ] **Verified on Block Explorer**:
  - Sepolia: https://sepolia.etherscan.io/address/YOUR_ADDRESS
  - Mumbai: https://mumbai.polygonscan.com/address/YOUR_ADDRESS
  
- [ ] **Transaction Confirmed**: Green checkmark on block explorer

## Testing

- [ ] **Create Test Campaign**:
  - Login as student
  - Navigate to "Create Campaign"
  - Fill out form with MetaMask connected
  - Submit and confirm transaction
  - Wait for blockchain confirmation
  - Check blockchain_campaign_id is populated

- [ ] **View Campaign**:
  - Campaign appears in campaigns list
  - Campaign detail page loads
  - Blockchain campaign ID is visible

- [ ] **Make Test Donation**:
  - Navigate to campaign detail
  - Click "Donate" 
  - Select "Crypto (ETH)" tab
  - Enter amount (e.g., 0.001 ETH)
  - Confirm transaction in MetaMask
  - Wait for confirmation
  - Check donation appears in campaign

- [ ] **Verify Smart Contract Data**:
  - Use block explorer to view contract
  - Check numberOfCampaigns matches expected
  - Verify campaign details are correct

## Troubleshooting

### Deployment Failed
- **Insufficient Gas**: Get more test tokens from faucet
- **Wrong Network**: Check MetaMask network matches deployment target
- **Compilation Error**: Verify Solidity version is 0.8.0+

### Cannot Create Campaign
- **MetaMask Not Connected**: Click connect wallet button
- **Transaction Rejected**: User may have declined in MetaMask
- **Gas Estimation Failed**: Contract address might be wrong

### Donations Not Working
- **CONTRACT_ADDRESS Wrong**: Verify it matches deployed address
- **ABI Mismatch**: Ensure Crowdfunding.json ABI is up to date
- **Network Mismatch**: Check MetaMask is on same network as contract

## Resources & Support

- **Remix Guide**: https://remix-ide.readthedocs.io/
- **Hardhat Docs**: https://hardhat.org/getting-started/
- **Sepolia Faucet**: https://sepoliafaucet.com/
- **Mumbai Faucet**: https://faucet.polygon.technology/
- **Etherscan**: https://sepolia.etherscan.io
- **Polygonscan**: https://mumbai.polygonscan.com

## Important Notes

⚠️ **Security**:
- Never commit private keys
- Never use real ETH on testnets
- Always test thoroughly before mainnet

✅ **Best Practices**:
- Document your contract address
- Test all functions after deployment
- Monitor gas usage
- Keep deployment transaction hash

## Completion

**Deployment Date**: _______________
**Network Used**: _______________
**Contract Address**: _______________
**Deployer Address**: _______________
**Transaction Hash**: _______________

✅ **Ready for Production Testing**
