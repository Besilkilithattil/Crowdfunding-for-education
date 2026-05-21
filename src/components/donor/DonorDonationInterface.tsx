import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useToast } from '@/hooks/use-toast';
import { Wallet, CreditCard, ArrowLeftRight, CheckCircle, Clock, Info } from 'lucide-react';
import { useWallet } from '@/context/WalletContext';
import { useAuth } from '@/context/AuthContext';
import DonationReceipt from '@/components/shared/DonationReceipt';

interface DonorDonationInterfaceProps {
  campaignId: string;
  studentId: string;
  campaignTitle: string;
  studentName: string;
  instituteName: string;
  targetAmount: number;
  raisedAmount: number;
  studentWalletAddress?: string;
  onDonationSuccess?: () => void;
}

const DonorDonationInterface: React.FC<DonorDonationInterfaceProps> = ({
  campaignId,
  studentId,
  campaignTitle,
  studentName,
  instituteName,
  targetAmount,
  raisedAmount,
  studentWalletAddress,
  onDonationSuccess,
}) => {
  const [paymentMode, setPaymentMode] = useState<'crypto' | 'razorpay'>('crypto');
  const [amountINR, setAmountINR] = useState('');
  const [isDonating, setIsDonating] = useState(false);
  const [showReceipt, setShowReceipt] = useState(false);
  const [showMetaMaskConfirm, setShowMetaMaskConfirm] = useState(false);
  const [receiptData, setReceiptData] = useState<any>(null);

  const { toast } = useToast();
  const { address, isConnected, connect } = useWallet();
  const { currentUser } = useAuth();

  // Real-time ETH conversion rate
  const ETH_TO_INR = 250000; // 1 ETH ≈ ₹2,50,000

  const convertINRToETH = (inr: number): number => {
    return inr / ETH_TO_INR;
  };

  const remainingAmount = targetAmount - raisedAmount;
  const progressPercentage = (raisedAmount / targetAmount) * 100;
  const isCampaignFullyFunded = raisedAmount >= targetAmount;

  const validateDonationAmount = (donationAmount: number): boolean => {
    if (donationAmount <= 0 || isNaN(donationAmount)) {
      toast({
        title: 'Invalid Amount',
        description: 'Please enter a valid donation amount.',
        variant: 'destructive',
      });
      return false;
    }

    if (isCampaignFullyFunded) {
      toast({
        title: 'Campaign Fully Funded',
        description: 'This campaign has already reached its funding goal.',
        variant: 'destructive',
      });
      return false;
    }

    if (donationAmount > remainingAmount) {
      toast({
        title: 'Amount Exceeds Remaining Goal',
        description: `This campaign needs only ₹${remainingAmount.toLocaleString()} more.`,
        variant: 'destructive',
      });
      return false;
    }

    return true;
  };

  const generateReceiptData = (
    donationAmount: number,
    ethAmount: number,
    txHash: string
  ) => {
    return {
      donorName: currentUser?.name || 'Anonymous Donor',
      donorEmail: currentUser?.email,
      walletAddress: address,
      campaignTitle,
      campaignId,
      donationMethod: 'crypto',
      currency: 'ETH',
      amount: donationAmount,
      cryptoAmount: ethAmount,
      cryptoCurrency: 'ETH',
      transactionId: txHash,
      timestamp: new Date(),
      studentName,
      instituteName,
      creatorWallet: studentWalletAddress,
    };
  };

  const handleMetaMaskDonation = async () => {
    const donationAmount = parseFloat(amountINR);

    if (!validateDonationAmount(donationAmount)) return;

    if (!isConnected) {
      try {
        await connect();
        toast({
          title: 'Wallet Connected',
          description: 'Please confirm your donation again.',
        });
      } catch (error) {
        toast({
          title: 'MetaMask Not Found',
          description: 'Please install MetaMask to donate with crypto.',
          variant: 'destructive',
        });
      }
      return;
    }

    setShowMetaMaskConfirm(true);
  };

  const confirmMetaMaskDonation = async () => {
    const donationAmount = parseFloat(amountINR);
    const ethAmount = convertINRToETH(donationAmount);

    setShowMetaMaskConfirm(false);
    setIsDonating(true);

    try {
      if (!studentWalletAddress) {
        throw new Error('Student wallet address not found');
      }

      // Import ethers for transaction
      const { ethers } = await import('ethers');
      const { supabase } = await import('@/integrations/supabase/client');

      // Request MetaMask provider
      const ethereum = (window as any).ethereum;
      if (!ethereum) {
        throw new Error('MetaMask not installed');
      }

      const provider = new ethers.BrowserProvider(ethereum);
      const signer = await provider.getSigner();

      // Create transaction
      const tx = {
        to: studentWalletAddress,
        value: ethers.parseEther(ethAmount.toString()),
      };

      toast({
        title: 'MetaMask Confirmation Required',
        description: 'Please confirm the transaction in MetaMask extension',
      });

      // Send transaction - This will trigger MetaMask popup
      const transaction = await signer.sendTransaction(tx);

      toast({
        title: 'Transaction Submitted',
        description: 'Waiting for blockchain confirmation...',
      });

      // Wait for transaction to be mined
      const receipt = await transaction.wait();

      if (!receipt) {
        throw new Error('Transaction receipt not found');
      }

      // Get user profile
      const { data: profileData } = await supabase
        .from('profiles')
        .select('id')
        .eq('user_id', currentUser?.id)
        .single();

      if (!profileData) {
        throw new Error('User profile not found');
      }

      // Save donation to database
      const { error: donationError } = await supabase.from('donations').insert({
        campaign_id: campaignId,
        donor_id: profileData.id,
        amount: ethAmount,
        amount_in_inr: donationAmount,
        currency: 'ETH',
        payment_method: 'crypto',
        crypto_currency: 'ETH',
        transaction_hash: receipt.hash,
        donor_name: currentUser?.name || 'Anonymous',
        donor_email: currentUser?.email || '',
        donor_wallet_address: address,
        status: 'completed',
      });

      if (donationError) throw donationError;

      // Update campaign raised amount
      const { error: updateError } = await supabase
        .from('campaigns')
        .update({ raised_amount: raisedAmount + donationAmount })
        .eq('id', campaignId);

      if (updateError) throw updateError;

      // Generate receipt
      const receiptData = generateReceiptData(donationAmount, ethAmount, receipt.hash);
      setReceiptData(receiptData);
      setShowReceipt(true);

      toast({
        title: '🎉 Donation Successful!',
        description: `Thank you for supporting ${studentName}'s education!`,
      });

      onDonationSuccess?.();
    } catch (error: any) {
      console.error('Donation error:', error);
      
      let errorMessage = 'There was an error processing your donation.';
      
      if (error.code === 'ACTION_REJECTED') {
        errorMessage = 'Transaction was rejected in MetaMask';
      } else if (error.message?.includes('insufficient funds')) {
        errorMessage = 'Insufficient funds in your wallet';
      } else if (error.message) {
        errorMessage = error.message;
      }

      toast({
        title: 'Donation Failed',
        description: errorMessage,
        variant: 'destructive',
      });
    } finally {
      setIsDonating(false);
    }
  };

  const ethEquivalent = parseFloat(amountINR) ? convertINRToETH(parseFloat(amountINR)) : 0;

  return (
    <div className="space-y-6">
      {/* Campaign Details Card */}
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">{campaignTitle}</CardTitle>
          <div className="flex items-center gap-2 text-muted-foreground">
            <span className="font-medium">{studentName}</span>
            <span>•</span>
            <span>{instituteName}</span>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-sm font-medium">Funding Progress</span>
              <Badge variant="secondary">{Math.round(progressPercentage)}%</Badge>
            </div>
            <Progress value={progressPercentage} className="h-3" />
            <div className="flex justify-between text-sm">
              <span className="text-green-600 font-semibold">
                ₹{raisedAmount.toLocaleString()} raised
              </span>
              <span className="text-muted-foreground">
                Goal: ₹{targetAmount.toLocaleString()}
              </span>
            </div>
          </div>

          {!isCampaignFullyFunded && (
            <Alert>
              <Info className="h-4 w-4" />
              <AlertDescription>
                Only ₹{remainingAmount.toLocaleString()} more needed to reach the goal!
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>

      {/* Payment Mode Selection */}
      {!isCampaignFullyFunded && (
        <Card>
          <CardHeader>
            <CardTitle>Choose Payment Method</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <Button
                variant={paymentMode === 'razorpay' ? 'default' : 'outline'}
                onClick={() => setPaymentMode('razorpay')}
                className="h-24 flex flex-col items-center justify-center gap-2"
                disabled
              >
                <CreditCard className="w-8 h-8" />
                <div className="text-center">
                  <div className="font-semibold">INR (Razorpay)</div>
                  <Badge variant="secondary" className="mt-1">Coming Soon</Badge>
                </div>
              </Button>
              <Button
                variant={paymentMode === 'crypto' ? 'default' : 'outline'}
                onClick={() => setPaymentMode('crypto')}
                className="h-24 flex flex-col items-center justify-center gap-2"
              >
                <Wallet className="w-8 h-8" />
                <div className="text-center">
                  <div className="font-semibold">Crypto (MetaMask)</div>
                  <Badge variant="default" className="mt-1">Active</Badge>
                </div>
              </Button>
            </div>

            {/* MetaMask Donation Interface */}
            {paymentMode === 'crypto' && (
              <div className="space-y-4">
                {/* Wallet Connection Status */}
                <div className="bg-muted/50 p-4 rounded-lg">
                  <div className="flex items-center justify-between">
                    <span className="font-medium">Wallet Status</span>
                    {isConnected ? (
                      <Badge variant="default" className="bg-green-600">
                        <CheckCircle className="w-3 h-3 mr-1" />
                        Connected
                      </Badge>
                    ) : (
                      <Badge variant="secondary">
                        <Clock className="w-3 h-3 mr-1" />
                        Not Connected
                      </Badge>
                    )}
                  </div>
                  {isConnected && address && (
                    <p className="text-sm text-muted-foreground mt-2 font-mono">
                      {address.slice(0, 6)}...{address.slice(-4)}
                    </p>
                  )}
                </div>

                {/* Amount Input */}
                <div className="space-y-2">
                  <Label htmlFor="amount">Enter Donation Amount (INR)</Label>
                  <Input
                    id="amount"
                    type="number"
                    placeholder="5000"
                    value={amountINR}
                    onChange={(e) => setAmountINR(e.target.value)}
                    className="text-lg h-12"
                  />
                </div>

                {/* Real-time Conversion Display */}
                {amountINR && !isNaN(parseFloat(amountINR)) && (
                  <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg space-y-2">
                    <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
                      <span>₹{parseFloat(amountINR).toLocaleString()}</span>
                      <ArrowLeftRight className="w-4 h-4" />
                      <span>{ethEquivalent.toFixed(6)} ETH</span>
                    </div>
                    <p className="text-xs text-center text-muted-foreground">
                      Exchange Rate: 1 ETH ≈ ₹{ETH_TO_INR.toLocaleString()}
                    </p>
                  </div>
                )}

                {/* Donate Button */}
                <Button
                  onClick={handleMetaMaskDonation}
                  disabled={!amountINR || parseFloat(amountINR) <= 0 || isDonating}
                  className="w-full h-12 text-lg"
                  size="lg"
                >
                  {isDonating ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                      Processing...
                    </>
                  ) : isConnected ? (
                    <>
                      <Wallet className="w-5 h-5 mr-2" />
                      Donate ₹{amountINR}
                    </>
                  ) : (
                    <>
                      <Wallet className="w-5 h-5 mr-2" />
                      Connect MetaMask & Donate
                    </>
                  )}
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* MetaMask Confirmation Dialog */}
      <Dialog open={showMetaMaskConfirm} onOpenChange={setShowMetaMaskConfirm}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm MetaMask Transaction</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <Alert>
              <Info className="h-4 w-4" />
              <AlertDescription>
                Clicking "Confirm Donation" will open MetaMask for transaction approval. 
                Make sure you have sufficient ETH in your wallet.
              </AlertDescription>
            </Alert>

            <div className="bg-muted p-4 rounded-lg space-y-2">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Amount (INR):</span>
                <span className="font-semibold">₹{parseFloat(amountINR).toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Amount (ETH):</span>
                <span className="font-semibold">{ethEquivalent.toFixed(6)} ETH</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">To Student:</span>
                <span className="font-semibold">{studentName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Wallet Address:</span>
                <span className="font-mono text-xs">
                  {studentWalletAddress?.slice(0, 6)}...{studentWalletAddress?.slice(-4)}
                </span>
              </div>
            </div>

            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={() => setShowMetaMaskConfirm(false)}
                className="flex-1"
              >
                Cancel
              </Button>
              <Button
                onClick={confirmMetaMaskDonation}
                disabled={isDonating}
                className="flex-1"
              >
                {isDonating ? 'Processing...' : 'Confirm Donation'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Receipt Dialog */}
      <Dialog open={showReceipt} onOpenChange={setShowReceipt}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Donation Receipt</DialogTitle>
          </DialogHeader>
          {receiptData && <DonationReceipt receiptData={receiptData} />}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default DonorDonationInterface;
