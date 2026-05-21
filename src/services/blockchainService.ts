import { Contract, parseEther, formatEther } from 'ethers';
import { BrowserProvider } from 'ethers';
import CrowdfundingABI from '../abi/Crowdfunding.json';

// Smart contract address - Deployed on Ethereum Sepolia
export const CONTRACT_ADDRESS = '0xDf10F9B91f24D79Ed2949FbB7fd4829Fb29DDd48';

// Ethereum Sepolia Network Configuration (Primary)
export const SEPOLIA_CHAIN_ID = 11155111;
export const SEPOLIA_CONFIG = {
  chainId: `0x${SEPOLIA_CHAIN_ID.toString(16)}`, // 0xaa36a7
  chainName: 'Sepolia',
  nativeCurrency: {
    name: 'Sepolia ETH',
    symbol: 'ETH',
    decimals: 18,
  },
  rpcUrls: ['https://rpc.sepolia.org', 'https://ethereum-sepolia.publicnode.com'],
  blockExplorerUrls: ['https://sepolia.etherscan.io'],
};


// Validate network is Sepolia
export const validateNetwork = async (provider: BrowserProvider): Promise<boolean> => {
  const network = await provider.getNetwork();
  return Number(network.chainId) === SEPOLIA_CHAIN_ID;
};

// Switch to Ethereum Sepolia network
export const switchToSepolia = async (): Promise<boolean> => {
  const eth = (window as any).ethereum;
  if (!eth) return false;

  try {
    await eth.request({
      method: 'wallet_switchEthereumChain',
      params: [{ chainId: SEPOLIA_CONFIG.chainId }],
    });
    return true;
  } catch (switchError: any) {
    // Chain not added, try to add it
    if (switchError.code === 4902) {
      try {
        await eth.request({
          method: 'wallet_addEthereumChain',
          params: [SEPOLIA_CONFIG],
        });
        return true;
      } catch (addError) {
        console.error('Failed to add Sepolia network:', addError);
        return false;
      }
    }
    console.error('Failed to switch to Sepolia:', switchError);
    return false;
  }
};


// Transaction interface
export interface Transaction {
  id: string;
  from: string;
  to: string;
  amount: number;
  currency: 'INR' | 'USD' | 'ETH' | 'BTC' | 'USDT';
  status: 'pending' | 'confirmed' | 'failed';
  timestamp: Date;
  blockNumber?: number;
  hash?: string;
  confirmations?: number;
  platformFee?: number;
  memo?: string;
}

// Blockchain Campaign interface
export interface BlockchainCampaign {
  id: number;
  owner: string;
  title: string;
  description: string;
  target: bigint;
  deadline: bigint;
  amountCollected: bigint;
  image: string;
  donators?: string[];
  donations?: bigint[];
}

// Verification record interface
export interface VerificationRecord {
  id: string;
  documentId: string;
  studentId: string;
  status: 'pending' | 'verified' | 'rejected';
  verifiedBy: 'AI' | 'admin' | null;
  adminId?: string;
  timestamp: Date;
  blockNumber?: number;
  hash?: string;
}

// Mock exchange rates (crypto to INR)
export const exchangeRates = {
  'USD_INR': 83.15,
  'ETH_INR': 252000.50,
  'BTC_INR': 5030000.75,
  'USDT_INR': 83.20
};

// Generate a mock blockchain hash
const generateMockHash = () => {
  return '0x' + Array.from({ length: 64 }, () => 
    Math.floor(Math.random() * 16).toString(16)
  ).join('');
};

// Generate a mock block number
const generateBlockNumber = () => {
  return Math.floor(16000000 + Math.random() * 1000000);
};

// Get smart contract instance
export const getContract = async (provider: BrowserProvider, withSigner: boolean = false) => {
  if (withSigner) {
    const signer = await provider.getSigner();
    return new Contract(CONTRACT_ADDRESS, CrowdfundingABI, signer);
  }
  
  return new Contract(CONTRACT_ADDRESS, CrowdfundingABI, provider);
};

