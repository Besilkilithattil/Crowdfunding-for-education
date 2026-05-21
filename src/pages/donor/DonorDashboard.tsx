import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { GraduationCap, Heart, TrendingUp, Wallet, CheckCircle, AlertCircle } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useWallet } from '@/context/WalletContext';
import { useToast } from '@/hooks/use-toast';

interface Campaign {
  id: string;
  title: string;
  student_name: string;
  college: string;
  course: string;
  goal_amount: number;
  raised_amount: number;
  status: string;
  campaign_image_url?: string;
  expire_at?: string;
}

const DonorDashboard = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { address, isConnected, connect, disconnect } = useWallet();
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchApprovedCampaigns();

    // Set up real-time subscription for campaign changes
    const channel = supabase
      .channel('campaigns-changes')
      .on(
        'postgres_changes',
        {
          event: '*', // Listen to all events (INSERT, UPDATE, DELETE)
          schema: 'public',
          table: 'campaigns',
          filter: 'status=in.(verified,funded)' // Only listen to verified/funded campaigns
        },
        (payload) => {
          console.log('Campaign change detected:', payload);
          
          if (payload.eventType === 'INSERT' || payload.eventType === 'UPDATE') {
            // Refresh campaigns when a new campaign is verified or updated
            fetchApprovedCampaigns();
            
            // Show toast notification for new verified campaigns
            if (payload.eventType === 'UPDATE' && payload.new.status === 'verified') {
              toast({
                title: 'New Campaign Available! 🎉',
                description: `${payload.new.title} is now accepting donations`,
              });
            }
          } else if (payload.eventType === 'DELETE') {
            // Remove deleted campaign from the list
            setCampaigns(prev => prev.filter(c => c.id !== payload.old.id));
          }
        }
      )
      .subscribe();

    // Cleanup subscription on unmount
    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const fetchApprovedCampaigns = async () => {
    try {
      const { data, error } = await supabase
        .from('campaigns')
        .select('*')
        .in('status', ['verified', 'funded'])
        .order('created_at', { ascending: false });

      if (error) throw error;
      
      console.log('Fetched verified campaigns:', data);
      setCampaigns(data || []);
    } catch (error) {
      console.error('Error fetching campaigns:', error);
      toast({
        title: 'Error loading campaigns',
        description: 'Please refresh the page to try again',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const getProgressPercentage = (raised: number, goal: number) => {
    return Math.min((raised / goal) * 100, 100);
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
  
  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading campaigns...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="text-center space-y-2">
        <h1 className="text-4xl font-bold flex items-center justify-center gap-3">
          <Heart className="w-10 h-10 text-primary" />
          Support Education Dreams
        </h1>
        <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
          Browse approved campaigns and help students achieve their educational goals through secure blockchain donations
        </p>
      </div>

      {/* MetaMask Wallet Status */}
      <Card className="border-2 border-primary/20">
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
                    <span className="text-sm font-medium text-green-600">Connected & Ready to Donate</span>
                  </div>
                  <p className="text-sm font-mono bg-muted px-2 py-1 rounded inline-block">
                    {address.slice(0, 8)}...{address.slice(-6)}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    You can donate directly to campaigns using crypto
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-orange-600" />
                    <span className="text-sm font-medium text-orange-600">Not Connected</span>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Connect your MetaMask wallet to donate with crypto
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

      {/* Approved Campaigns */}
      {campaigns.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16">
            <GraduationCap className="w-16 h-16 text-muted-foreground mb-4" />
            <h3 className="text-xl font-semibold mb-2">No Approved Campaigns Yet</h3>
            <p className="text-muted-foreground text-center max-w-md">
              There are currently no approved campaigns available. Check back soon to support students!
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {campaigns.map((campaign) => {
            const progressPercentage = getProgressPercentage(
              campaign.raised_amount,
              campaign.goal_amount
            );
            const remaining = campaign.goal_amount - campaign.raised_amount;
            const isExpired = campaign.expire_at && new Date(campaign.expire_at) < new Date();

            return (
              <Card
                key={campaign.id}
                className="hover:shadow-lg transition-shadow cursor-pointer overflow-hidden relative"
                onClick={() => navigate(`/campaigns/${campaign.id}`)}
              >
                {isExpired && (
                  <Badge variant="destructive" className="absolute top-2 right-2 z-10">
                    Ended
                  </Badge>
                )}
                {campaign.campaign_image_url && (
                  <div className="h-48 overflow-hidden">
                    <img
                      src={campaign.campaign_image_url}
                      alt={campaign.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
                <CardHeader>
                  <div className="flex items-start justify-between mb-2">
                    <Badge variant="secondary" className="mb-2">
                      <TrendingUp className="w-3 h-3 mr-1" />
                      {Math.round(progressPercentage)}% Funded
                    </Badge>
                  </div>
                  <CardTitle className="text-xl line-clamp-2">{campaign.title}</CardTitle>
                  <div className="space-y-1 text-sm text-muted-foreground">
                    <p className="flex items-center gap-1">
                      <GraduationCap className="w-4 h-4" />
                      {campaign.student_name}
                    </p>
                    <p>{campaign.college}</p>
                    <p className="font-medium text-foreground">{campaign.course}</p>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="font-semibold text-green-600">
                        {formatCurrency(campaign.raised_amount)}
                      </span>
                      <span className="text-muted-foreground">
                        of {formatCurrency(campaign.goal_amount)}
                      </span>
                    </div>
                    <Progress value={progressPercentage} className="h-2" />
                    <p className="text-sm text-muted-foreground">
                      {formatCurrency(remaining)} remaining
                    </p>
                  </div>
                  <Button className="w-full" size="lg" disabled={isExpired} variant={isExpired ? "outline" : "default"}>
                    {isExpired ? 'Campaign Ended' : 'View Campaign & Donate'}
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default DonorDashboard;
