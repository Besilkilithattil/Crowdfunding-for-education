import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { supabase } from '@/integrations/supabase/client';
import { CheckCircle, XCircle, Eye } from 'lucide-react';

interface Campaign {
  id: string;
  title: string;
  student_name: string;
  college: string;
  goal_amount: number;
  raised_amount: number;
  status: string;
  created_at: string;
}

const AdminDashboard = () => {
  const navigate = useNavigate();
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    verified: 0,
    rejected: 0,
    totalRaised: 0,
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    const { data, error } = await supabase
      .from('campaigns')
      .select('*')
      .order('created_at', { ascending: false });

    if (!error && data) {
      setCampaigns(data);
      setStats({
        total: data.length,
        pending: data.filter(c => c.status === 'pending').length,
        verified: data.filter(c => c.status === 'verified').length,
        rejected: data.filter(c => c.status === 'rejected').length,
        totalRaised: data.reduce((sum, c) => sum + (c.raised_amount || 0), 0),
      });
    }
  };

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case 'verified':
        return 'default';
      case 'pending':
        return 'secondary';
      case 'rejected':
        return 'destructive';
      default:
        return 'secondary';
    }
  };

  const pendingCampaigns = campaigns.filter(c => c.status === 'pending');

  return (
    <div className="container mx-auto py-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
        <div>
          <h1 className="text-3xl font-bold mb-1">Admin Dashboard</h1>
          <p className="text-muted-foreground">Manage campaigns and verify documents</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => navigate('/admin/document-verification')}>
            Document Verification
          </Button>
          <Button onClick={() => navigate('/admin/approval')}>
            Campaign Approval ({stats.pending})
          </Button>
        </div>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <Card className="hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Campaigns</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{stats.total}</div>
            <p className="text-xs text-muted-foreground mt-1">All time</p>
          </CardContent>
        </Card>
        
        <Card className="hover:shadow-md transition-shadow border-orange-200 bg-orange-50/50">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-orange-700">Pending Approval</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-orange-600">{stats.pending}</div>
            <p className="text-xs text-orange-600 mt-1">Requires action</p>
          </CardContent>
        </Card>
        
        <Card className="hover:shadow-md transition-shadow border-green-200 bg-green-50/50">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-green-700">Verified</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-green-600">{stats.verified}</div>
            <p className="text-xs text-green-600 mt-1">Live campaigns</p>
          </CardContent>
        </Card>
        
        <Card className="hover:shadow-md transition-shadow border-primary/20 bg-primary/5">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-primary">Total Raised</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-primary">₹{stats.totalRaised.toLocaleString()}</div>
            <p className="text-xs text-primary mt-1">In donations</p>
          </CardContent>
        </Card>
      </div>

      {pendingCampaigns.length > 0 && (
        <Card className="mb-6 border-2 border-orange-200 bg-gradient-to-br from-orange-50 to-yellow-50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-orange-800">
              <CheckCircle className="w-5 h-5" />
              Campaigns Awaiting Your Review
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {pendingCampaigns.slice(0, 5).map((campaign) => (
                <div key={campaign.id} className="flex items-center justify-between p-4 bg-white rounded-lg border border-orange-100 hover:border-orange-300 transition-colors">
                  <div className="flex-1">
                    <h3 className="font-semibold text-lg">{campaign.title}</h3>
                    <p className="text-sm text-muted-foreground">{campaign.student_name} • {campaign.college}</p>
                    <p className="text-sm font-medium text-primary mt-1">Goal: ₹{campaign.goal_amount.toLocaleString()}</p>
                  </div>
                  <Button 
                    size="sm"
                    onClick={() => navigate('/admin/approval')}
                    className="ml-4"
                  >
                    <Eye className="w-4 h-4 mr-1" />
                    Review Now
                  </Button>
                </div>
              ))}
              {pendingCampaigns.length > 5 && (
                <Button
                  variant="outline"
                  className="w-full mt-2"
                  onClick={() => navigate('/admin/approval')}
                >
                  View All {pendingCampaigns.length} Pending Campaigns
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <CardTitle>Recent Campaigns</CardTitle>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => navigate('/campaigns')}>
                View All
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {campaigns.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No campaigns created yet
            </div>
          ) : (
            <div className="space-y-4">
              {campaigns.slice(0, 10).map((campaign) => (
                <div key={campaign.id} className="flex items-center justify-between p-4 border rounded-lg hover:shadow-md transition-shadow">
                  <div className="flex-1">
                    <h3 className="font-semibold text-lg">{campaign.title}</h3>
                    <p className="text-sm text-muted-foreground">{campaign.student_name} • {campaign.college}</p>
                    <p className="text-sm text-muted-foreground">
                      ₹{campaign.raised_amount?.toLocaleString() || 0} / ₹{campaign.goal_amount.toLocaleString()}
                    </p>
                    <div className="mt-2">
                      <div className="w-full bg-secondary rounded-full h-2">
                        <div 
                          className="bg-primary h-2 rounded-full transition-all" 
                          style={{ width: `${Math.min(((campaign.raised_amount || 0) / campaign.goal_amount) * 100, 100)}%` }}
                        ></div>
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-col items-end space-y-2 ml-4">
                    <Badge variant={getStatusBadgeVariant(campaign.status)}>
                      {campaign.status}
                    </Badge>
                    {campaign.status === 'pending' && (
                      <Button 
                        size="sm"
                        onClick={() => navigate('/admin/approval')}
                      >
                        Review
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminDashboard;
