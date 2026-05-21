
import React, { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Wallet, Shield, CreditCard, Loader2, Copy, AlertTriangle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/context/AuthContext';
import { useWallet } from '@/context/WalletContext';
import { supabase } from '@/integrations/supabase/client';
import { donateToBlockchainCampaign } from '@/services/blockchainService';
import { ethers } from 'ethers';
import DonationReceipt from './DonationReceipt';

interface ComprehensiveDonationInterfaceProps {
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

const ComprehensiveDonationInterface: React.FC<ComprehensiveDonationInterfaceProps> = ({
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
  const [inrAmount, setInrAmount] = useState('');
  const [ethAmount, setEthAmount] = useState('');
  const [processingRazorpay, setProcessingRazorpay] = useState(false);
  const [processingCrypto, setProcessingCrypto] = useState(false);
  const [razorpayKey, setRazorpayKey] = useState<string | null>(null);
  const [showReceipt, setShowReceipt] = useState(false);
  const [receiptData, setReceiptData] = useState<any>(null);
  const [useSmartContract, setUseSmartContract] = useState(true);
  const [ethToInrRate] = useState(200000); // 1 ETH = 2,00,000 INR
  
  const { toast } = useToast();
  const { currentUser } = useAuth();
  const { address, isConnected, connect, signer } = useWallet();

  // Calculate remaining amount
  const remainingAmount = targetAmount - raisedAmount;
  const inrDonationAmount = parseFloat(inrAmount) || 0;
  const ethDonationAmount = parseFloat(ethAmount) || 0;
  const ethAmountInInr = ethDonationAmount * ethToInrRate;
  const maxEthDonation = remainingAmount / ethToInrRate;
  const exceedsCapInr = inrDonationAmount > remainingAmount;
  const exceedsCapEth = ethAmountInInr > remainingAmount;

  const recipientAddress = studentWalletAddress || studentId;

  // Fetch Razorpay key
  useEffect(() => {
    const fetchRazorpayKey = async () => {
      try {
        const response = await fetch(
          'https://mzdozbqanwzosjbbgcdp.supabase.co/functions/v1/get-razorpay-key',
          { method: 'GET', headers: { 'Content-Type': 'application/json' } }
        );
        const data = await response.json();
        if (data.key) setRazorpayKey(data.key);
      } catch (error) {
        console.error('Error fetching Razorpay key:', error);
      }
    };
    fetchRazorpayKey();
  }, []);

  const copyWalletAddress = () => {
    if (recipientAddress) {
      navigator.clipboard.writeText(recipientAddress);
      toast({ title: 'Address copied', description: 'Wallet address copied to clipboard' });
    }
  };

  const handleRazorpayDonation = async () => {
    if (!inrAmount || inrDonationAmount <= 0) {
      toast({ title: 'Invalid amount', description: 'Please enter a valid donation amount', variant: 'destructive' });
      return;
    }
    if (exceedsCapInr) {
      toast({ title: 'Donation exceeds cap', description: `Maximum: ₹${remainingAmount.toLocaleString()}`, variant: 'destructive' });
      return;
    }
    if (!razorpayKey) {
      toast({ title: 'Payment unavailable', description: 'Razorpay not configured', variant: 'destructive' });
      return;
    }

    setProcessingRazorpay(true);
    try {
      const options = {
        key: razorpayKey,
        amount: inrDonationAmount * 100,
        currency: 'INR',
        name: 'EduChain',
        description: `Donation for ${campaignTitle}`,
        image: '/favicon.ico',
        prefill: { name: currentUser?.name || '', email: currentUser?.email || '' },
        theme: { color: '#3B82F6' },
        handler: async (response: any) => {
          await supabase.from('donations').insert({
            campaign_id: campaignId,
            donor_id: currentUser?.id || null,
            donor_name: currentUser?.name || currentUser?.email || 'Anonymous',
            donor_email: currentUser?.email || 'anonymous@donor.com',
            amount: inrDonationAmount,
            amount_in_inr: inrDonationAmount,
            currency: 'INR',
            payment_method: 'razorpay',
            razorpay_payment_id: response.razorpay_payment_id,
            status: 'completed'
          });

          setReceiptData({
            donorName: currentUser?.name || currentUser?.email || 'Anonymous',
            donorEmail: currentUser?.email,
            campaignTitle,
            campaignId,
            donationMethod: 'razorpay',
            currency: 'INR',
            amount: inrDonationAmount,
            platformFee: inrDonationAmount * 0.001,
            transactionId: response.razorpay_payment_id,
            timestamp: new Date(),
            studentName,
            instituteName,
          });
          setShowReceipt(true);
          toast({ title: 'Payment successful!', description: `Donation of ₹${inrAmount} processed` });
          setInrAmount('');
          onDonationSuccess?.();
        },
        modal: { ondismiss: () => toast({ title: 'Payment cancelled', variant: 'destructive' }) }
      };
      new (window as any).Razorpay(options).open();
    } catch (error: any) {
      toast({ title: 'Payment failed', description: error.message, variant: 'destructive' });
    } finally {
      setProcessingRazorpay(false);
    }
  };

  const handleCryptoDonation = async () => {
    if (!isConnected) {
      try { await connect(); } catch { toast({ title: 'Connection failed', variant: 'destructive' }); return; }
    }
    if (!ethAmount || ethDonationAmount <= 0) {
      toast({ title: 'Invalid amount', description: 'Enter valid ETH amount', variant: 'destructive' });
      return;
    }
    if (exceedsCapEth) {
      toast({ title: 'Donation exceeds cap', description: `Max: ₹${remainingAmount.toLocaleString()} (${maxEthDonation.toFixed(4)} ETH)`, variant: 'destructive' });
      return;
    }
    if (!signer) {
      toast({ title: 'Wallet not ready', variant: 'destructive' });
      return;
    }

    setProcessingCrypto(true);
    try {
      let txHash: string;
      
      if (useSmartContract && blockchainCampaignId !== undefined) {
        const result = await donateToBlockchainCampaign(signer, blockchainCampaignId, ethAmount);
        txHash = result.txHash;
      } else {
        if (!recipientAddress) {
          toast({ title: 'No recipient address', variant: 'destructive' });
          return;
        }
        const tx = await signer.sendTransaction({
          to: recipientAddress,
          value: ethers.parseEther(ethAmount),
          gasLimit: 21000,
        });
        await tx.wait();
        txHash = tx.hash;
      }

      await supabase.from('donations').insert({
        campaign_id: campaignId,
        donor_id: currentUser?.id || null,
        donor_name: currentUser?.name || currentUser?.email || 'Anonymous',
        donor_email: currentUser?.email || 'anonymous@donor.com',
        donor_wallet_address: address,
        amount: ethDonationAmount,
        amount_in_inr: ethAmountInInr,
        currency: 'ETH',
        crypto_currency: 'ETH',
        conversion_rate: ethToInrRate,
        payment_method: useSmartContract ? 'smart-contract' : 'metamask-direct',
        transaction_hash: txHash,
        status: 'completed'
      });

      setReceiptData({
        donorName: currentUser?.name || currentUser?.email || 'Anonymous',
        donorEmail: currentUser?.email,
        walletAddress: address,
        campaignTitle,
        campaignId,
        donationMethod: useSmartContract ? 'smart-contract' : 'metamask-direct',
        currency: 'ETH',
        amount: ethDonationAmount,
        amountInInr: ethAmountInInr,
        platformFee: 0,
        transactionId: txHash,
        timestamp: new Date(),
        studentName,
        instituteName,
        creatorWallet: studentWalletAddress,
      });
      setShowReceipt(true);
      toast({ title: 'Donation successful!', description: `${ethAmount} ETH confirmed on blockchain` });
      setEthAmount('');
      onDonationSuccess?.();
    } catch (error: any) {
      let msg = 'Failed to process donation';
      if (error.code === 'ACTION_REJECTED') msg = 'Transaction rejected';
      else if (error.code === 'INSUFFICIENT_FUNDS') msg = 'Insufficient ETH balance';
      toast({ title: 'Donation failed', description: msg, variant: 'destructive' });
    } finally {
      setProcessingCrypto(false);
    }
  };

  return (
    <div className="space-y-4">
      <Card className="bg-slate-900 border-slate-700">
        <CardContent className="p-6">
          <div className="flex items-center justify-between mb-4">
            <span className="text-white font-semibold">Make a Donation</span>
            <div className="flex items-center text-xs bg-green-600 text-white px-2 py-1 rounded">
              <Shield className="w-3 h-3 mr-1" />
              Secure
            </div>
          </div>

          {/* Campaign Progress */}
          <div className="bg-slate-800 p-3 rounded-lg mb-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-300">Progress:</span>
              <span className="text-white font-medium">₹{raisedAmount.toLocaleString()} / ₹{targetAmount.toLocaleString()}</span>
            </div>
            <div className="flex items-center justify-between text-sm mt-1">
              <span className="text-slate-300">Remaining:</span>
              <span className="text-green-400 font-medium">₹{remainingAmount.toLocaleString()}</span>
            </div>
          </div>

          {/* Payment Method Tabs */}
          <Tabs defaultValue="razorpay" className="w-full">
            <TabsList className="grid w-full grid-cols-2 bg-slate-800">
              <TabsTrigger value="razorpay" className="data-[state=active]:bg-blue-600">
                <CreditCard className="w-4 h-4 mr-2" />
                Razorpay
              </TabsTrigger>
              <TabsTrigger value="crypto" className="data-[state=active]:bg-blue-600">
                <Wallet className="w-4 h-4 mr-2" />
                Crypto
              </TabsTrigger>
            </TabsList>

            {/* Razorpay Tab */}
            <TabsContent value="razorpay" className="space-y-4 mt-4">
              <div className="space-y-2">
                <Label className="text-white">Amount (INR)</Label>
                <Input
                  type="number"
                  min="1"
                  value={inrAmount}
                  onChange={(e) => setInrAmount(e.target.value)}
                  placeholder="Enter amount in ₹"
                  className="bg-slate-800 border-slate-600 text-white"
                />
                {exceedsCapInr && <p className="text-red-400 text-xs">Exceeds remaining amount</p>}
              </div>
              <Button
                onClick={handleRazorpayDonation}
                disabled={processingRazorpay || !inrAmount || inrDonationAmount <= 0 || exceedsCapInr || !razorpayKey}
                className="w-full bg-blue-600 hover:bg-blue-700"
              >
                {processingRazorpay ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Processing...</> 
                  : <><CreditCard className="w-4 h-4 mr-2" />Pay ₹{inrAmount || '0'}</>}
              </Button>
              <div className="text-xs text-slate-400">
                <div>• Cards, UPI, Net Banking, Wallets</div>
                <div>• Platform fee: 0.1%</div>
              </div>
            </TabsContent>

            {/* Crypto Tab */}
            <TabsContent value="crypto" className="space-y-4 mt-4">
              {blockchainCampaignId !== undefined && studentWalletAddress && (
                <div className="bg-slate-800 p-3 rounded-lg">
                  <div className="flex items-center justify-between">
                    <div>
                      <Label className="text-white text-sm">Payment Method</Label>
                      <p className="text-xs text-slate-400">
                        {useSmartContract ? 'Smart contract with escrow' : 'Direct wallet transfer'}
                      </p>
                    </div>
                    <Button size="sm" variant="outline" onClick={() => setUseSmartContract(!useSmartContract)}
                      className="bg-slate-700 border-slate-600 text-white hover:bg-slate-600">
                      {useSmartContract ? 'Use Direct' : 'Use Contract'}
                    </Button>
                  </div>
                </div>
              )}

              {recipientAddress && (
                <div className="bg-slate-800 p-3 rounded-lg">
                  <div className="flex items-center justify-between mb-2">
                    <Label className="text-slate-300">Student Wallet:</Label>
                    <Button size="sm" variant="ghost" onClick={copyWalletAddress} className="text-slate-400 hover:text-white">
                      <Copy className="w-3 h-3 mr-1" />Copy
                    </Button>
                  </div>
                  <div className="text-xs font-mono text-white break-all">{recipientAddress}</div>
                </div>
              )}

              <div className="space-y-2">
                <Label className="text-white">Amount (ETH)</Label>
                <div className="flex space-x-2">
                  <Input
                    type="number"
                    step="0.000001"
                    min="0"
                    value={ethAmount}
                    onChange={(e) => setEthAmount(e.target.value)}
                    placeholder="0.001"
                    className="bg-slate-800 border-slate-600 text-white"
                  />
                  <Button variant="outline" onClick={() => setEthAmount(maxEthDonation.toFixed(6))}
                    className="px-3 bg-slate-800 border-slate-600 text-white hover:bg-slate-700">Max</Button>
                </div>
                {ethAmount && (
                  <div className="text-sm text-slate-300">≈ ₹{ethAmountInInr.toLocaleString()}</div>
                )}
                {exceedsCapEth && (
                  <div className="flex items-center text-red-400 text-xs">
                    <AlertTriangle className="w-3 h-3 mr-1" />Exceeds remaining amount
                  </div>
                )}
              </div>

              <Button
                onClick={handleCryptoDonation}
                disabled={processingCrypto || !ethAmount || ethDonationAmount <= 0 || exceedsCapEth}
                className="w-full bg-blue-600 hover:bg-blue-700"
              >
                {processingCrypto ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Processing...</>
                  : <><Wallet className="w-4 h-4 mr-2" />Donate {ethAmount || '0'} ETH</>}
              </Button>

              {isConnected && address ? (
                <div className="bg-slate-800 p-3 rounded-lg">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-white">Connected</span>
                    <span className="text-xs text-green-400">{address.slice(0, 6)}...{address.slice(-4)}</span>
                  </div>
                </div>
              ) : (
                <Button onClick={connect} variant="outline" className="w-full">Connect MetaMask</Button>
              )}

              <div className="text-xs text-slate-400">
                <div>• {useSmartContract && blockchainCampaignId !== undefined ? 'Smart contract escrow protection' : 'Direct blockchain transfer'}</div>
                <div>• No platform fees (only gas)</div>
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {showReceipt && receiptData && (
        <DonationReceipt receiptData={receiptData} onDownload={() => setShowReceipt(false)} />
      )}
    </div>
  );
};

export default ComprehensiveDonationInterface;
