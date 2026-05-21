import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Clock, CheckCircle, XCircle, Wallet } from 'lucide-react';
import { getCampaignById, Campaign } from '@/services/campaignService';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/hooks/use-toast';
import ComprehensiveDonationInterface from '@/components/shared/ComprehensiveDonationInterface';
import DonorDonationInterface from '@/components/donor/DonorDonationInterface';

const CampaignDetail = () => {
  const { id: campaignId } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const { toast } = useToast();
  const [campaign, setCampaign] = useState<Campaign | undefined>(undefined);
  const [loading, setLoading] = useState(true);
  
  useEffect(() => {
    console.log('Campaign ID from params:', campaignId);
    if (campaignId) {
      const fetchCampaign = async () => {
        try {
          // Allow both logged-in and guest users to view verified campaigns
          const fetchedCampaign = await getCampaignById(campaignId, currentUser?.role || 'guest');
          console.log('Fetched campaign:', fetchedCampaign);
          setCampaign(fetchedCampaign);
        } catch (error) {
          console.error('Error fetching campaign:', error);
        } finally {
          setLoading(false);
        }
      };
      
      fetchCampaign();
    } else {
      setLoading(false);
    }
  }, [campaignId, currentUser]);

return (
  <div className="container mx-auto py-6">
    {loading ? (
      <div className="text-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
        <p className="text-gray-600">Loading campaign details...</p>
      </div>
    ) : !campaign ? (
      <div className="text-center py-12">
        <h2 className="text-xl font-semibold mb-4">Campaign Not Found</h2>
        <p className="text-gray-500 mb-6">This campaign may not exist or is not available for viewing.</p>
        <Button 
          onClick={() => navigate('/campaigns')} 
          className="bg-blue-600 hover:bg-blue-700"
        >
          Browse Available Campaigns
        </Button>
      </div>
    ) : (
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Campaign Header */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm overflow-hidden">
            <div className="h-64 bg-gray-200">
              <img 
                src={campaign.imageUrl || '/placeholder.svg'} 
                alt={campaign.title}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h1 className="text-2xl font-bold">{campaign.title}</h1>
                <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${
                  campaign.status === 'verified' 
                    ? 'bg-green-100 text-green-800'
                    : campaign.status === 'pending'
                    ? 'bg-yellow-100 text-yellow-800'
                    : 'bg-red-100 text-red-800'
                }`}>
                  {campaign.status.charAt(0).toUpperCase() + campaign.status.slice(1)}
                </span>
              </div>
              
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-300">Student</p>
                  <p className="font-medium">{campaign.studentName}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-300">Institution</p>
                  <p className="font-medium">{campaign.instituteName}</p>
                </div>
              </div>
              
              <p className="text-gray-700 dark:text-gray-300 mb-4">{campaign.description}</p>
              
              <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
                <p className="text-sm text-gray-600 dark:text-gray-300 mb-1">Course Details</p>
                <p className="font-medium">{campaign.courseDetails}</p>
              </div>
            </div>
          </div>

          {/* Campaign Description */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-6">
            <h2 className="text-xl font-semibold mb-4">About This Campaign</h2>
            <p className="text-gray-700 dark:text-gray-300">{campaign.description}</p>
          </div>

          {/* Blockchain Info */}
          <div className="bg-slate-900 rounded-lg shadow-sm p-6">
            <div className="flex items-center mb-4">
              <span className="text-blue-400 mr-2">🌐</span>
              <h2 className="text-xl font-semibold text-white">Powered by Blockchain</h2>
            </div>
            <div className="space-y-3">
              <div className="bg-slate-800 rounded-lg p-3 flex items-center justify-between">
                <span className="text-slate-300 text-sm">Network</span>
                <span className="text-white text-sm font-medium">Ethereum (Sepolia Testnet)</span>
              </div>
              <div className="bg-slate-800 rounded-lg p-3 flex items-center justify-between">
                <span className="text-slate-300 text-sm">Smart Contract</span>
                <span className={`text-sm font-medium ${campaign.blockchainCampaignId !== undefined ? 'text-green-400' : 'text-yellow-400'}`}>
                  {campaign.blockchainCampaignId !== undefined ? 'Deployed & Active' : 'Demo Mode'}
                </span>
              </div>
              {campaign.blockchainCampaignId !== undefined && (
                <div className="bg-slate-800 rounded-lg p-3 flex items-center justify-between">
                  <span className="text-slate-300 text-sm">Campaign ID</span>
                  <span className="text-white text-sm font-mono">#{campaign.blockchainCampaignId}</span>
                </div>
              )}
              <div className="bg-slate-800 rounded-lg p-3 flex items-center justify-between">
                <span className="text-slate-300 text-sm">Currency</span>
                <span className="text-white text-sm font-medium">ETH (Ethereum)</span>
              </div>
            </div>
            <div className="mt-4 pt-4 border-t border-slate-700">
              <p className="text-xs text-slate-400">
                All donations are processed on the Ethereum blockchain, ensuring complete transparency and security.
                {campaign.blockchainCampaignId !== undefined 
                  ? ' Your donation is secured by a smart contract with escrow protection.'
                  : ' Connect your MetaMask wallet to donate directly.'}
              </p>
            </div>
          </div>

          {/* Documents Section - Only show if user is admin or campaign owner */}
          {(currentUser?.role === 'admin' || currentUser?.id === campaign.studentId) && (
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-6">
              <h2 className="text-xl font-semibold mb-4">Documents</h2>
              {campaign.documents && campaign.documents.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {campaign.documents.map((document) => (
                    <div key={document.id} className="border rounded-lg p-4">
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="font-medium">{document.name}</h3>
                        <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                          document.status === 'verified' 
                            ? 'bg-green-100 text-green-800'
                            : document.status === 'pending'
                            ? 'bg-yellow-100 text-yellow-800'
                            : 'bg-red-100 text-red-800'
                        }`}>
                          {document.status.charAt(0).toUpperCase() + document.status.slice(1)}
                        </span>
                      </div>
                      <p className="text-sm text-gray-600 dark:text-gray-300 mb-2">
                        {document.type.replace('_', ' ').toUpperCase()}
                      </p>
                      <p className="text-xs text-gray-500">
                        Uploaded: {new Date(document.uploadDate).toLocaleDateString()}
                      </p>
                      {document.verificationDetails?.comments && (
                        <div className="mt-2 p-2 bg-gray-50 dark:bg-gray-700 rounded text-sm">
                          <p className="font-medium">Admin Comments:</p>
                          <p>{document.verificationDetails.comments}</p>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-500">No documents uploaded yet.</p>
              )}
            </div>
          )}

          {/* Recent Donations */}
          {campaign.donors && campaign.donors.length > 0 && (
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-6">
              <h2 className="text-xl font-semibold mb-4">Recent Donations</h2>
              <div className="space-y-4">
                {campaign.donors.slice(0, 5).map((donor) => (
                  <div key={donor.donorId} className="flex justify-between items-center py-2 border-b last:border-0">
                    <div>
                      <p className="font-medium">{donor.donorName}</p>
                      {donor.message && (
                        <p className="text-sm text-gray-600 dark:text-gray-300">"{donor.message}"</p>
                      )}
                    </div>
                    <div className="text-right">
                      <p className="font-medium">
                        {donor.currency === 'INR' ? '₹' : donor.currency === 'ETH' ? 'Ξ' : '$'}
                        {donor.amount.toLocaleString()}
                      </p>
                      <p className="text-xs text-gray-500">
                        {new Date(donor.timestamp).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Sidebar - Donation Interface */}
        <div className="space-y-6">
          {/* Campaign Stats */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-6">
            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-sm mb-2">
                  <span>Progress</span>
                  <span>{Math.round((campaign.raisedAmount / campaign.targetAmount) * 100)}%</span>
                </div>
                <Progress 
                  value={Math.min((campaign.raisedAmount / campaign.targetAmount) * 100, 100)} 
                  className="h-3"
                />
              </div>
              
              <div className="grid grid-cols-2 gap-4 text-center">
                <div>
                  <p className="text-2xl font-bold text-green-600">
                    ₹{campaign.raisedAmount.toLocaleString()}
                  </p>
                  <p className="text-sm text-gray-600 dark:text-gray-300">Raised</p>
                </div>
                <div>
                  <p className="text-2xl font-bold">
                    ₹{campaign.targetAmount.toLocaleString()}
                  </p>
                  <p className="text-sm text-gray-600 dark:text-gray-300">Goal</p>
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4 text-center pt-4 border-t">
                <div>
                  <p className="text-lg font-semibold">{campaign.donors?.length || 0}</p>
                  <p className="text-sm text-gray-600 dark:text-gray-300">Donors</p>
                </div>
                <div>
                  {new Date(campaign.endDate) < new Date() ? (
                    <>
                      <p className="text-lg font-semibold text-red-500">Expired</p>
                      <p className="text-sm text-gray-600 dark:text-gray-300">Campaign Ended</p>
                    </>
                  ) : (
                    <>
                      <p className="text-lg font-semibold">
                        {Math.ceil((new Date(campaign.endDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24))}
                      </p>
                      <p className="text-sm text-gray-600 dark:text-gray-300">Days Left</p>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Donation Interface - Only show for verified campaigns and not for campaign owner */}
          {currentUser?.id === campaign.studentId ? (
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-6">
              <div className="text-center">
                <Wallet className="w-12 h-12 mx-auto text-eduPurple-500 mb-4" />
                <h3 className="text-lg font-semibold mb-2">Your Campaign</h3>
                <p className="text-gray-600 dark:text-gray-300">
                  This is your campaign. Track donations and progress here.
                </p>
              </div>
            </div>
          ) : campaign.status === 'verified' && new Date(campaign.endDate) >= new Date() ? (
            <ComprehensiveDonationInterface
              campaignId={campaign.id}
              studentId={campaign.studentId}
              campaignTitle={campaign.title}
              studentName={campaign.studentName}
              instituteName={campaign.instituteName}
              targetAmount={campaign.targetAmount}
              raisedAmount={campaign.raisedAmount}
              studentWalletAddress={campaign.studentWalletAddress}
              blockchainCampaignId={campaign.blockchainCampaignId}
              
              onDonationSuccess={() => {
                toast({
                  title: "Thank you for your donation!",
                  description: "Your contribution has been processed successfully.",
                });
                // Refresh campaign data after donation
                setTimeout(async () => {
                  const updatedCampaign = await getCampaignById(campaignId!, currentUser?.role || 'guest');
                  if (updatedCampaign) {
                    setCampaign(updatedCampaign);
                  }
                }, 1000);
              }}
            />
          ) : campaign.status === 'verified' && new Date(campaign.endDate) < new Date() ? (
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-6">
              <div className="text-center">
                <Clock className="w-12 h-12 mx-auto text-gray-500 mb-4" />
                <h3 className="text-lg font-semibold mb-2">Campaign Expired</h3>
                <p className="text-gray-600 dark:text-gray-300">
                  This campaign ended on {new Date(campaign.endDate).toLocaleDateString()}.
                  Donations are no longer accepted.
                </p>
              </div>
            </div>
          ) : (
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-6">
              <div className="text-center">
                {campaign.status === 'pending' ? (
                  <>
                    <Clock className="w-12 h-12 mx-auto text-yellow-500 mb-4" />
                    <h3 className="text-lg font-semibold mb-2">Campaign Under Review</h3>
                    <p className="text-gray-600 dark:text-gray-300">
                      This campaign is currently being reviewed by our administrators. 
                      Donations will be available once verification is complete.
                    </p>
                  </>
                ) : campaign.status === 'rejected' ? (
                  <>
                    <XCircle className="w-12 h-12 mx-auto text-red-500 mb-4" />
                    <h3 className="text-lg font-semibold mb-2">Campaign Not Verified</h3>
                    <p className="text-gray-600 dark:text-gray-300">
                      This campaign did not meet our verification requirements.
                    </p>
                  </>
                ) : (
                  <>
                    <CheckCircle className="w-12 h-12 mx-auto text-green-500 mb-4" />
                    <h3 className="text-lg font-semibold mb-2">Campaign Completed</h3>
                    <p className="text-gray-600 dark:text-gray-300">
                      This campaign has reached its funding goal or has been closed.
                    </p>
                  </>
                )}
              </div>
            </div>
          )}

        </div>
      </div>
    )}
  </div>
);
};

export default CampaignDetail;
