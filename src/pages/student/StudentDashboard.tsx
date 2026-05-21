import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/context/AuthContext';
import { useWallet } from '@/context/WalletContext';
import { Wallet, CheckCircle, AlertCircle } from 'lucide-react';
import { getStudentCampaigns, Campaign } from '@/services/campaignService';
import { useToast } from '@/hooks/use-toast';
import { ActivityTimeline } from '@/components/shared/ActivityTimeline';

const StudentDashboard = () => {
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { address, isConnected, connect, disconnect } = useWallet();
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);

  useEffect(() => {
    const fetchCampaigns = async () => {
      if (currentUser?.id) {
        const studentCampaigns = await getStudentCampaigns(currentUser.id);
        setCampaigns(studentCampaigns);
      }
    };
    
    fetchCampaigns();
  }, [currentUser]);

  const stats = {
    totalCampaigns: campaigns.length,
    verified: campaigns.filter(c => c.status === 'verified').length,
    totalRaised: campaigns.reduce((sum, c) => sum + c.raisedAmount, 0),
    totalDonors: campaigns.reduce((sum, c) => sum + c.donors.length, 0),
    pendingDocs: campaigns.reduce((sum, c) => 
      sum + c.documents.filter(d => d.status === 'pending').length, 0
    ),
    verifiedDocs: campaigns.reduce((sum, c) => 
      sum + c.documents.filter(d => d.status === 'verified').length, 0
    ),
  };

  const getStatusColor = (status: Campaign['status']) => {
    switch (status) {
      case 'pending':
        return 'text-yellow-600 bg-yellow-100';
      case 'verified':
        return 'text-green-600 bg-green-100';
      case 'rejected':
        return 'text-red-600 bg-red-100';
      case 'funded':
        return 'text-blue-600 bg-blue-100';
      case 'closed':
        return 'text-gray-600 bg-gray-100';
      default:
        return 'text-gray-600 bg-gray-100';
    }
  };

  const handleWalletConnect = async () => {
    try {
      await connect();
      toast({
        title: 'Wallet Connected',
        description: `Connected to ${address?.slice(0, 6)}...${address?.slice(-4)}`,
      });
    } catch (error) {
      toast({
        title: 'Connection Failed',
        description: 'Please install MetaMask to connect your wallet',
        variant: 'destructive',
      });
    }
  };

  const handleWalletDisconnect = () => {
    disconnect();
    toast({
      title: 'Wallet Disconnected',
      description: 'Your wallet has been disconnected',
    });
  };

  return (
    <div className="container mx-auto py-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold mb-2">
          Welcome back, {currentUser?.name}!
        </h1>
        <p className="text-gray-600 dark:text-gray-300">
          Track your campaigns and manage your education funding journey
        </p>
      </div>

      {/* MetaMask Wallet Status */}
      <Card className="mb-6 border-2 border-primary/20">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg flex items-center gap-2">
            <Wallet className="w-5 h-5" />
            MetaMask Wallet Status
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <div className="flex-1">
              {isConnected && address ? (
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-green-600" />
                    <span className="text-sm font-medium text-green-600">Connected</span>
                  </div>
                  <p className="text-sm font-mono bg-muted px-2 py-1 rounded">
                    {address.slice(0, 8)}...{address.slice(-6)}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    This wallet will receive donations from your campaigns
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-orange-600" />
                    <span className="text-sm font-medium text-orange-600">Not Connected</span>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Connect your MetaMask wallet to receive donations
                  </p>
                </div>
              )}
            </div>
            <div>
              {isConnected ? (
                <Button variant="outline" size="sm" onClick={handleWalletDisconnect}>
                  Disconnect
                </Button>
              ) : (
                <Button size="sm" onClick={handleWalletConnect}>
                  Connect Wallet
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-gray-600">Total Campaigns</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalCampaigns}</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-gray-600">Active Campaigns</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{stats.verified}</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-gray-600">Total Raised</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-eduPurple-600">
              ₹{stats.totalRaised.toLocaleString()}
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-gray-600">Total Supporters</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-eduBlue-600">{stats.totalDonors}</div>
          </CardContent>
        </Card>
      </div>

      {/* Action Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
        <Card className="card-hover cursor-pointer" onClick={() => navigate('/student/create-campaign')}>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <span className="text-2xl">➕</span>
              Create New Campaign
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Start a new fundraising campaign for your education needs
            </p>
          </CardContent>
        </Card>

        <Card className="card-hover cursor-pointer" onClick={() => navigate('/student/campaigns')}>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <span className="text-2xl">📋</span>
              Manage Campaigns
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              View and manage all your campaigns in one place
            </p>
          </CardContent>
        </Card>

        <Card className="card-hover cursor-pointer" onClick={() => navigate('/campaigns')}>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <span className="text-2xl">🔍</span>
              Browse Campaigns
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Explore other students' campaigns and get inspired
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Documents Status and Activity Timeline */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        <Card>
          <CardHeader>
            <CardTitle>Document Verification Status</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex justify-between items-center p-3 bg-green-50 dark:bg-green-900/20 rounded">
                <span className="font-medium text-green-700 dark:text-green-300">Verified Documents</span>
                <span className="text-2xl font-bold text-green-600">{stats.verifiedDocs}</span>
              </div>
              <div className="flex justify-between items-center p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded">
                <span className="font-medium text-yellow-700 dark:text-yellow-300">Pending Review</span>
                <span className="text-2xl font-bold text-yellow-600">{stats.pendingDocs}</span>
              </div>
            </div>
            {stats.pendingDocs > 0 && (
              <div className="mt-4 p-3 bg-blue-50 dark:bg-blue-900/20 rounded">
                <p className="text-sm text-blue-700 dark:text-blue-300">
                  You have documents pending verification. This may take 24-48 hours.
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Campaign Status Overview</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {[
                { status: 'verified', label: 'Active Campaigns', count: campaigns.filter(c => c.status === 'verified').length },
                { status: 'pending', label: 'Pending Approval', count: campaigns.filter(c => c.status === 'pending').length },
                { status: 'funded', label: 'Successfully Funded', count: campaigns.filter(c => c.status === 'funded').length },
                { status: 'closed', label: 'Closed Campaigns', count: campaigns.filter(c => c.status === 'closed').length },
              ].map((item) => (
                <div key={item.status} className="flex justify-between items-center">
                  <span className="text-sm">{item.label}</span>
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(item.status as Campaign['status'])}`}>
                    {item.count}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Activity Timeline */}
        {currentUser?.id && (
          <ActivityTimeline studentId={currentUser.id} />
        )}
      </div>

      {/* Recent Campaigns */}
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <CardTitle>Recent Campaigns</CardTitle>
            {campaigns.length > 3 && (
              <Button variant="outline" onClick={() => navigate('/student/campaigns')}>
                View All
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {campaigns.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-gray-500 mb-4">You haven't created any campaigns yet.</p>
              <Button 
                onClick={() => navigate('/student/create-campaign')}
                className="bg-eduPurple-600 hover:bg-eduPurple-700"
              >
                Create Your First Campaign
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              {campaigns.slice(0, 3).map((campaign) => (
                <div key={campaign.id} className="border rounded-lg p-4">
                  <div className="flex justify-between items-start mb-2">
                    <div className="flex-1">
                      <h3 className="font-medium">{campaign.title}</h3>
                      <p className="text-sm text-gray-600">{campaign.instituteName}</p>
                    </div>
                    <div className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(campaign.status)}`}>
                      {campaign.status}
                    </div>
                  </div>
                  
                  <div className="flex justify-between text-sm text-gray-600 mb-2">
                    <span>₹{campaign.raisedAmount.toLocaleString()} raised</span>
                    <span>{campaign.donors.length} supporters</span>
                  </div>
                  
                  <div className="w-full bg-gray-200 rounded-full h-2 mb-3">
                    <div 
                      className="bg-eduPurple-600 h-2 rounded-full" 
                      style={{ width: `${Math.min((campaign.raisedAmount / campaign.targetAmount) * 100, 100)}%` }}
                    ></div>
                  </div>
                  
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => navigate(`/campaign/${campaign.id}`)}
                  >
                    View Details
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default StudentDashboard;
