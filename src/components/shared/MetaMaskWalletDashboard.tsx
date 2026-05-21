
import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { 
  Wallet, 
  ExternalLink, 
  Copy, 
  RefreshCw, 
  TrendingUp, 
  ArrowUpRight, 
  ArrowDownLeft,
  Clock,
  CheckCircle,
  XCircle
} from 'lucide-react';
import { useWallet } from '@/context/WalletContext';
import { ethers } from 'ethers';

interface Transaction {
  hash: string;
  from: string;
  to: string;
  value: string;
  timestamp: number;
  status: 'pending' | 'confirmed' | 'failed';
  type: 'sent' | 'received';
  gasUsed?: string;
  gasPrice?: string;
}

const MetaMaskWalletDashboard: React.FC = () => {
  const [balance, setBalance] = useState<string>('0');
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(false);
  const [networkInfo, setNetworkInfo] = useState<any>(null);
  const { toast } = useToast();
  const { address, isConnected, connect, provider } = useWallet();

  // Fetch real wallet balance
  const fetchWalletBalance = async () => {
    if (!provider || !address) return;

    try {
      setLoading(true);
      const balance = await provider.getBalance(address);
      setBalance(ethers.formatEther(balance));

      // Get network information
      const network = await provider.getNetwork();
      setNetworkInfo(network);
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

  // Fetch recent transactions (mock implementation - real would need API)
  const fetchTransactions = async () => {
    if (!address) return;

    // Mock recent transactions - in real app, you'd use an API like Etherscan
    const mockTransactions: Transaction[] = [
      {
        hash: '0x1234...5678',
        from: '0xabcd...efgh',
        to: address,
        value: '0.05',
        timestamp: Date.now() - 3600000,
        status: 'confirmed',
        type: 'received',
        gasUsed: '21000',
        gasPrice: '20'
      },
      {
        hash: '0x5678...9abc',
        from: address,
        to: '0x9999...1111',
        value: '0.02',
        timestamp: Date.now() - 7200000,
        status: 'confirmed',
        type: 'sent',
        gasUsed: '21000',
        gasPrice: '18'
      }
    ];

    setTransactions(mockTransactions);
  };

  useEffect(() => {
    if (isConnected && address) {
      fetchWalletBalance();
      fetchTransactions();
    }
  }, [isConnected, address, provider]);

  const copyAddress = () => {
    if (address) {
      navigator.clipboard.writeText(address);
      toast({
        title: 'Address copied',
        description: 'Wallet address copied to clipboard',
      });
    }
  };

  const openMetaMaskPortfolio = () => {
    window.open(`https://portfolio.metamask.io/`, '_blank');
  };

  const openEtherscan = () => {
    if (address) {
      window.open(`https://etherscan.io/address/${address}`, '_blank');
    }
  };

  const openMetaMaskExtension = () => {
    window.open('chrome-extension://nkbihfbeogaeaoehlefnkodbefgpgknn/home.html', '_blank');
  };

  const formatAddress = (addr: string) => {
    return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
  };

  const formatTime = (timestamp: number) => {
    return new Date(timestamp).toLocaleString();
  };

  if (!isConnected) {
    return (
      <Card className="bg-slate-900 border-slate-700">
        <CardHeader>
          <CardTitle className="text-white">MetaMask Wallet</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center space-y-4">
            <p className="text-slate-300">Connect your MetaMask wallet to view dashboard</p>
            <Button onClick={connect} className="bg-orange-500 hover:bg-orange-600">
              Connect MetaMask
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Wallet Overview */}
      <Card className="bg-slate-900 border-slate-700">
        <CardHeader>
          <CardTitle className="text-white flex items-center justify-between">
            <div className="flex items-center">
              <Wallet className="w-5 h-5 mr-2" />
              MetaMask Wallet
            </div>
            <div className="flex space-x-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={fetchWalletBalance}
                disabled={loading}
                className="text-slate-400 hover:text-white"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={openMetaMaskExtension}
                className="text-slate-400 hover:text-white"
              >
                <ExternalLink className="w-4 h-4" />
              </Button>
            </div>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Address */}
          <div className="bg-slate-800 p-4 rounded-lg">
            <div className="flex items-center justify-between mb-2">
              <span className="text-slate-300 text-sm">Wallet Address</span>
              <Button
                variant="ghost"
                size="sm"
                onClick={copyAddress}
                className="text-slate-400 hover:text-white"
              >
                <Copy className="w-4 h-4" />
              </Button>
            </div>
            <div className="font-mono text-white text-sm break-all">
              {address}
            </div>
          </div>

          {/* Balance */}
          <div className="bg-slate-800 p-4 rounded-lg">
            <div className="text-slate-300 text-sm mb-1">ETH Balance</div>
            <div className="text-2xl font-bold text-white">
              {parseFloat(balance).toFixed(6)} ETH
            </div>
            {networkInfo && (
              <div className="text-xs text-slate-400 mt-1">
                Network: {networkInfo.name} (Chain ID: {networkInfo.chainId.toString()})
              </div>
            )}
          </div>

          {/* Quick Actions */}
          <div className="grid grid-cols-2 gap-3">
            <Button
              onClick={openMetaMaskPortfolio}
              variant="outline"
              className="bg-slate-800 border-slate-600 text-white hover:bg-slate-700"
            >
              <TrendingUp className="w-4 h-4 mr-2" />
              Portfolio
            </Button>
            <Button
              onClick={openEtherscan}
              variant="outline"
              className="bg-slate-800 border-slate-600 text-white hover:bg-slate-700"
            >
              <ExternalLink className="w-4 h-4 mr-2" />
              Etherscan
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Recent Transactions */}
      <Card className="bg-slate-900 border-slate-700">
        <CardHeader>
          <CardTitle className="text-white">Recent Transactions</CardTitle>
        </CardHeader>
        <CardContent>
          {transactions.length === 0 ? (
            <div className="text-center text-slate-400 py-8">
              <Clock className="w-8 h-8 mx-auto mb-2 opacity-50" />
              <p>No recent transactions</p>
            </div>
          ) : (
            <div className="space-y-3">
              {transactions.map((tx, index) => (
                <div key={index} className="bg-slate-800 p-4 rounded-lg">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center space-x-2">
                      {tx.type === 'sent' ? (
                        <ArrowUpRight className="w-4 h-4 text-red-400" />
                      ) : (
                        <ArrowDownLeft className="w-4 h-4 text-green-400" />
                      )}
                      <span className="text-white font-medium">
                        {tx.type === 'sent' ? 'Sent' : 'Received'}
                      </span>
                      {tx.status === 'confirmed' ? (
                        <CheckCircle className="w-4 h-4 text-green-400" />
                      ) : tx.status === 'failed' ? (
                        <XCircle className="w-4 h-4 text-red-400" />
                      ) : (
                        <Clock className="w-4 h-4 text-yellow-400" />
                      )}
                    </div>
                    <div className="text-white font-mono">
                      {tx.value} ETH
                    </div>
                  </div>
                  
                  <div className="text-xs text-slate-400 space-y-1">
                    <div>Hash: {tx.hash}</div>
                    <div>
                      {tx.type === 'sent' ? 'To' : 'From'}: {formatAddress(tx.type === 'sent' ? tx.to : tx.from)}
                    </div>
                    <div>Time: {formatTime(tx.timestamp)}</div>
                    {tx.gasUsed && (
                      <div>Gas Used: {tx.gasUsed} @ {tx.gasPrice} gwei</div>
                    )}
                  </div>
                  
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => window.open(`https://etherscan.io/tx/${tx.hash}`, '_blank')}
                    className="mt-2 text-blue-400 hover:text-blue-300 p-0 h-auto"
                  >
                    View on Etherscan
                    <ExternalLink className="w-3 h-3 ml-1" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* External Links */}
      <Card className="bg-slate-900 border-slate-700">
        <CardHeader>
          <CardTitle className="text-white">MetaMask Resources</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 gap-3">
            <Button
              onClick={openMetaMaskExtension}
              variant="outline"
              className="bg-slate-800 border-slate-600 text-white hover:bg-slate-700 justify-start"
            >
              <Wallet className="w-4 h-4 mr-3" />
              Open MetaMask Extension
              <ExternalLink className="w-4 h-4 ml-auto" />
            </Button>
            
            <Button
              onClick={openMetaMaskPortfolio}
              variant="outline"
              className="bg-slate-800 border-slate-600 text-white hover:bg-slate-700 justify-start"
            >
              <TrendingUp className="w-4 h-4 mr-3" />
              MetaMask Portfolio Dashboard
              <ExternalLink className="w-4 h-4 ml-auto" />
            </Button>
            
            <Button
              onClick={openEtherscan}
              variant="outline"
              className="bg-slate-800 border-slate-600 text-white hover:bg-slate-700 justify-start"
            >
              <ExternalLink className="w-4 h-4 mr-3" />
              View on Etherscan
              <ExternalLink className="w-4 h-4 ml-auto" />
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default MetaMaskWalletDashboard;
