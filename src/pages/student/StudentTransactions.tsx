import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { ArrowDownRight, Calendar, CreditCard, Wallet } from 'lucide-react';

interface DonationTransaction {
  id: string;
  amount: number;
  amount_in_inr: number;
  currency: string;
  payment_method: string;
  donor_name: string;
  donor_email: string;
  transaction_hash: string | null;
  created_at: string;
  status: string;
  message: string | null;
  campaign_id: string;
  campaign_title?: string;
}

const StudentTransactions = () => {
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const [transactions, setTransactions] = useState<DonationTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterPaymentMethod, setFilterPaymentMethod] = useState<string>('all');

  useEffect(() => {
    const fetchTransactions = async () => {
      if (!currentUser?.id) return;

      try {
        // First get the student's campaigns
        const { data: campaigns, error: campaignsError } = await supabase
          .from('campaigns')
          .select('id, title')
          .eq('student_id', currentUser.id);

        if (campaignsError) throw campaignsError;

        if (!campaigns || campaigns.length === 0) {
          setTransactions([]);
          setLoading(false);
          return;
        }

        const campaignIds = campaigns.map(c => c.id);
        const campaignMap = Object.fromEntries(campaigns.map(c => [c.id, c.title]));

        // Then get all donations for those campaigns
        const { data: donations, error: donationsError } = await supabase
          .from('donations')
          .select('*')
          .in('campaign_id', campaignIds)
          .order('created_at', { ascending: false });

        if (donationsError) throw donationsError;

        const transactionsWithTitles = (donations || []).map(d => ({
          ...d,
          campaign_title: campaignMap[d.campaign_id]
        }));

        setTransactions(transactionsWithTitles);
      } catch (error) {
        console.error('Error fetching transactions:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchTransactions();
  }, [currentUser]);

  const totalReceived = transactions
    .filter(t => t.status === 'completed')
    .reduce((sum, t) => sum + t.amount_in_inr, 0);

  const uniqueDonors = new Set(transactions.map(t => t.donor_email)).size;

  const filteredTransactions = filterPaymentMethod === 'all'
    ? transactions
    : transactions.filter(t => t.payment_method === filterPaymentMethod);

  const getPaymentMethodIcon = (method: string) => {
    if (method === 'crypto' || method === 'blockchain') {
      return <Wallet className="w-4 h-4" />;
    }
    return <CreditCard className="w-4 h-4" />;
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'text-green-600 bg-green-100';
      case 'pending':
        return 'text-yellow-600 bg-yellow-100';
      case 'failed':
        return 'text-red-600 bg-red-100';
      default:
        return 'text-gray-600 bg-gray-100';
    }
  };

  if (loading) {
    return (
      <div className="container mx-auto py-6">
        <div className="flex items-center justify-center h-64">
          <p className="text-muted-foreground">Loading transactions...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold mb-2">Donations Received</h1>
        <p className="text-muted-foreground">
          Track all donations received for your campaigns
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Received</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              ₹{totalReceived.toLocaleString()}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Donations</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-eduPurple-600">
              {transactions.length}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">Unique Donors</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-eduBlue-600">
              {uniqueDonors}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <CardTitle>Transaction History</CardTitle>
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
          {filteredTransactions.length === 0 ? (
            <div className="text-center py-8">
              <ArrowDownRight className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground mb-4">
                {filterPaymentMethod === 'all'
                  ? "You haven't received any donations yet."
                  : "No donations found for the selected payment method."}
              </p>
              <Button onClick={() => navigate('/student/campaigns')}>
                Manage Campaigns
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredTransactions.map((transaction) => (
                <div key={transaction.id} className="border rounded-lg p-4">
                  <div className="flex justify-between items-start mb-3">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        {getPaymentMethodIcon(transaction.payment_method)}
                        <h3 className="font-medium">
                          {transaction.donor_name}
                        </h3>
                      </div>
                      <p 
                        className="text-sm text-muted-foreground cursor-pointer hover:text-eduPurple-600"
                        onClick={() => navigate(`/campaign/${transaction.campaign_id}`)}
                      >
                        Campaign: {transaction.campaign_title}
                      </p>
                    </div>
                    <div className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(transaction.status || 'pending')}`}>
                      {transaction.status || 'pending'}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-3">
                    <div>
                      <p className="text-xs text-muted-foreground">Amount</p>
                      <p className="font-semibold text-green-600">
                        ₹{transaction.amount_in_inr.toLocaleString()}
                      </p>
                      {transaction.currency !== 'INR' && (
                        <p className="text-xs text-muted-foreground">
                          ({transaction.amount} {transaction.currency})
                        </p>
                      )}
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Payment Method</p>
                      <p className="font-medium capitalize">
                        {transaction.payment_method}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Date</p>
                      <div className="flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        <p className="font-medium">
                          {new Date(transaction.created_at).toLocaleDateString('en-IN', {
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
                        {transaction.transaction_hash || transaction.id.slice(0, 12)}...
                      </p>
                    </div>
                  </div>

                  {transaction.message && (
                    <div className="bg-muted p-3 rounded">
                      <p className="text-xs text-muted-foreground mb-1">Donor Message:</p>
                      <p className="text-sm italic">"{transaction.message}"</p>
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

export default StudentTransactions;
