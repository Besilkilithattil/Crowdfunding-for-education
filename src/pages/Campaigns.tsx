
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Shield, Search, Plus } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { getCampaigns, Campaign } from '@/services/campaignService';
import CampaignCard from '@/components/campaigns/CampaignCard';

const Campaigns = () => {
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [filteredCampaigns, setFilteredCampaigns] = useState<Campaign[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [sortOption, setSortOption] = useState('recent');
  const [loading, setLoading] = useState(true);
  
  useEffect(() => {
    // Get campaigns based on user role - allow guests to see verified campaigns
    const fetchCampaigns = async () => {
      setLoading(true);
      const userCampaigns = await getCampaigns(currentUser?.role || 'guest');
      setCampaigns(userCampaigns);
      setFilteredCampaigns(userCampaigns);
      setLoading(false);
    };
    
    fetchCampaigns();
  }, [currentUser]);
  
  // Filter campaigns based on search term
  useEffect(() => {
    if (!searchTerm.trim()) {
      setFilteredCampaigns(campaigns);
      return;
    }
    
    const term = searchTerm.toLowerCase();
    const filtered = campaigns.filter(
      campaign => 
        campaign.title.toLowerCase().includes(term) ||
        campaign.description.toLowerCase().includes(term) ||
        campaign.studentName.toLowerCase().includes(term) ||
        campaign.instituteName.toLowerCase().includes(term)
    );
    
    setFilteredCampaigns(filtered);
  }, [searchTerm, campaigns]);
  
  // Sort campaigns
  useEffect(() => {
    const sorted = [...filteredCampaigns];
    
    switch (sortOption) {
      case 'recent':
        sorted.sort((a, b) => new Date(b.startDate).getTime() - new Date(a.startDate).getTime());
        break;
      case 'endingSoon':
        sorted.sort((a, b) => new Date(a.endDate).getTime() - new Date(b.endDate).getTime());
        break;
      case 'mostFunded':
        sorted.sort((a, b) => (b.raisedAmount / b.targetAmount) - (a.raisedAmount / a.targetAmount));
        break;
      case 'leastFunded':
        sorted.sort((a, b) => (a.raisedAmount / a.targetAmount) - (b.raisedAmount / b.targetAmount));
        break;
      default:
        break;
    }
    
    setFilteredCampaigns(sorted);
  }, [sortOption]);

  const verifiedCampaigns = filteredCampaigns.filter(c => c.status === 'verified');
  const pendingCampaigns = filteredCampaigns.filter(c => c.status === 'pending');
  const rejectedCampaigns = filteredCampaigns.filter(c => c.status === 'rejected');
  
  if (loading) {
    return (
      <div className="container mx-auto py-6">
        <div className="text-center">
          <p>Loading campaigns...</p>
        </div>
      </div>
    );
  }
  
  return (
    <div className="container mx-auto py-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
        <div>
          <h1 className="text-2xl font-bold">Education Funding Campaigns</h1>
          <p className="text-gray-600 dark:text-gray-300">
            {currentUser?.role === 'admin' 
              ? 'Manage and verify student campaigns' 
              : 'Support verified students in their educational journey'
            }
          </p>
        </div>
        
        {currentUser?.role === 'student' && (
          <Button 
            onClick={() => navigate('/student/create-campaign')}
            className="bg-eduPurple-600 hover:bg-eduPurple-700"
          >
            <Plus className="h-4 w-4 mr-2" />
            Create Campaign
          </Button>
        )}
      </div>

      {/* Admin notice */}
      {currentUser?.role === 'admin' && (
        <Alert className="mb-6">
          <Shield className="h-4 w-4" />
          <AlertDescription>
            As an admin, you can view all campaigns including pending and rejected ones. 
            Regular users only see verified campaigns.
          </AlertDescription>
        </Alert>
      )}

      {/* No verified campaigns message for regular users */}
      {currentUser?.role !== 'admin' && verifiedCampaigns.length === 0 && (
        <Alert className="mb-6">
          <AlertDescription>
            No verified campaigns are currently available. Campaigns must be approved by administrators before they appear here.
          </AlertDescription>
        </Alert>
      )}
      
      <div className="bg-white dark:bg-gray-800 shadow-sm rounded-lg p-4 mb-6">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
            <Input
              placeholder="Search campaigns..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
          
          <div className="w-full md:w-48">
            <Select value={sortOption} onValueChange={setSortOption}>
              <SelectTrigger>
                <SelectValue placeholder="Sort by" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="recent">Most Recent</SelectItem>
                <SelectItem value="endingSoon">Ending Soon</SelectItem>
                <SelectItem value="mostFunded">Most Funded</SelectItem>
                <SelectItem value="leastFunded">Least Funded</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>
      
      <Tabs defaultValue={currentUser?.role === 'admin' ? 'all' : 'verified'} className="mb-6">
        <TabsList>
          {currentUser?.role === 'admin' ? (
            <>
              <TabsTrigger value="all">All Campaigns ({filteredCampaigns.length})</TabsTrigger>
              <TabsTrigger value="verified">Verified ({verifiedCampaigns.length})</TabsTrigger>
              <TabsTrigger value="pending">Pending ({pendingCampaigns.length})</TabsTrigger>
              <TabsTrigger value="rejected">Rejected ({rejectedCampaigns.length})</TabsTrigger>
            </>
          ) : (
            <>
              <TabsTrigger value="verified">All Campaigns ({verifiedCampaigns.length})</TabsTrigger>
              <TabsTrigger value="tech">Technical Education</TabsTrigger>
              <TabsTrigger value="higher">Higher Studies</TabsTrigger>
              <TabsTrigger value="school">School Structure</TabsTrigger>
            </>
          )}
        </TabsList>
        
        {currentUser?.role === 'admin' ? (
          <>
            <TabsContent value="all" className="pt-6">
              {filteredCampaigns.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredCampaigns.map((campaign) => (
                    <CampaignCard key={campaign.id} campaign={campaign} />
                  ))}
                </div>
              ) : (
                <div className="text-center py-12">
                  <p className="text-gray-500">No campaigns found.</p>
                </div>
              )}
            </TabsContent>
            
            <TabsContent value="verified" className="pt-6">
              {verifiedCampaigns.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {verifiedCampaigns.map((campaign) => (
                    <CampaignCard key={campaign.id} campaign={campaign} />
                  ))}
                </div>
              ) : (
                <div className="text-center py-12">
                  <p className="text-gray-500">No verified campaigns found.</p>
                </div>
              )}
            </TabsContent>
            
            <TabsContent value="pending" className="pt-6">
              {pendingCampaigns.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {pendingCampaigns.map((campaign) => (
                    <CampaignCard key={campaign.id} campaign={campaign} />
                  ))}
                </div>
              ) : (
                <div className="text-center py-12">
                  <p className="text-gray-500">No pending campaigns found.</p>
                </div>
              )}
            </TabsContent>
            
            <TabsContent value="rejected" className="pt-6">
              {rejectedCampaigns.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {rejectedCampaigns.map((campaign) => (
                    <CampaignCard key={campaign.id} campaign={campaign} />
                  ))}
                </div>
              ) : (
                <div className="text-center py-12">
                  <p className="text-gray-500">No rejected campaigns found.</p>
                </div>
              )}
            </TabsContent>
          </>
        ) : (
          <>
            <TabsContent value="verified" className="pt-6">
              {verifiedCampaigns.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {verifiedCampaigns.map((campaign) => (
                    <CampaignCard key={campaign.id} campaign={campaign} />
                  ))}
                </div>
              ) : (
                <div className="text-center py-12">
                  <p className="text-gray-500">No campaigns found matching your search.</p>
                </div>
              )}
            </TabsContent>
            
            <TabsContent value="tech" className="pt-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {verifiedCampaigns
                  .filter(c => 
                    c.courseDetails.toLowerCase().includes('computer') ||
                    c.courseDetails.toLowerCase().includes('engineering') ||
                    c.courseDetails.toLowerCase().includes('tech')
                  )
                  .map((campaign) => (
                    <CampaignCard key={campaign.id} campaign={campaign} />
                  ))}
              </div>
            </TabsContent>
            
            <TabsContent value="higher" className="pt-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {verifiedCampaigns
                  .filter(c => 
                    c.courseDetails.toLowerCase().includes('master') ||
                    c.courseDetails.toLowerCase().includes('phd') ||
                    c.courseDetails.toLowerCase().includes('doctorate') ||
                    c.courseDetails.toLowerCase().includes('postgraduate') ||
                    c.courseDetails.toLowerCase().includes('mba')
                  )
                  .map((campaign) => (
                    <CampaignCard key={campaign.id} campaign={campaign} />
                  ))}
              </div>
            </TabsContent>
            
            <TabsContent value="school" className="pt-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {verifiedCampaigns
                  .filter(c => 
                    c.courseDetails.toLowerCase().includes('school') ||
                    c.courseDetails.toLowerCase().includes('grade') ||
                    c.courseDetails.toLowerCase().includes('class') ||
                    c.courseDetails.toLowerCase().includes('primary') ||
                    c.courseDetails.toLowerCase().includes('secondary')
                  )
                  .map((campaign) => (
                    <CampaignCard key={campaign.id} campaign={campaign} />
                  ))}
              </div>
            </TabsContent>
          </>
        )}
      </Tabs>
    </div>
  );
};

export default Campaigns;
