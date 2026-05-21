
import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { Wallet, WifiOff, Copy, ExternalLink, Eye, EyeOff } from 'lucide-react';
import { useWallet } from '@/context/WalletContext';
import { ethers } from 'ethers';
import MetaMaskWalletDashboard from './MetaMaskWalletDashboard';

interface EnhancedWalletConnectProps {
  onWalletChange?: (address: string | null) => void;
  showBalance?: boolean;
  showDashboard?: boolean;
  className?: string;
}

const EnhancedWalletConnect: React.FC<EnhancedWalletConnectProps> = ({ 
  onWalletChange, 
  showBalance = true,
  showDashboard = false,
  className = "" 
}) => {
  const [balance, setBalance] = useState<string>('0');
  const [loading, setLoading] = useState(false);
  const [showDashboardView, setShowDashboardView] = useState(showDashboard);
  const { toast } = useToast();
  const { address, shortAddress, isConnected, connect, disconnect, provider } = useWallet();
  const isIframe = typeof window !== 'undefined' && window.self !== window.top;

  // Fetch real ETH balance
  const fetchBalance = async () => {
    if (!provider || !address) return;

    try {
      setLoading(true);
      const balance = await provider.getBalance(address);
      setBalance(ethers.formatEther(balance));
    } catch (error) {
      console.error('Failed to fetch balance:', error);
      toast({
        title: 'Error',
        description: 'Failed to fetch wallet balance',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isConnected && address) {
      fetchBalance();
      if (onWalletChange) {
        onWalletChange(address);
      }
    } else if (onWalletChange) {
      onWalletChange(null);
    }
  }, [isConnected, address, provider, onWalletChange]);

  const handleConnect = async () => {
    if (isIframe) {
      window.open(window.location.href, '_blank');
      toast({
        title: 'Opening in new tab',
        description: 'MetaMask popup requires opening in a new tab',
      });
      return;
    }
    try {
      await connect();
      toast({
        title: 'Wallet Connected',
        description: 'MetaMask wallet connected successfully!',
      });
    } catch (error) {
      toast({
        title: 'Connection Failed',
        description: 'Failed to connect wallet. Please try again.',
        variant: 'destructive',
      });
    }
  };

  const handleDisconnect = () => {
    disconnect();
    toast({
      title: 'Wallet Disconnected',
      description: 'Wallet has been disconnected.',
    });
  };

  const copyAddress = () => {
    if (address) {
      navigator.clipboard.writeText(address);
      toast({
        title: 'Address Copied',
        description: 'Wallet address copied to clipboard',
      });
    }
  };

  const openMetaMask = () => {
    window.open('chrome-extension://nkbihfbeogaeaoehlefnkodbefgpgknn/home.html', '_blank');
  };

  const openEtherscan = () => {
    if (address) {
      window.open(`https://etherscan.io/address/${address}`, '_blank');
    }
  };

  if (!isConnected) {
    return (
      <Card className={className}>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center text-base">
            <Wallet className="w-5 h-5 mr-2" />
            Connect Wallet
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center space-y-4">
            <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
              <div className="flex items-center justify-center mb-2">
                <img 
                  src="data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMzIiIGhlaWdodD0iMzIiIHZpZXdCb3g9IjAgMCAzMiAzMiIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPHJlY3Qgd2lkdGg9IjMyIiBoZWlnaHQ9IjMyIiByeD0iNCIgZmlsbD0iI0Y2ODUzQSIvPgo8cGF0aCBkPSJNMjUuNSA5TDE3IDE0LjVMMTguNSAxMS41TDI1LjUgOVoiIGZpbGw9IiNFMjc2MjYiLz4KPHA+PC9wPgo8L3N2Zz4K" 
                  alt="MetaMask" 
                  className="w-8 h-8 mb-2"
                />
                <span className="font-medium">MetaMask</span>
              </div>
              <p className="text-sm text-gray-600">
                Connect your MetaMask wallet to view real balance and transactions
              </p>
            </div>
            
            <Button 
              onClick={handleConnect}
              className="w-full"
            >
              Connect MetaMask
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Show full dashboard view if requested
  if (showDashboardView) {
    return (
      <div className={className}>
        <div className="mb-4 flex justify-end">
          <Button
            variant="ghost"
            onClick={() => setShowDashboardView(false)}
            className="text-sm"
          >
            <EyeOff className="w-4 h-4 mr-2" />
            Hide Dashboard
          </Button>
        </div>
        <MetaMaskWalletDashboard />
      </div>
    );
  }

  return (
    <Card className={className}>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between text-base">
          <div className="flex items-center">
            <Wallet className="w-5 h-5 mr-2" />
            Connected Wallet
          </div>
          <div className="flex items-center space-x-2">
            <Badge className="bg-green-500">Connected</Badge>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowDashboardView(true)}
              className="text-xs"
            >
              <Eye className="w-4 h-4 mr-1" />
              Dashboard
            </Button>
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Wallet Address */}
        <div className="bg-gray-50 dark:bg-gray-800 p-3 rounded-lg">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs text-gray-500 mb-1">Address</div>
              <div className="font-mono text-sm">{shortAddress}</div>
            </div>
            <div className="flex space-x-2">
              <Button variant="ghost" size="sm" onClick={copyAddress}>
                <Copy className="w-4 h-4" />
              </Button>
              <Button variant="ghost" size="sm" onClick={openEtherscan}>
                <ExternalLink className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>

        {/* Real Balance */}
        {showBalance && (
          <div className="space-y-2">
            <div className="text-sm font-medium">Real ETH Balance</div>
            <div className="bg-gray-50 dark:bg-gray-800 p-3 rounded-lg">
              <div className="flex justify-between items-center">
                <span className="text-sm">ETH</span>
                <span className="font-mono text-sm">
                  {loading ? 'Loading...' : `${parseFloat(balance).toFixed(6)} ETH`}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* External Links */}
        <div className="space-y-2">
          <div className="text-sm font-medium">MetaMask Actions</div>
          <div className="flex space-x-2">
            <Button 
              variant="outline" 
              size="sm"
              onClick={openMetaMask}
              className="flex-1"
            >
              <ExternalLink className="w-3 h-3 mr-1" />
              Open MetaMask
            </Button>
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => window.open('https://portfolio.metamask.io/', '_blank')}
              className="flex-1"
            >
              <ExternalLink className="w-3 h-3 mr-1" />
              Portfolio
            </Button>
          </div>
        </div>

        {/* Disconnect Button */}
        <Button 
          variant="outline" 
          onClick={handleDisconnect}
          className="w-full text-red-600 hover:text-red-700"
        >
          <WifiOff className="w-4 h-4 mr-2" />
          Disconnect Wallet
        </Button>
      </CardContent>
    </Card>
  );
};

export default EnhancedWalletConnect;
