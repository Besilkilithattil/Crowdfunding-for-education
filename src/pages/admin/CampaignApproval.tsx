import React, { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { CheckCircle, XCircle, Clock, Download, Eye } from 'lucide-react';

interface Campaign {
  id: string;
  title: string;
  description: string;
  student_name: string;
  college: string;
  goal_amount: number;
  expire_at: string;
  status: string;
  campaign_image_url: string | null;
  documents: any;
  upi_id: string | null;
  created_at: string;
}

const CampaignApproval = () => {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [selectedCampaign, setSelectedCampaign] = useState<Campaign | null>(null);
  const [action, setAction] = useState<'approve' | 'reject' | null>(null);
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    fetchPendingCampaigns();
  }, []);

  const fetchPendingCampaigns = async () => {
    const { data, error } = await supabase
      .from('campaigns')
      .select('*')
      .eq('status', 'pending')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching campaigns:', error);
      toast({
        title: 'Error',
        description: 'Failed to load campaigns',
        variant: 'destructive',
      });
    } else {
      setCampaigns(data || []);
    }
  };

  const handleAction = async () => {
    if (!selectedCampaign || !action) return;

    setLoading(true);
    try {
      // Use RPC to update status securely (checks admin role server-side)
      const { error } = await supabase.rpc('update_campaign_status', {
        campaign_id: selectedCampaign.id,
        new_status: action === 'approve' ? 'verified' : 'rejected',
        admin_notes: notes || null,
      });

      if (error) throw error;

      toast({
        title: 'Success',
        description: `Campaign ${action === 'approve' ? 'approved and now visible to donors' : 'rejected'} successfully`,
      });

      // Refresh campaigns
      await fetchPendingCampaigns();
      setSelectedCampaign(null);
      setAction(null);
      setNotes('');
    } catch (error) {
      console.error('Error updating campaign:', error);
      toast({
        title: 'Error',
        description: 'Failed to update campaign. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container mx-auto py-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Pending Campaigns</h1>
        <p className="text-muted-foreground">Review and approve student campaigns</p>
      </div>

      {campaigns.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <Clock className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
            <p className="text-muted-foreground">No pending campaigns</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {campaigns.map((campaign) => (
            <Card key={campaign.id}>
              <CardHeader>
                {campaign.campaign_image_url && (
                  <img
                    src={campaign.campaign_image_url}
                    alt={campaign.title}
                    className="w-full h-40 object-cover rounded-lg mb-4"
                  />
                )}
                <CardTitle className="line-clamp-2">{campaign.title}</CardTitle>
                <CardDescription>
                  <div className="space-y-1 mt-2">
                    <p><strong>Student:</strong> {campaign.student_name}</p>
                    <p><strong>College:</strong> {campaign.college}</p>
                    <p><strong>Goal:</strong> ₹{campaign.goal_amount.toLocaleString()}</p>
                    <p><strong>End Date:</strong> {new Date(campaign.expire_at).toLocaleDateString()}</p>
                  </div>
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm line-clamp-3">{campaign.description}</p>
                <div className="mt-4 space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span>UPI ID:</span>
                    <span className="font-mono text-xs">{campaign.upi_id || 'Not provided'}</span>
                  </div>
                </div>
              </CardContent>
              <CardFooter className="flex gap-2">
                <Button
                  variant="destructive"
                  size="sm"
                  className="flex-1"
                  onClick={() => {
                    setSelectedCampaign(campaign);
                    setAction('reject');
                  }}
                >
                  <XCircle className="w-4 h-4 mr-1" />
                  Reject
                </Button>
                <Button
                  size="sm"
                  className="flex-1"
                  onClick={() => {
                    setSelectedCampaign(campaign);
                    setAction('approve');
                  }}
                >
                  <CheckCircle className="w-4 h-4 mr-1" />
                  Approve
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}

      <Dialog
        open={!!selectedCampaign}
        onOpenChange={() => {
          setSelectedCampaign(null);
          setAction(null);
          setNotes('');
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {action === 'approve' ? 'Approve Campaign' : 'Reject Campaign'}
            </DialogTitle>
            <DialogDescription>
              {action === 'approve'
                ? 'This campaign will be visible to donors and can receive donations.'
                : 'Please provide a reason for rejection. The student will be notified.'}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            {selectedCampaign && (
              <div className="space-y-2">
                <p><strong>Title:</strong> {selectedCampaign.title}</p>
                <p><strong>Student:</strong> {selectedCampaign.student_name}</p>
                <p><strong>College:</strong> {selectedCampaign.college}</p>
              </div>
            )}
            <Textarea
              placeholder={action === 'approve' ? 'Add notes (optional)' : 'Reason for rejection (required)'}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={4}
            />
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setSelectedCampaign(null);
                setAction(null);
                setNotes('');
              }}
            >
              Cancel
            </Button>
            <Button
              onClick={handleAction}
              disabled={loading || (action === 'reject' && !notes.trim())}
            >
              {loading ? 'Processing...' : action === 'approve' ? 'Approve' : 'Reject'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default CampaignApproval;
