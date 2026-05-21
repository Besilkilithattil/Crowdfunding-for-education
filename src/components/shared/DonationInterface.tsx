
import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { Wallet, CreditCard } from 'lucide-react';
import { useWallet } from '@/context/WalletContext';
import { useAuth } from '@/context/AuthContext';

interface DonationInterfaceProps {
  campaignId: string;
  studentId: string;
  campaignTitle: string;
  studentName: string;
  instituteName: string;
  onDonationSuccess?: () => void;
}

const DonationInterface: React.FC<DonationInterfaceProps> = ({
  campaignId,
  studentId,
  campaignTitle,
  studentName,
  instituteName,
  onDonationSuccess
}) => {
  const [ethAmount, setEthAmount] = useState('');
  const [inrAmount, setInrAmount] = useState('');
  
  const { toast } = useToast();
  const { address, isConnected, connect } = useWallet();
  const { currentUser } = useAuth();

  const handleCryptoDonation = async () => {
    if (!ethAmount || parseFloat(ethAmount) <= 0) {
      toast({
        title: 'Invalid amount',
        description: 'Please enter a valid ETH amount',
        variant: 'destructive',
      });
      return;
    }

    if (!isConnected) {
      try {
        await connect();
        toast({
          title: 'Wallet connected',
          description: 'You can now proceed with your crypto donation',
        });
      } catch (error) {
        toast({
          title: 'Connection failed',
          description: 'Please install MetaMask or try again',
          variant: 'destructive',
        });
      }
      return;
    }

    // Show donation confirmation
    toast({
      title: 'Ready to donate',
      description: `Proceed with ${ethAmount} ETH donation through your connected wallet`,
    });
  };

  const handleINRDonation = async () => {
    if (!inrAmount || parseFloat(inrAmount) <= 0) {
      toast({
        title: 'Invalid amount',
        description: 'Please enter a valid INR amount',
        variant: 'destructive',
      });
      return;
    }

    // Show payment gateway options
    toast({
      title: 'Payment Gateway',
      description: `Proceed with ₹${inrAmount} donation through UPI, Card, or Net Banking`,
    });
  };

  return (
    <div className="space-y-6">
      <Card className="bg-slate-900 border-slate-700">
        <CardHeader>
          <CardTitle className="text-white text-xl">Donate</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Crypto Donation Section */}
          <div className="space-y-4">
            <div>
              <Label className="text-white text-base font-medium">
                Donate with Crypto (ETH)
              </Label>
              <Input
                type="number"
                step="any"
                min="0"
                value={ethAmount}
                onChange={(e) => setEthAmount(e.target.value)}
                placeholder="0.05"
                className="mt-2 bg-slate-800 border-slate-600 text-white placeholder-slate-400"
              />
            </div>
            
            <Button
              onClick={handleCryptoDonation}
              disabled={!ethAmount || parseFloat(ethAmount) <= 0}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white"
            >
              <Wallet className="w-4 h-4 mr-2" />
              {isConnected ? `Donate ${ethAmount} ETH` : 'Connect Wallet to Donate'}
            </Button>
            
            <p className="text-slate-400 text-sm">
              {isConnected ? 'Connected to MetaMask wallet' : 'Connect your MetaMask wallet to proceed'}
            </p>
          </div>

          {/* INR Donation Section */}
          <div className="space-y-4">
            <div>
              <Label className="text-white text-base font-medium">
                Donate with INR (Razorpay)
              </Label>
              <Input
                type="number"
                step="any"
                min="0"
                value={inrAmount}
                onChange={(e) => setInrAmount(e.target.value)}
                placeholder="1000"
                className="mt-2 bg-slate-800 border-slate-600 text-white placeholder-slate-400"
              />
            </div>
            
            <Button
              onClick={handleINRDonation}
              disabled={!inrAmount || parseFloat(inrAmount) <= 0}
              className="w-full bg-green-600 hover:bg-green-700 text-white"
            >
              <CreditCard className="w-4 h-4 mr-2" />
              Donate ₹{inrAmount || '0'} INR
            </Button>
          </div>

          {/* Wallet Connection Status */}
          {isConnected && address && (
            <div className="bg-slate-800 p-3 rounded-lg">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-white">Connected Wallet</span>
                <span className="text-xs text-green-400">✓ Ready</span>
              </div>
              <div className="text-xs font-mono text-slate-300">
                {address.slice(0, 6)}...{address.slice(-4)}
              </div>
            </div>
          )}

          <div className="space-y-2">
            <p className="text-slate-400 text-sm">
              Choose your preferred payment method to support this campaign
            </p>
            <div className="flex gap-2 text-xs text-slate-500">
              <span>✓ Secure payments</span>
              <span>✓ Direct to student</span>
              <span>✓ Transaction receipt</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default DonationInterface;
