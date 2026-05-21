import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardHeader, 
  CardTitle 
} from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuth } from '@/context/AuthContext';
import { getStudentCampaigns, Campaign, Document } from '@/services/campaignService';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Heart, TrendingUp } from 'lucide-react';

const StudentCampaigns = () => {
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [animatingCampaigns, setAnimatingCampaigns] = useState<Set<string>>(new Set());

  useEffect(() => {
    const fetchCampaigns = async () => {
      if (currentUser?.id) {
        const studentCampaigns = await getStudentCampaigns(currentUser.id);
        setCampaigns(studentCampaigns);
      }
    };
    
    fetchCampaigns();

    // Set up real-time subscription for donations to student's campaigns
    if (!currentUser?.id) return;

    const channel = supabase
      .channel('student-donations')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'donations',
        },
        async (payload) => {
          console.log('New donation received:', payload);
          
          const donation = payload.new;
          
          // Check if this donation is for one of the student's campaigns
          const campaignToUpdate = campaigns.find(c => c.id === donation.campaign_id);
          
          if (campaignToUpdate) {
            // Trigger animation
            setAnimatingCampaigns(prev => new Set(prev).add(donation.campaign_id));
            setTimeout(() => {
              setAnimatingCampaigns(prev => {
                const updated = new Set(prev);
                updated.delete(donation.campaign_id);
                return updated;
              });
            }, 1000);

            // Update the campaign's raised amount in real-time
            setCampaigns(prevCampaigns => 
              prevCampaigns.map(campaign => 
                campaign.id === donation.campaign_id
                  ? {
                      ...campaign,
                      raisedAmount: campaign.raisedAmount + Number(donation.amount_in_inr),
                      donors: [...campaign.donors, {
                        donorId: donation.donor_id || 'anonymous',
                        donorName: donation.donor_name,
                        donorEmail: donation.donor_email,
                        amount: Number(donation.amount),
                        currency: donation.currency,
                        message: donation.message,
                        timestamp: new Date(donation.created_at),
                        transactionId: donation.transaction_hash || donation.razorpay_payment_id || donation.id,
                      }]
                    }
                  : campaign
              )
            );

            // Show toast notification
            toast({
              title: '🎉 New Donation Received!',
              description: `${donation.donor_name} donated ₹${Number(donation.amount_in_inr).toLocaleString()} to "${campaignToUpdate.title}"`,
            });
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'campaigns',
        },
        (payload) => {
          console.log('Campaign updated:', payload);
          
          // Update campaign in the list if it belongs to this student
          const updatedCampaign = payload.new;
          setCampaigns(prevCampaigns =>
            prevCampaigns.map(campaign =>
              campaign.id === updatedCampaign.id
                ? {
                    ...campaign,
                    raisedAmount: Number(updatedCampaign.raised_amount),
                    status: updatedCampaign.status as Campaign['status'],
                  }
                : campaign
            )
          );

          // Show notification if campaign status changed
          if (payload.old.status !== payload.new.status) {
            const statusMessages = {
              verified: '✅ Your campaign has been approved and is now live!',
              rejected: '❌ Your campaign was rejected. Please review the feedback.',
              funded: '🎊 Congratulations! Your campaign is fully funded!',
            };
            
            const message = statusMessages[payload.new.status as keyof typeof statusMessages];
            if (message) {
              toast({
                title: 'Campaign Status Updated',
                description: message,
              });
            }
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [currentUser, toast]);

  const stats = {
    total: campaigns.length,
    verified: campaigns.filter(c => c.status === 'verified').length,
    pending: campaigns.filter(c => c.status === 'pending').length,
    totalRaised: campaigns.reduce((sum, c) => sum + c.raisedAmount, 0),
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

  const getDocumentStatusColor = (status: Document['status']) => {
    switch (status) {
      case 'verified':
        return 'text-green-600';
      case 'rejected':
        return 'text-red-600';
      default:
        return 'text-yellow-600';
    }
  };

  return (
    <div className="container mx-auto py-6">
      <div className="flex justify-between items-start mb-6">
        <div>
          <h1 className="text-2xl font-bold mb-2">My Campaigns</h1>
          <p className="text-gray-600 dark:text-gray-300">
            Manage your education funding campaigns and track their progress
          </p>
        </div>
        <Button 
          onClick={() => navigate('/student/create-campaign')}
          className="bg-eduPurple-600 hover:bg-eduPurple-700"
        >
          Create New Campaign
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-gray-600">Total Campaigns</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.total}</div>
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
            <CardTitle className="text-sm font-medium text-gray-600">Pending Review</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-600">{stats.pending}</div>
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
      </div>

      {/* Campaigns List */}
      {campaigns.length === 0 ? (
        <Card>
          <CardContent className="text-center py-8">
            <p className="text-gray-500 mb-4">You haven't created any campaigns yet.</p>
            <Button 
              onClick={() => navigate('/student/create-campaign')}
              className="bg-eduPurple-600 hover:bg-eduPurple-700"
            >
              Create Your First Campaign
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {campaigns.map((campaign) => {
            const isAnimating = animatingCampaigns.has(campaign.id);
            const progressPercentage = Math.min((campaign.raisedAmount / campaign.targetAmount) * 100, 100);
            
            return (
              <Card 
                key={campaign.id} 
                className={`overflow-hidden transition-all duration-300 ${
                  isAnimating ? 'ring-2 ring-green-500 shadow-lg scale-[1.02]' : ''
                }`}
              >
                <CardContent className="p-6">
                  <div className="flex justify-between items-start mb-4">
                    <div className="flex-1">
                      <h3 className="text-xl font-semibold mb-2">{campaign.title}</h3>
                      <p className="text-gray-600 dark:text-gray-300 mb-2">
                        {campaign.instituteName} • {campaign.courseDetails}
                      </p>
                      <div className={`inline-flex px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(campaign.status)}`}>
                        {campaign.status.charAt(0).toUpperCase() + campaign.status.slice(1)}
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-gray-500">Raised</p>
                      <p className={`text-2xl font-bold text-eduPurple-600 transition-all duration-500 ${
                        isAnimating ? 'scale-110 text-green-600' : ''
                      }`}>
                        ₹{campaign.raisedAmount.toLocaleString()}
                      </p>
                      <p className="text-sm text-gray-500">
                        of ₹{campaign.targetAmount.toLocaleString()}
                      </p>
                      {isAnimating && (
                        <div className="flex items-center justify-end gap-1 mt-1 text-green-600 animate-fade-in">
                          <Heart className="w-4 h-4 fill-current" />
                          <span className="text-xs font-medium">New donation!</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="mb-4">
                    <div className="flex justify-between text-sm text-gray-600 mb-2">
                      <span>Progress</span>
                      <span className={`font-semibold transition-all duration-500 ${
                        isAnimating ? 'text-green-600 scale-110' : ''
                      }`}>
                        {Math.round(progressPercentage)}%
                      </span>
                    </div>
                    <div className="relative w-full bg-gray-200 rounded-full h-3 overflow-hidden">
                      <div 
                        className={`h-3 rounded-full transition-all duration-700 ease-out ${
                          isAnimating 
                            ? 'bg-gradient-to-r from-green-500 to-green-600' 
                            : 'bg-gradient-to-r from-eduPurple-500 to-eduPurple-600'
                        }`}
                        style={{ width: `${progressPercentage}%` }}
                      >
                        {isAnimating && (
                          <div className="absolute inset-0 bg-white/30 animate-pulse"></div>
                        )}
                      </div>
                      {isAnimating && (
                        <div className="absolute right-0 top-0 h-3 w-3">
                          <TrendingUp className="w-3 h-3 text-green-600 animate-bounce" />
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                    <div>
                      <p className="text-xs text-gray-500">Donors</p>
                      <p className={`font-semibold transition-all duration-300 ${
                        isAnimating ? 'text-green-600' : ''
                      }`}>
                        {campaign.donors.length}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">Start Date</p>
                      <p className="font-semibold">{new Date(campaign.startDate).toLocaleDateString()}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">End Date</p>
                      <p className="font-semibold">{new Date(campaign.endDate).toLocaleDateString()}</p>
                    </div>
                  </div>

                {campaign.documents.length > 0 && (
                  <div className="mb-4">
                    <h4 className="font-medium mb-2">Documents</h4>
                    <div className="space-y-2">
                      {campaign.documents.map((doc) => (
                        <div key={doc.id} className="flex items-center justify-between p-2 bg-gray-50 dark:bg-gray-800 rounded">
                          <span className="text-sm">{doc.name}</span>
                          <span className={`text-xs font-medium ${getDocumentStatusColor(doc.status)}`}>
                            {doc.status === 'verified' && '✓ Verified'}
                            {doc.status === 'rejected' && '✗ Rejected'}
                            {doc.status === 'pending' && '⏳ Pending'}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex gap-2">
                  {/* Pending campaigns: No action buttons, only status badge shown above */}
                  {campaign.status !== 'pending' && (
                    <Button
                      variant="outline"
                      onClick={() => navigate(`/campaign/${campaign.id}`)}
                    >
                      View Details
                    </Button>
                  )}
                </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default StudentCampaigns;
