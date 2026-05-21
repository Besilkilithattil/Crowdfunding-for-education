import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { ArrowUpRight, Calendar, CreditCard, Wallet } from 'lucide-react';

interface DonationRecord {
  id: string;
  amount: number;
  amount_in_inr: number;
  currency: string;
  payment_method: string;
  transaction_hash: string | null;
  created_at: string;
  status: string;
  message: string | null;
  campaign_id: string;
  campaign_title?: string;
  campaign_status?: string;
  student_name?: string;
  college?: string;
}

const DonorDonations = () => {
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const [donations, setDonations] = useState<DonationRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterPaymentMethod, setFilterPaymentMethod] = useState<string>('all');

  useEffect(() => {
    const fetchDonations = async () => {
      if (!currentUser?.id) return;

      try {
        // Get donations by this user
        const { data: donationsData, error: donationsError } = await supabase
          .from('donations')
          .select('*')
          .eq('donor_id', currentUser.id)
          .order('created_at', { ascending: false });

        if (donationsError) throw donationsError;

        if (!donationsData || donationsData.length === 0) {
          setDonations([]);
          setLoading(false);
          return;
        }

        // Get campaign details for these donations
        const campaignIds = [...new Set(donationsData.map(d => d.campaign_id))];
        const { data: campaigns, error: campaignsError } = await supabase
          .from('campaigns')
          .select('id, title, status, student_name, college')
          .in('id', campaignIds);

        if (campaignsError) throw campaignsError;

        const campaignMap = Object.fromEntries(
          (campaigns || []).map(c => [c.id, c])
        );

        const donationsWithCampaigns = donationsData.map(d => ({
          ...d,
          campaign_title: campaignMap[d.campaign_id]?.title,
          campaign_status: campaignMap[d.campaign_id]?.status,
          student_name: campaignMap[d.campaign_id]?.student_name,
          college: campaignMap[d.campaign_id]?.college
        }));

        setDonations(donationsWithCampaigns);
      } catch (error) {
        console.error('Error fetching donations:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchDonations();
  }, [currentUser]);

  const totalDonated = donations
    .filter(d => d.status === 'completed')
    .reduce((sum, d) => sum + d.amount_in_inr, 0);
  
  const campaignsSupported = new Set(donations.map(d => d.campaign_id)).size;

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending':
        return 'text-yellow-600 bg-yellow-100';
      case 'verified':
        return 'text-green-600 bg-green-100';
      case 'funded':
        return 'text-blue-600 bg-blue-100';
      case 'closed':
        return 'text-gray-600 bg-gray-100';
      default:
        return 'text-gray-600 bg-gray-100';
    }
  };

  const getPaymentMethodIcon = (method: string) => {
    if (method === 'crypto' || method === 'blockchain') {
      return <Wallet className="w-4 h-4" />;
    }
    return <CreditCard className="w-4 h-4" />;
  };

  const filteredDonations = filterPaymentMethod === 'all' 
    ? donations 
    : donations.filter(d => d.payment_method === filterPaymentMethod);

  if (loading) {
    return (
      <div className="container mx-auto py-6">
        <div className="flex items-center justify-center h-64">
          <p className="text-muted-foreground">Loading donations...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold mb-2">My Donations</h1>
        <p className="text-muted-foreground">
          Track your contributions and their impact on student education
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Donated</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-eduPurple-600">
              ₹{totalDonated.toLocaleString()}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">Campaigns Supported</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-eduBlue-600">
              {campaignsSupported}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Donations</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {donations.length}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <CardTitle>Donation History</CardTitle>
            <Select value={filterPaymentMethod} onValueChange={setFilterPaymentMethod}>
              <SelectTrigger className="w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Methods</SelectItem>
                <SelectItem value="razorpay">Razorpay</SelectItem>
                <SelectItem value="crypto">Crypto</SelectItem>
                <SelectItem value="upi">UPI</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          {filteredDonations.length === 0 ? (
            <div className="text-center py-8">
              <ArrowUpRight className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground mb-4">
                {filterPaymentMethod === 'all' 
                  ? "You haven't made any donations yet." 
                  : "No donations found for the selected payment method."}
              </p>
              <Button onClick={() => navigate('/campaigns')}>
                Browse Campaigns
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredDonations.map((donation) => (
                <div key={donation.id} className="border rounded-lg p-4">
                  <div className="flex justify-between items-start mb-3">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        {getPaymentMethodIcon(donation.payment_method)}
                        <h3 
                          className="font-medium text-lg cursor-pointer hover:text-eduPurple-600 transition-colors"
                          onClick={() => navigate(`/campaign/${donation.campaign_id}`)}
                        >
                          {donation.campaign_title || 'Campaign'}
                        </h3>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        by {donation.student_name} • {donation.college}
                      </p>
                    </div>
                    <div className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(donation.campaign_status || 'pending')}`}>
                      {donation.campaign_status || 'pending'}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-3">
                    <div>
                      <p className="text-xs text-muted-foreground">Amount Donated</p>
                      <p className="font-semibold text-eduPurple-600">
                        ₹{donation.amount_in_inr.toLocaleString()}
                      </p>
                      {donation.currency !== 'INR' && (
                        <p className="text-xs text-muted-foreground">
                          ({donation.amount} {donation.currency})
                        </p>
                      )}
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Payment Method</p>
                      <p className="font-medium capitalize">
                        {donation.payment_method}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Date</p>
                      <div className="flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        <p className="font-medium">
                          {new Date(donation.created_at).toLocaleDateString('en-IN', {
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric'
                          })}
                        </p>
                      </div>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Transaction ID</p>
                      <p className="font-mono text-xs truncate">
                        {donation.transaction_hash || donation.id.slice(0, 12)}...
                      </p>
                    </div>
                  </div>

                  {donation.message && (
                    <div className="bg-muted p-3 rounded">
                      <p className="text-xs text-muted-foreground mb-1">Your Message:</p>
                      <p className="text-sm italic">"{donation.message}"</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default DonorDonations;