// Create campaign on blockchain
export const createBlockchainCampaign = async (
  provider: BrowserProvider,
  title: string,
  description: string,
  targetInEth: string,
  deadlineTimestamp: number,
  imageUrl: string
): Promise<{ campaignId: number; txHash: string }> => {
  try {
    const contract = await getContract(provider, true);
    const target = parseEther(targetInEth);
    
    const tx = await contract.createCampaign(
      title,
      description,
      target,
      deadlineTimestamp,
      imageUrl
    );
    
    const receipt = await tx.wait();
    
    // Get campaign ID from event
    const event = receipt.logs.find((log: any) => {
      try {
        const parsed = contract.interface.parseLog(log);
        return parsed?.name === 'CampaignCreated';
      } catch {
        return false;
      }
    });
    
    let campaignId = 0;
    if (event) {
      const parsed = contract.interface.parseLog(event);
      campaignId = Number(parsed?.args[0]);
    }
    
    return {
      campaignId,
      txHash: receipt.hash
    };
  } catch (error: any) {
    console.error('Error creating blockchain campaign:', error);
    throw new Error(error.message || 'Failed to create campaign on blockchain');
  }
};

// Donate to campaign on blockchain
export const donateToBlockchainCampaign = async (
  provider: BrowserProvider,
  campaignId: number,
  amountInEth: string
): Promise<{ txHash: string; amount: string }> => {
  try {
    const contract = await getContract(provider, true);
    const amount = parseEther(amountInEth);
    
    const tx = await contract.donateToCampaign(campaignId, {
      value: amount
    });
    
    const receipt = await tx.wait();
    
    return {
      txHash: receipt.hash,
      amount: amountInEth
    };
  } catch (error: any) {
    console.error('Error donating to campaign:', error);
    throw new Error(error.message || 'Failed to donate to campaign');
  }
};

// Get campaign details from blockchain
export const getBlockchainCampaign = async (
  provider: BrowserProvider,
  campaignId: number
): Promise<BlockchainCampaign> => {
  try {
    const contract = await getContract(provider, false);
    const campaign = await contract.getCampaign(campaignId);
    
    return {
      id: campaignId,
      owner: campaign.owner,
      title: campaign.title,
      description: campaign.description,
      target: campaign.target,
      deadline: campaign.deadline,
      amountCollected: campaign.amountCollected,
      image: campaign.image
    };
  } catch (error: any) {
    console.error('Error getting campaign:', error);
    throw new Error(error.message || 'Failed to get campaign from blockchain');
  }
};

// Get all campaigns from blockchain
export const getAllBlockchainCampaigns = async (
  provider: BrowserProvider
): Promise<BlockchainCampaign[]> => {
  try {
    const contract = await getContract(provider, false);
    const campaigns = await contract.getCampaigns();
    
    return campaigns.map((campaign: any, index: number) => ({
      id: index,
      owner: campaign.owner,
      title: campaign.title,
      description: campaign.description,
      target: campaign.target,
      deadline: campaign.deadline,
      amountCollected: campaign.amountCollected,
      image: campaign.image,
      donators: campaign.donators,
      donations: campaign.donations
    }));
  } catch (error: any) {
    console.error('Error getting campaigns:', error);
    throw new Error(error.message || 'Failed to get campaigns from blockchain');
  }
};

// Get campaign donators
export const getCampaignDonators = async (
  provider: BrowserProvider,
  campaignId: number
): Promise<{ addresses: string[]; amounts: string[] }> => {
  try {
    const contract = await getContract(provider, false);
    const [addresses, amounts] = await contract.getDonators(campaignId);
    
    return {
      addresses,
      amounts: amounts.map((amount: bigint) => formatEther(amount))
    };
  } catch (error: any) {
    console.error('Error getting donators:', error);
    throw new Error(error.message || 'Failed to get campaign donators');
  }
};

// Withdraw funds from campaign
export const withdrawCampaignFunds = async (
  provider: BrowserProvider,
  campaignId: number
): Promise<{ txHash: string }> => {
  try {
    const contract = await getContract(provider, true);
    const tx = await contract.withdrawFunds(campaignId);
    const receipt = await tx.wait();
    
    return {
      txHash: receipt.hash
    };
  } catch (error: any) {
    console.error('Error withdrawing funds:', error);
    throw new Error(error.message || 'Failed to withdraw funds');
  }
};

// Convert currency to INR
export const convertToINR = (amount: number, currency: 'INR' | 'USD' | 'ETH' | 'BTC' | 'USDT'): number => {
  if (currency === 'INR') return amount;
  if (currency === 'USD') return amount * exchangeRates.USD_INR;
  if (currency === 'ETH') return amount * exchangeRates.ETH_INR;
  if (currency === 'BTC') return amount * exchangeRates.BTC_INR;
  if (currency === 'USDT') return amount * exchangeRates.USDT_INR;
  return amount;
};

