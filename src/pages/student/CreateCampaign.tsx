
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/context/AuthContext';
import { createCampaign, uploadDocument } from '@/services/campaignService';
import { createWalletTransaction, WalletInfo } from '@/services/walletService';
import { createBlockchainCampaign } from '@/services/blockchainService';
import ImageUpload from '@/components/shared/ImageUpload';
import DocumentUpload, { DocumentUploadData } from '@/components/shared/DocumentUpload';
import PaymentMethodsManagement from '@/components/shared/PaymentMethodsManagement';
import { useWallet } from '@/context/WalletContext';

const CreateCampaign = () => {
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { address, connect, provider, isCorrectNetwork, ensureSepoliaNetwork } = useWallet();

  const [loading, setLoading] = useState(false);
  const [wallet, setWallet] = useState<WalletInfo | null>(null);
  const [formData, setFormData] = useState({
    title: '',
    studentName: '',
    college: '',
    description: '',
    instituteName: '',
    courseDetails: '',
    targetAmount: '',
    endDate: '',
    imageUrl: '',
    walletAddress: ''
  });
  const [documents, setDocuments] = useState<DocumentUploadData[]>([]);
  
  // Payment methods state
  const [paymentMethods, setPaymentMethods] = useState({
    upiId: '',
    upiQrUrl: ''
  });

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleImageUpload = (imageUrl: string) => {
    setFormData(prev => ({
      ...prev,
      imageUrl
    }));
  };

  const handleWalletChange = (walletInfo: WalletInfo | null) => {
    setWallet(walletInfo);
  };


  const handlePaymentMethodsSave = async (data: {
    upiId?: string;
    upiQrUrl?: string;
  }) => {
    setPaymentMethods({
      upiId: data.upiId || '',
      upiQrUrl: data.upiQrUrl || ''
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!currentUser) {
      toast({
        title: 'Authentication required',
        description: 'Please log in to create a campaign',
        variant: 'destructive',
      });
      return;
    }

    // Validate that UPI payment method is provided
    if (!paymentMethods.upiId && !paymentMethods.upiQrUrl) {
      toast({
        title: 'Payment method required',
        description: 'Please provide either UPI ID or UPI QR code',
        variant: 'destructive',
      });
      return;
    }

    // Connect MetaMask wallet when submitting campaign
    try {
      if (!address) {
        await connect();
        toast({
          title: 'MetaMask connected',
          description: 'Your wallet has been connected to the campaign',
        });
      }
    } catch (error) {
      toast({
        title: 'MetaMask connection failed',
        description: 'Install MetaMask to connect your wallet: https://metamask.io/download.html',
        variant: 'destructive',
      });
      return;
    }

    // Validate required documents
    const hasIncomeCert = documents.some(doc => doc.type === 'income_certificate');
    const hasAdmissionProof = documents.some(doc => doc.type === 'admission_proof');
    
    if (!hasIncomeCert || !hasAdmissionProof) {
      toast({
        title: 'Required documents missing',
        description: 'Please upload both Income Certificate and Admission Proof/ID/Fee Structure',
        variant: 'destructive',
      });
      return;
    }

    setLoading(true);

    try {
      // Step 1: Ensure we're on Sepolia network
      if (!isCorrectNetwork) {
        toast({
          title: 'Switching to Sepolia...',
          description: 'Please confirm the network switch in MetaMask.',
        });
        
        const switched = await ensureSepoliaNetwork();
        if (!switched) {
          toast({
            title: 'Wrong network',
            description: 'Please switch to Sepolia network to create a campaign',
            variant: 'destructive',
          });
          setLoading(false);
          return;
        }
      }

      // Step 2: Create blockchain campaign (REQUIRED)
      let blockchainCampaignId: number;
      
      const targetInEth = (parseInt(formData.targetAmount) / 250000).toString(); // Convert INR to ETH (1 ETH ≈ ₹250,000)
      const deadlineTimestamp = Math.floor(new Date(formData.endDate).getTime() / 1000);
      
      toast({
        title: 'Creating Campaign...',
        description: 'Please confirm the transaction in MetaMask to deploy your campaign on blockchain.',
      });

      // Get ethereum provider - use context provider if available
      const { ethers } = await import('ethers');
      const ethereum = (window as any).ethereum;
      if (!ethereum) {
        throw new Error('MetaMask not installed. Please install MetaMask to create a campaign.');
      }
      const txProvider = provider ?? new ethers.BrowserProvider(ethereum);

      // Use empty string for blockchain image (base64 images are too large for smart contracts)
      const blockchainImageUrl = '';

      try {
        const result = await createBlockchainCampaign(
          txProvider,
          formData.title,
          formData.description,
          targetInEth,
          deadlineTimestamp,
          blockchainImageUrl
        );

        blockchainCampaignId = result.campaignId;

        toast({
          title: 'Blockchain deployment successful!',
          description: `Campaign deployed with ID: ${blockchainCampaignId}. Now saving to database...`,
        });
      } catch (blockchainError: any) {
        console.error('Error creating blockchain campaign:', blockchainError);
        
        let errorMessage = 'Failed to deploy campaign on blockchain.';
        if (blockchainError.code === 'ACTION_REJECTED') {
          errorMessage = 'Transaction was rejected. Please confirm the MetaMask transaction to create your campaign.';
        } else if (blockchainError.message) {
          errorMessage = blockchainError.message;
        }
        
        toast({
          title: 'Blockchain deployment required',
          description: errorMessage,
          variant: 'destructive',
        });
        setLoading(false);
        return; // STOP - Do not proceed without blockchain deployment
      }

      // Step 2: Create the campaign in database with payment methods
      const campaignData = {
        title: formData.title,
        student_name: formData.studentName || currentUser.name,
        college: formData.college,
        description: formData.description,
        studentId: currentUser.id,
        studentName: formData.studentName || currentUser.name,
        instituteName: formData.instituteName,
        courseDetails: formData.courseDetails,
        targetAmount: parseInt(formData.targetAmount),
        startDate: new Date(),
        endDate: new Date(formData.endDate),
        documents: [],
        image_url: formData.imageUrl,
        // Include payment methods in campaign data
        studentWalletAddress: address || '', // Use connected MetaMask wallet
        upi_id: paymentMethods.upiId,
        upi_qr_code: paymentMethods.upiQrUrl,
        blockchain_campaign_id: blockchainCampaignId
      };

      const newCampaign = await createCampaign(campaignData);

      // Step 3: Upload documents to the campaign
      for (const doc of documents) {
        await uploadDocument(newCampaign.id, {
          name: doc.name,
          fileUrl: doc.fileUrl,
          type: doc.type
        });
      }

      toast({
        title: 'Campaign created successfully!',
        description: 'Your campaign has been submitted for verification with payment methods.',
      });

      navigate('/student/campaigns');
    } catch (error) {
      console.error('Campaign creation error:', error);
      toast({
        title: 'Campaign creation failed',
        description: error instanceof Error ? error.message : 'There was an error creating your campaign. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container mx-auto py-6">
      <div className="max-w-6xl mx-auto">
        <div className="mb-6">
          <h1 className="text-2xl font-bold">Create New Campaign</h1>
          <p className="text-gray-600 dark:text-gray-300">
            Share your educational goals and get support from the community
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Main Form */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Campaign Details</CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmit} className="space-y-6">
                  <div className="space-y-2">
                    <Label htmlFor="title">Campaign Title *</Label>
                    <Input
                      id="title"
                      name="title"
                      value={formData.title}
                      onChange={handleInputChange}
                      placeholder="e.g., Help John Complete Computer Science Degree"
                      required
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="studentName">Student Name *</Label>
                      <Input
                        id="studentName"
                        name="studentName"
                        value={formData.studentName}
                        onChange={handleInputChange}
                        placeholder="e.g., John Doe"
                        required
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="college">College/University *</Label>
                      <Input
                        id="college"
                        name="college"
                        value={formData.college}
                        onChange={handleInputChange}
                        placeholder="e.g., Harvard University"
                        required
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="description">Description *</Label>
                    <Textarea
                      id="description"
                      name="description"
                      value={formData.description}
                      onChange={handleInputChange}
                      placeholder="Tell your story, explain why you need funding, and how it will help your education..."
                      rows={4}
                      required
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="instituteName">Institution Name *</Label>
                      <Input
                        id="instituteName"
                        name="instituteName"
                        value={formData.instituteName}
                        onChange={handleInputChange}
                        placeholder="e.g., MIT"
                        required
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="courseDetails">Course Details *</Label>
                      <Input
                        id="courseDetails"
                        name="courseDetails"
                        value={formData.courseDetails}
                        onChange={handleInputChange}
                        placeholder="e.g., B.Tech Computer Science, 4-year program"
                        required
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="targetAmount">Target Amount (INR) *</Label>
                      <Input
                        id="targetAmount"
                        name="targetAmount"
                        type="number"
                        value={formData.targetAmount}
                        onChange={handleInputChange}
                        placeholder="e.g., 500000"
                        required
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="endDate">Campaign End Date *</Label>
                      <Input
                        id="endDate"
                        name="endDate"
                        type="date"
                        value={formData.endDate}
                        onChange={handleInputChange}
                        required
                      />
                    </div>
                  </div>

                  <ImageUpload
                    onImageUpload={handleImageUpload}
                    currentImage={formData.imageUrl}
                  />

                  <DocumentUpload
                    documents={documents}
                    onDocumentsChange={setDocuments}
                  />

                  <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
                    <h4 className="text-sm font-medium text-blue-800 dark:text-blue-200 mb-2">
                      🔐 Wallet Connection Required
                    </h4>
                    <p className="text-sm text-blue-700 dark:text-blue-300 mb-2">
                      Before submitting, you must connect your MetaMask wallet. Funds will be received directly to this wallet once approved.
                    </p>
                  </div>

                  <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4">
                    <h4 className="text-sm font-medium text-yellow-800 dark:text-yellow-200 mb-2">
                      📋 Verification Process
                    </h4>
                    <p className="text-sm text-yellow-700 dark:text-yellow-300">
                      Your campaign will be sent to Admin for approval. Admin will download and review your documents (Income Certificate & Admission Proof). Once approved, your campaign will appear on the Active Campaigns page for donors to contribute via MetaMask or Razorpay.
                    </p>
                  </div>

                  <div className="flex gap-4">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => navigate('/student/campaigns')}
                      className="flex-1"
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      disabled={loading || (!paymentMethods.upiId && !paymentMethods.upiQrUrl)}
                      className="flex-1 bg-eduPurple-600 hover:bg-eduPurple-700"
                    >
                      {loading ? 'Creating Campaign...' : 'Connect Wallet & Submit'}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          </div>

          {/* Payment Methods Setup */}
          <div className="space-y-6">
            <PaymentMethodsManagement
              currentUpiId={paymentMethods.upiId}
              currentUpiQrUrl={paymentMethods.upiQrUrl}
              onSave={handlePaymentMethodsSave}
            />
            
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Payment & Wallet Status</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm">UPI Payment</span>
                    <span className={`text-xs px-2 py-1 rounded ${
                      paymentMethods.upiId || paymentMethods.upiQrUrl
                        ? 'bg-green-100 text-green-800' 
                        : 'bg-gray-100 text-gray-600'
                    }`}>
                      {paymentMethods.upiId || paymentMethods.upiQrUrl ? 'Set' : 'Not Set'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">MetaMask Wallet</span>
                    <span className={`text-xs px-2 py-1 rounded ${
                      address 
                        ? 'bg-green-100 text-green-800' 
                        : 'bg-gray-100 text-gray-600'
                    }`}>
                      {address ? 'Connected' : 'Will connect on submit'}
                    </span>
                  </div>
                  <div className="text-xs text-gray-500 mt-2">
                    UPI payment method required. MetaMask will connect when you submit the campaign.
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CreateCampaign;
