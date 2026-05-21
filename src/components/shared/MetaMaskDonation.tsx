
import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { Wallet, Loader2, AlertTriangle, Copy, Shield } from 'lucide-react';
import { ethers } from 'ethers';
import { useWallet } from '@/context/WalletContext';
import { useAuth } from '@/context/AuthContext';
import DonationReceipt from './DonationReceipt';
import { donateToBlockchainCampaign } from '@/services/blockchainService';
import { supabase } from '@/integrations/supabase/client';

interface MetaMaskDonationProps {
  campaignId: string;
  studentId: string;
  campaignTitle: string;
  studentName: string;
  instituteName: string;
  targetAmount: number;
  raisedAmount: number;
  studentWalletAddress?: string;
  studentWalletQrUrl?: string;
  blockchainCampaignId?: number;
  onDonationSuccess?: () => void;
}

const MetaMaskDonation: React.FC<MetaMaskDonationProps> = ({
  campaignId,
  studentId,
  campaignTitle,
  studentName,
  instituteName,
  targetAmount,
  raisedAmount,
  studentWalletAddress,
  studentWalletQrUrl,
  blockchainCampaignId,
  onDonationSuccess
}) => {
  const [ethAmount, setEthAmount] = useState('');
  const [processing, setProcessing] = useState(false);
  const [useSmartContract, setUseSmartContract] = useState(true);
  const [showReceipt, setShowReceipt] = useState(false);
  const [receiptData, setReceiptData] = useState<any>(null);
  const [ethToInrRate, setEthToInrRate] = useState(200000); // Mock rate: 1 ETH = 2,00,000 INR
  
  const { toast } = useToast();
  const { address, isConnected, connect, signer, isCorrectNetwork, ensureSepoliaNetwork } = useWallet();
  const { currentUser } = useAuth();

  // Use student's wallet address if provided, otherwise fall back to studentId
  const recipientAddress = studentWalletAddress || studentId;

  // Calculate remaining amount that can be donated
  const remainingAmount = targetAmount - raisedAmount;
  const maxEthDonation = remainingAmount / ethToInrRate;

  // Convert ETH to INR for display
  const ethAmountInInr = ethAmount ? parseFloat(ethAmount) * ethToInrRate : 0;

  // Check if donation exceeds cap
  const exceedsCap = ethAmountInInr > remainingAmount;

  // Copy wallet address to clipboard
  const copyWalletAddress = () => {
    if (recipientAddress) {
      navigator.clipboard.writeText(recipientAddress);
      toast({
        title: 'Address copied',
        description: 'Wallet address copied to clipboard',
      });
    }
  };

  const handleSmartContractDonation = async () => {
    if (!isConnected) {
      try {
        await connect();
      } catch (error) {
        toast({
          title: 'Connection failed',
          description: 'Please install MetaMask or try again',
          variant: 'destructive',
        });
        return;
      }
    }

    // Ensure Sepolia network before transaction
    if (!isCorrectNetwork) {
      const switched = await ensureSepoliaNetwork();
      if (!switched) {
        toast({
          title: 'Wrong network',
          description: 'Please switch to Sepolia network to donate',
          variant: 'destructive',
        });
        return;
      }
    }

    if (!ethAmount || parseFloat(ethAmount) <= 0) {
      toast({
        title: 'Invalid amount',
        description: 'Please enter a valid ETH amount',
        variant: 'destructive',
      });
      return;
    }

    if (exceedsCap) {
      toast({
        title: 'Donation exceeds cap',
        description: `Maximum donation allowed: ₹${remainingAmount.toLocaleString()} (${maxEthDonation.toFixed(4)} ETH)`,
        variant: 'destructive',
      });
      return;
    }

    if (!signer) {
      toast({
        title: 'Wallet not ready',
        description: 'Please ensure your wallet is connected',
        variant: 'destructive',
      });
      return;
    }

    if (blockchainCampaignId === undefined) {
      toast({
        title: 'Smart contract not available',
        description: 'This campaign is not deployed on the blockchain',
        variant: 'destructive',
      });
      return;
    }

    setProcessing(true);

    try {
      const result = await donateToBlockchainCampaign(
        signer,
        blockchainCampaignId,
        ethAmount
      );

      // Save donation to database
      const { error: donationError } = await supabase
        .from('donations')
        .insert({
          campaign_id: campaignId,
          donor_id: currentUser?.id || null,
          donor_name: currentUser?.name || currentUser?.email || 'Anonymous',
          donor_email: currentUser?.email || 'anonymous@donor.com',
          donor_wallet_address: address,
          amount: parseFloat(ethAmount),
          amount_in_inr: ethAmountInInr,
          currency: 'ETH',
          crypto_currency: 'ETH',
          conversion_rate: ethToInrRate,
          payment_method: 'smart-contract',
          transaction_hash: result.txHash,
          status: 'completed'
        });

      if (donationError) {
        console.error('Error saving donation:', donationError);
      }

      // Generate receipt data
      const receiptDataObj = {
        donorName: currentUser?.name || currentUser?.email || 'Anonymous',
        donorEmail: currentUser?.email,
        walletAddress: address,
        campaignTitle,
        campaignId,
        donationMethod: 'smart-contract' as const,
        currency: 'ETH',
        amount: parseFloat(ethAmount),
        amountInInr: ethAmountInInr,
        platformFee: 0,
        transactionId: result.txHash,
        timestamp: new Date(),
        studentName,
        instituteName,
        creatorWallet: studentWalletAddress,
      };
      
      setReceiptData(receiptDataObj);
      setShowReceipt(true);

      toast({
        title: 'Donation successful!',
        description: `Your donation of ${ethAmount} ETH has been confirmed on the blockchain`,
      });

      setEthAmount('');
      
      if (onDonationSuccess) {
        onDonationSuccess();
      }
      
    } catch (error: any) {
      console.error('Smart contract donation error:', error);
      
      let errorMessage = 'Failed to process donation';
      if (error.code === 'ACTION_REJECTED') {
        errorMessage = 'Transaction was rejected by user';
      } else if (error.code === 'INSUFFICIENT_FUNDS') {
        errorMessage = 'Insufficient ETH balance';
      } else if (error.reason) {
        errorMessage = error.reason;
      }

      toast({
        title: 'Donation failed',
        description: errorMessage,
        variant: 'destructive',
      });
    } finally {
      setProcessing(false);
    }
  };

  const handleDirectDonation = async () => {
    if (!isConnected) {
      try {
        await connect();
      } catch (error) {
        toast({
          title: 'Connection failed',
          description: 'Please install MetaMask or try again',
          variant: 'destructive',
        });
        return;
      }
    }

    // Ensure Sepolia network before transaction
    if (!isCorrectNetwork) {
      const switched = await ensureSepoliaNetwork();
      if (!switched) {
        toast({
          title: 'Wrong network',
          description: 'Please switch to Sepolia network to donate',
          variant: 'destructive',
        });
        return;
      }
    }

    if (!ethAmount || parseFloat(ethAmount) <= 0) {
      toast({
        title: 'Invalid amount',
        description: 'Please enter a valid ETH amount',
        variant: 'destructive',
      });
      return;
    }

    if (exceedsCap) {
      toast({
        title: 'Donation exceeds cap',
        description: `Maximum donation allowed: ₹${remainingAmount.toLocaleString()} (${maxEthDonation.toFixed(4)} ETH)`,
        variant: 'destructive',
      });
      return;
    }

    if (!signer) {
      toast({
        title: 'Wallet not ready',
        description: 'Please ensure your wallet is connected',
        variant: 'destructive',
      });
      return;
    }

    if (!recipientAddress) {
      toast({
        title: 'No recipient address',
        description: 'Student wallet address not available',
        variant: 'destructive',
      });
      return;
    }

    setProcessing(true);

    try {
      // Create direct ETH transfer transaction
      const tx = await signer.sendTransaction({
        to: recipientAddress,
        value: ethers.parseEther(ethAmount),
        gasLimit: 21000,
      });

      toast({
        title: 'Transaction sent!',
        description: 'Waiting for blockchain confirmation...',
      });

      // Wait for transaction confirmation
      const receipt = await tx.wait();

      // Save donation to database
      const { error: donationError } = await supabase
        .from('donations')
        .insert({
          campaign_id: campaignId,
          donor_id: currentUser?.id || null,
          donor_name: currentUser?.name || currentUser?.email || 'Anonymous',
          donor_email: currentUser?.email || 'anonymous@donor.com',
          donor_wallet_address: address,
          amount: parseFloat(ethAmount),
          amount_in_inr: ethAmountInInr,
          currency: 'ETH',
          crypto_currency: 'ETH',
          conversion_rate: ethToInrRate,
          payment_method: 'metamask-direct',
          transaction_hash: tx.hash,
          status: 'completed'
        });

      if (donationError) {
        console.error('Error saving donation:', donationError);
      }

      // Generate receipt data
      const receiptDataObj = {
        donorName: currentUser?.name || currentUser?.email || 'Anonymous',
        donorEmail: currentUser?.email,
        walletAddress: address,
        campaignTitle,
        campaignId,
        donationMethod: 'metamask-direct' as const,
        currency: 'ETH',
        amount: parseFloat(ethAmount),
        amountInInr: ethAmountInInr,
        platformFee: 0,
        transactionId: tx.hash,
        blockNumber: receipt?.blockNumber,
        gasUsed: receipt?.gasUsed?.toString(),
        timestamp: new Date(),
        studentName,
        instituteName,
        creatorWallet: recipientAddress,
      };
      
      setReceiptData(receiptDataObj);
      setShowReceipt(true);

      toast({
        title: 'Donation successful!',
        description: `Your donation of ${ethAmount} ETH has been confirmed on the blockchain`,
      });

      setEthAmount('');
      
      if (onDonationSuccess) {
        onDonationSuccess();
      }
      
    } catch (error: any) {
      console.error('MetaMask donation error:', error);
      
      let errorMessage = 'Failed to process donation';
      if (error.code === 'ACTION_REJECTED') {
        errorMessage = 'Transaction was rejected by user';
      } else if (error.code === 'INSUFFICIENT_FUNDS') {
        errorMessage = 'Insufficient ETH balance';
      } else if (error.reason) {
        errorMessage = error.reason;
      }

      toast({
        title: 'Donation failed',
        description: errorMessage,
        variant: 'destructive',
      });
    } finally {
      setProcessing(false);
    }
  };

  const setMaxDonation = () => {
    setEthAmount(maxEthDonation.toFixed(6));
  };

  return (
    <div className="space-y-4">
      <Card className="bg-slate-900 border-slate-700">
        <CardHeader>
          <CardTitle className="text-white text-lg flex items-center justify-between">
            <div className="flex items-center">
              <Wallet className="w-5 h-5 mr-2" />
              MetaMask Donation
            </div>
            {blockchainCampaignId !== undefined && (
              <div className="flex items-center text-xs bg-green-600 px-2 py-1 rounded">
                <Shield className="w-3 h-3 mr-1" />
                Smart Contract
              </div>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Smart Contract Toggle */}
          {blockchainCampaignId !== undefined && studentWalletAddress && (
            <div className="bg-slate-800 p-3 rounded-lg">
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <Label className="text-white text-sm">Payment Method</Label>
                  <p className="text-xs text-slate-400">
                    {useSmartContract 
                      ? 'Secure smart contract with escrow protection'
                      : 'Direct wallet transfer (instant)'
                    }
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setUseSmartContract(!useSmartContract)}
                  className="bg-slate-700 border-slate-600 text-white hover:bg-slate-600"
                >
                  {useSmartContract ? 'Use Direct' : 'Use Contract'}
                </Button>
              </div>
            </div>
          )}
          {/* Student Wallet Info */}
          {recipientAddress && (
            <div className="bg-slate-800 p-3 rounded-lg">
              <div className="flex items-center justify-between mb-2">
                <Label className="text-slate-300">Student Wallet:</Label>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={copyWalletAddress}
                  className="text-slate-400 hover:text-white"
                >
                  <Copy className="w-3 h-3 mr-1" />
                  Copy
                </Button>
              </div>
              <div className="text-xs font-mono text-white break-all">
                {recipientAddress}
              </div>
            </div>
          )}

          {/* Student Wallet QR Code */}
          {studentWalletQrUrl && (
            <div className="bg-slate-800 p-3 rounded-lg text-center">
              <Label className="text-slate-300 text-sm mb-2 block">Scan to Send ETH:</Label>
              <img 
                src={studentWalletQrUrl} 
                alt="Student Wallet QR Code" 
                className="mx-auto w-32 h-32 bg-white p-2 rounded"
              />
              <div className="text-xs text-slate-400 mt-2">
                Scan with mobile wallet apps
              </div>
            </div>
          )}

          {/* Donation Cap Info */}
          <div className="bg-slate-800 p-3 rounded-lg">
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-300">Campaign Progress:</span>
              <span className="text-white font-medium">
                ₹{raisedAmount.toLocaleString()} / ₹{targetAmount.toLocaleString()}
              </span>
            </div>
            <div className="flex items-center justify-between text-sm mt-1">
              <span className="text-slate-300">Remaining:</span>
              <span className="text-green-400 font-medium">
                ₹{remainingAmount.toLocaleString()} ({maxEthDonation.toFixed(4)} ETH max)
              </span>
            </div>
          </div>

          {/* Amount Input */}
          <div className="space-y-2">
            <Label className="text-white">Donation Amount (ETH)</Label>
            <div className="flex space-x-2">
              <Input
                type="number"
                step="0.000001"
                min="0"
                max={maxEthDonation}
                value={ethAmount}
                onChange={(e) => setEthAmount(e.target.value)}
                placeholder="0.001"
                className="bg-slate-800 border-slate-600 text-white placeholder-slate-400"
              />
              <Button
                type="button"
                variant="outline"
                onClick={setMaxDonation}
                className="px-3 bg-slate-800 border-slate-600 text-white hover:bg-slate-700"
              >
                Max
              </Button>
            </div>
            
            {ethAmount && (
              <div className="text-sm space-y-1">
                <div className="text-slate-300">
                  ≈ ₹{ethAmountInInr.toLocaleString()}
                </div>
                {exceedsCap && (
                  <div className="flex items-center text-red-400 text-xs">
                    <AlertTriangle className="w-3 h-3 mr-1" />
                    Exceeds remaining campaign amount
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Donation Button */}
          <Button
            onClick={useSmartContract && blockchainCampaignId !== undefined ? handleSmartContractDonation : handleDirectDonation}
            disabled={processing || !ethAmount || parseFloat(ethAmount) <= 0 || exceedsCap || (!useSmartContract && !recipientAddress)}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white"
          >
            {processing ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Processing Transaction...
              </>
            ) : (
              <>
                {useSmartContract && blockchainCampaignId !== undefined ? (
                  <>
                    <Shield className="w-4 h-4 mr-2" />
                    Donate {ethAmount || '0'} ETH via Smart Contract
                  </>
                ) : (
                  <>
                    <Wallet className="w-4 h-4 mr-2" />
                    Donate {ethAmount || '0'} ETH Direct Transfer
                  </>
                )}
              </>
            )}
          </Button>

          {/* Connection Status */}
          {isConnected && address ? (
            <div className="bg-slate-800 p-3 rounded-lg">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-white">Connected Wallet</span>
                <span className="text-xs text-green-400">Connected</span>
              </div>
              <div className="text-xs font-mono text-slate-300">
                {address.slice(0, 6)}...{address.slice(-4)}
              </div>
            </div>
          ) : (
            <div className="text-center">
              <Button onClick={connect} variant="outline" className="w-full">
                Connect MetaMask
              </Button>
            </div>
          )}

          {/* Transaction Info */}
          <div className="text-xs text-slate-400 space-y-1">
            {useSmartContract && blockchainCampaignId !== undefined ? (
              <>
                <div>• Smart contract ensures secure fund management</div>
                <div>• Funds held in escrow until campaign goals met</div>
                <div>• Transparent on-chain transaction records</div>
                <div>• Campaign owner can withdraw after deadline</div>
              </>
            ) : (
              <>
                <div>• Direct blockchain transfer to student wallet</div>
                <div>• Instant transfer without intermediaries</div>
                <div>• Lower gas fees than smart contract</div>
                <div>• Transaction confirmation takes 1-3 minutes</div>
              </>
            )}
            <div>• No platform fees (only network gas fees)</div>
          </div>
        </CardContent>
      </Card>

      {/* Receipt Display */}
      {showReceipt && receiptData && (
        <DonationReceipt 
          receiptData={receiptData}
          onDownload={() => setShowReceipt(false)}
        />
      )}
    </div>
  );
};

export default MetaMaskDonation;