// Create mock transaction (legacy support)
export const createTransaction = async (
  from: string,
  to: string,
  amount: number,
  currency: 'INR' | 'USD' | 'ETH' | 'BTC' | 'USDT',
  memo?: string
): Promise<Transaction> => {
  // Simulate blockchain delay
  await new Promise(resolve => setTimeout(resolve, 1500));
  
  const amountInINR = convertToINR(amount, currency);
  const platformFee = amountInINR * 0.001; // 0.1% fee
  
  const transaction: Transaction = {
    id: `tx-${Date.now()}`,
    from,
    to,
    amount,
    currency,
    status: 'pending',
    timestamp: new Date(),
    platformFee,
    memo
  };
  
  // Store transaction in local storage for persistence
  const storedTxs = JSON.parse(localStorage.getItem('eduChainTxs') || '[]');
  localStorage.setItem('eduChainTxs', JSON.stringify([...storedTxs, transaction]));
  
  // Simulate blockchain confirmation after delay
  setTimeout(() => {
    confirmTransaction(transaction.id);
  }, 3000);
  
  return transaction;
};

// Confirm a transaction
export const confirmTransaction = (transactionId: string): Transaction | null => {
  const storedTxs: Transaction[] = JSON.parse(localStorage.getItem('eduChainTxs') || '[]');
  const txIndex = storedTxs.findIndex(t => t.id === transactionId);
  
  if (txIndex === -1) return null;
  
  const updatedTx: Transaction = {
    ...storedTxs[txIndex],
    status: 'confirmed',
    blockNumber: generateBlockNumber(),
    hash: generateMockHash(),
    confirmations: 1
  };
  
  storedTxs[txIndex] = updatedTx;
  localStorage.setItem('eduChainTxs', JSON.stringify(storedTxs));
  
  // Update the campaign funding amount when a transaction is confirmed
  if (updatedTx.memo && updatedTx.memo.startsWith('campaign:')) {
    const campaignId = updatedTx.memo.split(':')[1];
    updateCampaignFunding(campaignId, convertToINR(updatedTx.amount, updatedTx.currency));
  }
  
  return updatedTx;
};

// Get all transactions
export const getTransactions = (): Transaction[] => {
  return JSON.parse(localStorage.getItem('eduChainTxs') || '[]');
};

// Get transactions for a specific user
export const getUserTransactions = (userId: string): Transaction[] => {
  const transactions: Transaction[] = JSON.parse(localStorage.getItem('eduChainTxs') || '[]');
  return transactions.filter(t => t.from === userId || t.to === userId);
};

// Record document verification on the blockchain
export const recordVerification = async (
  documentId: string,
  studentId: string,
  status: 'verified' | 'rejected',
  verifiedBy: 'AI' | 'admin',
  adminId?: string
): Promise<VerificationRecord> => {
  // Simulate blockchain delay
  await new Promise(resolve => setTimeout(resolve, 1000));
  
  const verificationRecord: VerificationRecord = {
    id: `ver-${Date.now()}`,
    documentId,
    studentId,
    status,
    verifiedBy,
    adminId,
    timestamp: new Date(),
    blockNumber: generateBlockNumber(),
    hash: generateMockHash()
  };
  
  const storedRecords = JSON.parse(localStorage.getItem('eduChainVerifications') || '[]');
  localStorage.setItem('eduChainVerifications', JSON.stringify([...storedRecords, verificationRecord]));
  
  return verificationRecord;
};

// Get all verification records
export const getVerificationRecords = (): VerificationRecord[] => {
  return JSON.parse(localStorage.getItem('eduChainVerifications') || '[]');
};

// Get verification records for a document
export const getDocumentVerifications = (documentId: string): VerificationRecord[] => {
  const records: VerificationRecord[] = JSON.parse(localStorage.getItem('eduChainVerifications') || '[]');
  return records.filter(r => r.documentId === documentId);
};

// Update campaign funding
const updateCampaignFunding = (campaignId: string, amountInINR: number) => {
  const campaigns = JSON.parse(localStorage.getItem('eduChainCampaigns') || '[]');
  const campaignIndex = campaigns.findIndex((c: any) => c.id === campaignId);
  
  if (campaignIndex !== -1) {
    campaigns[campaignIndex].raisedAmount += amountInINR;
    localStorage.setItem('eduChainCampaigns', JSON.stringify(campaigns));
  }
};
