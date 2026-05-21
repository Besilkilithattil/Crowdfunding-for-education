
import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardFooter, 
  CardHeader, 
  CardTitle 
} from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/components/ui/use-toast';
import { getAllCampaigns, Campaign, Document, verifyDocument } from '@/services/campaignService';
import { CheckCircle, XCircle, Clock, Eye } from 'lucide-react';
import DocumentPreview from '@/components/shared/DocumentPreview';

const DocumentVerification = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { toast } = useToast();
  const { currentUser } = useAuth();
  
  const [loading, setLoading] = useState(false);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [pendingCampaigns, setPendingCampaigns] = useState<Campaign[]>([]);
  const [verifiedCampaigns, setVerifiedCampaigns] = useState<Campaign[]>([]);
  const [selectedCampaign, setSelectedCampaign] = useState<Campaign | null>(null);
  const [comments, setComments] = useState('');
  const [verificationAction, setVerificationAction] = useState<'verified' | 'rejected' | null>(null);
  
  useEffect(() => {
    const fetchCampaigns = async () => {
      // Get all campaigns (admin can see all including pending)
      const allCampaigns = await getAllCampaigns('admin');
      setCampaigns(allCampaigns);
      
      // Group campaigns by document status
      const pending = allCampaigns.filter(campaign => 
        campaign.documents.length > 0 && 
        campaign.documents.some(doc => doc.status === 'pending')
      );
      
      const verified = allCampaigns.filter(campaign => 
        campaign.documents.length > 0 && 
        campaign.documents.every(doc => doc.status !== 'pending')
      );
      
      setPendingCampaigns(pending);
      setVerifiedCampaigns(verified);
    };
    
    fetchCampaigns();
  }, [searchParams]);
  
  // Handle batch document verification
  const handleBatchVerification = async () => {
    if (!selectedCampaign || !verificationAction) return;
    
    setLoading(true);
    
    try {
      // Verify all documents in the campaign
      for (const document of selectedCampaign.documents) {
        await verifyDocument(
          selectedCampaign.id,
          document.id,
          verificationAction,
          'admin',
          currentUser?.id || 'admin-user',
          comments
        );
      }
      
      // Refresh the data
      const allCampaigns = await getAllCampaigns('admin');
      setCampaigns(allCampaigns);
      
      // Update pending and verified campaigns
      const pending = allCampaigns.filter(campaign => 
        campaign.documents.length > 0 && 
        campaign.documents.some(doc => doc.status === 'pending')
      );
      
      const verified = allCampaigns.filter(campaign => 
        campaign.documents.length > 0 && 
        campaign.documents.every(doc => doc.status !== 'pending')
      );
      
      setPendingCampaigns(pending);
      setVerifiedCampaigns(verified);
      
      toast({
        title: 'Campaign documents verified',
        description: `All documents ${verificationAction === 'verified' ? 'approved' : 'rejected'}. Campaign is now ${verificationAction}.`,
      });
      
      // Reset dialog state
      setSelectedCampaign(null);
      setComments('');
      setVerificationAction(null);
    } catch (error) {
      toast({
        title: 'Verification failed',
        description: 'There was an error processing the verification.',
        variant: 'destructive',
      });
      console.error('Verification error:', error);
    } finally {
      setLoading(false);
    }
  };
  
  // Download all documents for a campaign
  const handleDownloadAll = (campaign: Campaign) => {
    campaign.documents.forEach((doc, index) => {
      setTimeout(() => {
        const link = document.createElement('a');
        link.href = doc.fileUrl;
        link.download = doc.name;
        link.target = '_blank';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }, index * 500); // Delay each download by 500ms
    });
    
    toast({
      title: 'Downloading documents',
      description: `Downloading ${campaign.documents.length} documents...`,
    });
  };
  
  const getFileFormat = (url?: string) => {
    if (!url) return 'Unknown';
    const lower = url.split('?')[0].toLowerCase();
    if (lower.endsWith('.pdf') || lower.includes('application/pdf')) return 'PDF';
    if (/(\.png|\.jpg|\.jpeg|\.gif|\.webp|\.bmp|\.svg)$/.test(lower) || lower.includes('image/')) return 'Image';
    return 'File';
  };
  
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Document Verification</h1>
          <p className="text-gray-600 dark:text-gray-300">
            Review and verify student documents. Approved campaigns will appear for donation.
          </p>
        </div>
        
        <Button variant="ghost" onClick={() => navigate('/admin')}>
          Back to Dashboard
        </Button>
      </div>
      
      <Tabs defaultValue="pending">
        <TabsList>
          <TabsTrigger value="pending">
            Pending Verification ({pendingCampaigns.length} campaigns)
          </TabsTrigger>
          <TabsTrigger value="verified">
            Verified Campaigns
          </TabsTrigger>
        </TabsList>
        
        <TabsContent value="pending" className="space-y-4 mt-6">
          {pendingCampaigns.length > 0 ? (
            <div className="grid grid-cols-1 gap-6">
              {pendingCampaigns.map((campaign) => (
                <Card key={campaign.id} className="card-hover">
                  <CardHeader>
                    <div className="flex justify-between items-start">
                      <div>
                        <CardTitle className="text-xl">{campaign.title}</CardTitle>
                        <CardDescription>
                          {campaign.documents.length} document{campaign.documents.length !== 1 ? 's' : ''} pending verification
                        </CardDescription>
                      </div>
                      <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-yellow-100 text-yellow-800">
                        <Clock className="w-4 h-4 mr-1" />
                        Pending
                      </span>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {/* Campaign Details */}
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
                        <div>
                          <div className="text-sm font-medium text-gray-500">Student</div>
                          <div className="text-sm font-semibold">{campaign.studentName}</div>
                        </div>
                        <div>
                          <div className="text-sm font-medium text-gray-500">Institution</div>
                          <div className="text-sm font-semibold">{campaign.instituteName}</div>
                        </div>
                        <div>
                          <div className="text-sm font-medium text-gray-500">Target Amount</div>
                          <div className="text-sm font-semibold text-green-600">₹{campaign.targetAmount?.toLocaleString()}</div>
                        </div>
                        <div>
                          <div className="text-sm font-medium text-gray-500">Status</div>
                          <div className={`text-sm font-semibold ${
                            campaign.status === 'verified' ? 'text-green-600' :
                            campaign.status === 'rejected' ? 'text-red-600' :
                            'text-gray-600'
                          }`}>
                            {campaign.status}
                          </div>
                        </div>
                      </div>

                      {/* Documents Grid */}
                      <div>
                        <h4 className="text-sm font-semibold mb-3">Submitted Documents:</h4>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                          {campaign.documents.map((document) => (
                            <div key={document.id} className="border rounded-lg overflow-hidden">
                              <div className="h-32 relative">
                                <DocumentPreview 
                                  url={document.fileUrl} 
                                  name={document.name} 
                                  className="w-full h-32" 
                                  showControls={false}
                                />
                                <div className="absolute bottom-2 left-2">
                                  <div className="bg-background/90 text-foreground text-xs px-2 py-1 rounded border">
                                    {document.type.replace('_', ' ').toUpperCase()}
                                  </div>
                                </div>
                              </div>
                              <div className="p-2">
                                <p className="text-xs font-medium truncate" title={document.name}>{document.name}</p>
                                <p className="text-xs text-gray-500">
                                  {new Date(document.uploadDate).toLocaleDateString()}
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                  <CardFooter className="flex gap-2">
                    <Button 
                      variant="outline"
                      size="sm"
                      onClick={() => handleDownloadAll(campaign)}
                    >
                      <Eye className="w-4 h-4 mr-1" />
                      Download All ({campaign.documents.length})
                    </Button>
                    <div className="flex-1" />
                    <Button 
                      variant="destructive"
                      size="sm"
                      onClick={() => {
                        setSelectedCampaign(campaign);
                        setVerificationAction('rejected');
                      }}
                    >
                      <XCircle className="w-4 h-4 mr-1" />
                      Reject Campaign
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => {
                        setSelectedCampaign(campaign);
                        setVerificationAction('verified');
                      }}
                    >
                      <CheckCircle className="w-4 h-4 mr-1" />
                      Approve Campaign
                    </Button>
                  </CardFooter>
                </Card>
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <Clock className="w-12 h-12 mx-auto text-gray-400 mb-4" />
              <p className="text-gray-500">No campaigns pending verification.</p>
            </div>
          )}
        </TabsContent>
        
        <TabsContent value="verified" className="space-y-4 mt-6">
          <div className="grid grid-cols-1 gap-6">
            {verifiedCampaigns.map((campaign) => (
              <Card key={campaign.id} className="card-hover">
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle className="text-xl">{campaign.title}</CardTitle>
                      <CardDescription>
                        {campaign.documents.length} document{campaign.documents.length !== 1 ? 's' : ''}
                      </CardDescription>
                    </div>
                    <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${
                      campaign.documents.every(d => d.status === 'verified')
                        ? 'bg-green-100 text-green-800'
                        : 'bg-red-100 text-red-800'
                    }`}>
                      {campaign.documents.every(d => d.status === 'verified') ? 'Verified' : 'Rejected'}
                    </span>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {/* Campaign Details */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
                      <div>
                        <div className="text-sm font-medium text-gray-500">Student</div>
                        <div className="text-sm font-semibold">{campaign.studentName}</div>
                      </div>
                      <div>
                        <div className="text-sm font-medium text-gray-500">Institution</div>
                        <div className="text-sm font-semibold">{campaign.instituteName}</div>
                      </div>
                      <div>
                        <div className="text-sm font-medium text-gray-500">Target Amount</div>
                        <div className="text-sm font-semibold text-green-600">₹{campaign.targetAmount?.toLocaleString()}</div>
                      </div>
                      <div>
                        <div className="text-sm font-medium text-gray-500">Campaign Status</div>
                        <div className={`text-sm font-semibold ${
                          campaign.status === 'verified' ? 'text-green-600' :
                          campaign.status === 'rejected' ? 'text-red-600' :
                          'text-gray-600'
                        }`}>
                          {campaign.status}
                        </div>
                      </div>
                    </div>

                    {/* Documents Grid */}
                    <div>
                      <h4 className="text-sm font-semibold mb-3">Documents:</h4>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        {campaign.documents.map((document) => (
                          <div key={document.id} className="border rounded-lg overflow-hidden">
                            <div className="h-32 relative">
                              <DocumentPreview 
                                url={document.fileUrl} 
                                name={document.name} 
                                className="w-full h-32" 
                                showControls={true}
                              />
                              <div className="absolute top-2 left-2">
                                <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                                  document.status === 'verified' 
                                    ? 'bg-green-100 text-green-800'
                                    : 'bg-red-100 text-red-800'
                                }`}>
                                  {document.status === 'verified' ? 'Verified' : 'Rejected'}
                                </span>
                              </div>
                            </div>
                            <div className="p-2">
                              <p className="text-xs font-medium truncate" title={document.name}>{document.name}</p>
                              <p className="text-xs text-gray-500">
                                {document.type.replace('_', ' ').toUpperCase()}
                              </p>
                              {document.verificationDetails?.comments && (
                                <p className="text-xs text-gray-600 mt-1 truncate" title={document.verificationDetails.comments}>
                                  {document.verificationDetails.comments}
                                </p>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
            
            {verifiedCampaigns.length === 0 && (
              <div className="text-center py-12">
                <p className="text-gray-500">No verified campaigns yet.</p>
              </div>
            )}
          </div>
        </TabsContent>
      </Tabs>
      
      {/* Campaign Document Verification Dialog */}
      <Dialog 
        open={!!selectedCampaign} 
        onOpenChange={() => {
          setSelectedCampaign(null);
          setComments('');
          setVerificationAction(null);
        }}
      >
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {verificationAction === 'verified' ? 'Approve Campaign Documents' : 
               verificationAction === 'rejected' ? 'Reject Campaign Documents' : 
               'Campaign Review'}
            </DialogTitle>
            <DialogDescription>
              {verificationAction === 'verified' ? 'Confirm that you have reviewed and verified all documents as authentic. The campaign will be visible to donors.' :
               verificationAction === 'rejected' ? 'Please provide a reason for rejecting these documents. The campaign will remain hidden from donors.' :
               'Review all campaign documents before making a decision.'
              }
            </DialogDescription>
          </DialogHeader>
          
          {selectedCampaign && (
            <div className="space-y-6">
              {/* Campaign Overview */}
              <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-lg">
                <h3 className="font-semibold text-lg mb-3">Campaign Overview</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <div className="space-y-2">
                      <div><span className="font-medium">Title:</span> {selectedCampaign.title}</div>
                      <div><span className="font-medium">Student:</span> {selectedCampaign.studentName}</div>
                      <div><span className="font-medium">Institution:</span> {selectedCampaign.instituteName}</div>
                      <div><span className="font-medium">Course:</span> {selectedCampaign.courseDetails}</div>
                    </div>
                  </div>
                  <div>
                    <div className="space-y-2">
                      <div><span className="font-medium">Target Amount:</span> ₹{selectedCampaign.targetAmount?.toLocaleString()}</div>
                      <div><span className="font-medium">Current Status:</span> 
                        <span className={`ml-2 px-2 py-1 rounded text-xs ${
                          selectedCampaign.status === 'verified' ? 'bg-green-100 text-green-800' :
                          selectedCampaign.status === 'rejected' ? 'bg-red-100 text-red-800' :
                          'bg-gray-100 text-gray-800'
                        }`}>
                          {selectedCampaign.status}
                        </span>
                      </div>
                      <div><span className="font-medium">End Date:</span> {new Date(selectedCampaign.endDate).toLocaleDateString()}</div>
                    </div>
                  </div>
                </div>
                <div className="mt-3">
                  <div className="font-medium mb-1">Description:</div>
                  <p className="text-sm text-gray-600 dark:text-gray-300">{selectedCampaign.description}</p>
                </div>
              </div>

              {/* All Documents Preview */}
              <div>
                <h3 className="font-semibold text-lg mb-3">
                  Documents to Review ({selectedCampaign.documents.length})
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {selectedCampaign.documents.map((document) => (
                    <div key={document.id} className="border rounded-lg overflow-hidden">
                      <div className="h-48 relative">
                        <DocumentPreview 
                          url={document.fileUrl} 
                          name={document.name} 
                          className="w-full h-48" 
                          showControls={true}
                        />
                      </div>
                      <div className="p-3 bg-gray-50 dark:bg-gray-800">
                        <h4 className="font-medium text-sm mb-1">{document.name}</h4>
                        <p className="text-xs text-gray-500">
                          Type: {document.type.replace('_', ' ').toUpperCase()} • 
                          Uploaded: {new Date(document.uploadDate).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Comments Section */}
              <div>
                <label className="block text-sm font-medium mb-2">
                  {verificationAction === 'rejected' ? 'Rejection Reason (Required)' : 'Comments (Optional)'}
                </label>
                <Textarea
                  placeholder={verificationAction === 'rejected' 
                    ? 'Please explain why these documents are being rejected...'
                    : 'Add any notes about the verification...'}
                  value={comments}
                  onChange={(e) => setComments(e.target.value)}
                  rows={4}
                  className="w-full"
                />
              </div>

              {/* Action Impact Notice */}
              <div className={`p-4 rounded-lg ${
                verificationAction === 'verified' 
                  ? 'bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800'
                  : 'bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800'
              }`}>
                <h4 className="font-semibold text-sm mb-2">
                  {verificationAction === 'verified' ? '✓ Approval Impact' : '✗ Rejection Impact'}
                </h4>
                <ul className="text-sm space-y-1 list-disc list-inside">
                  {verificationAction === 'verified' ? (
                    <>
                      <li>All {selectedCampaign.documents.length} documents will be marked as verified</li>
                      <li>Campaign status will change to "verified"</li>
                      <li>Campaign will be visible to all donors for donations</li>
                      <li>Student will be notified of approval</li>
                    </>
                  ) : (
                    <>
                      <li>All {selectedCampaign.documents.length} documents will be marked as rejected</li>
                      <li>Campaign status will change to "rejected"</li>
                      <li>Campaign will remain hidden from donors</li>
                      <li>Student will be notified with your rejection reason</li>
                    </>
                  )}
                </ul>
              </div>
            </div>
          )}
          
          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={() => {
                setSelectedCampaign(null);
                setComments('');
                setVerificationAction(null);
              }}
            >
              Cancel
            </Button>
            <Button 
              onClick={handleBatchVerification}
              disabled={loading || (verificationAction === 'rejected' && !comments.trim())}
              variant={verificationAction === 'verified' ? 'default' : 'destructive'}
            >
              {loading ? 'Processing...' : 
               verificationAction === 'verified' ? 'Approve All Documents' : 'Reject All Documents'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default DocumentVerification;
