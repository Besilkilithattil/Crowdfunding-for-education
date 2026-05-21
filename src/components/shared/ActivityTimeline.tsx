import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { Heart, TrendingUp } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

interface Donation {
  id: string;
  donor_name: string;
  amount_in_inr: number;
  currency: string;
  created_at: string;
  campaign_id: string;
  payment_method: string;
}

interface ActivityTimelineProps {
  studentId: string;
}

export const ActivityTimeline: React.FC<ActivityTimelineProps> = ({ studentId }) => {
  const [donations, setDonations] = useState<Donation[]>([]);
  const [newDonationId, setNewDonationId] = useState<string | null>(null);

  useEffect(() => {
    fetchRecentDonations();

    // Subscribe to real-time donation updates
    const channel = supabase
      .channel('student-donations-timeline')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'donations',
        },
        async (payload) => {
          const newDonation = payload.new as Donation;
          
          // Check if this donation belongs to one of the student's campaigns
          const { data: campaign } = await supabase
            .from('campaigns')
            .select('student_id')
            .eq('id', newDonation.campaign_id)
            .single();

          if (campaign?.student_id === studentId) {
            setDonations((prev) => [newDonation, ...prev]);
            setNewDonationId(newDonation.id);
            
            // Remove highlight after animation
            setTimeout(() => setNewDonationId(null), 2000);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [studentId]);

  const fetchRecentDonations = async () => {
    const { data: campaigns } = await supabase
      .from('campaigns')
      .select('id')
      .eq('student_id', studentId);

    if (campaigns && campaigns.length > 0) {
      const campaignIds = campaigns.map(c => c.id);
      
      const { data: donationsData } = await supabase
        .from('donations')
        .select('*')
        .in('campaign_id', campaignIds)
        .eq('status', 'completed')
        .order('created_at', { ascending: false })
        .limit(20);

      if (donationsData) {
        setDonations(donationsData);
      }
    }
  };

  const formatAmount = (amount: number, currency: string) => {
    return `₹${amount.toLocaleString()}`;
  };

  const getPaymentMethodBadge = (method: string) => {
    const variants: Record<string, string> = {
      'crypto': 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300',
      'upi': 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300',
      'card': 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300',
    };
    
    return variants[method] || 'bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-300';
  };

  return (
    <Card className="h-full">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-lg">
          <TrendingUp className="w-5 h-5 text-primary" />
          Recent Donations
        </CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <ScrollArea className="h-[400px] px-6">
          {donations.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Heart className="w-12 h-12 text-muted-foreground mb-3 opacity-50" />
              <p className="text-sm text-muted-foreground">No donations yet</p>
              <p className="text-xs text-muted-foreground mt-1">
                Share your campaign to receive support
              </p>
            </div>
          ) : (
            <div className="space-y-3 pb-4">
              {donations.map((donation) => (
                <div
                  key={donation.id}
                  className={`
                    flex items-start gap-3 p-3 rounded-lg border transition-all duration-300
                    ${newDonationId === donation.id 
                      ? 'bg-primary/10 border-primary scale-105 animate-fade-in' 
                      : 'bg-card hover:bg-accent/50'
                    }
                  `}
                >
                  <div className="flex-shrink-0 mt-1">
                    <div className={`
                      w-10 h-10 rounded-full flex items-center justify-center
                      ${newDonationId === donation.id 
                        ? 'bg-primary text-primary-foreground animate-scale-in' 
                        : 'bg-primary/20'
                      }
                    `}>
                      <Heart className={`w-5 h-5 ${newDonationId === donation.id ? 'fill-current' : ''}`} />
                    </div>
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <p className="font-medium text-sm truncate">
                        {donation.donor_name}
                      </p>
                      <span className="text-sm font-bold text-primary whitespace-nowrap">
                        {formatAmount(donation.amount_in_inr, donation.currency)}
                      </span>
                    </div>
                    
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge 
                        variant="outline" 
                        className={`text-xs ${getPaymentMethodBadge(donation.payment_method)}`}
                      >
                        {donation.payment_method.toUpperCase()}
                      </Badge>
                      
                      <span className="text-xs text-muted-foreground">
                        {formatDistanceToNow(new Date(donation.created_at), { addSuffix: true })}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </ScrollArea>
      </CardContent>
    </Card>
  );
};
