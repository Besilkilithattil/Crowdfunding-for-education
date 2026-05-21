import { DocumentUploadData } from "@/components/shared/DocumentUpload";
import { supabase } from "@/integrations/supabase/client";

export interface Document {
  id: string;
  name: string;
  fileUrl: string;
  type: string;
  campaignId: string;
  uploadDate: Date;
  status: 'pending' | 'verified' | 'rejected';
  verificationDetails?: {
    verifiedBy: 'admin' | 'ai';
    verifierId?: string;
    comments?: string;
    verifiedAt: Date;
  };
  createdAt: Date;
  updatedAt: Date;
}

export interface Donor {
  donorId: string;
  donorName: string;
  donorEmail: string;
  amount: number;
  currency: 'INR' | 'USD' | 'ETH' | 'BTC';
  message?: string;
  timestamp: Date;
  transactionId: string;
}

export interface Campaign {
  id: string;
  title: string;
  description: string;
  studentId: string;
  studentName: string;
  student_name?: string;
  college?: string;
  instituteName: string;
  courseDetails: string;
  targetAmount: number;
  raisedAmount: number;
  startDate: Date;
  endDate: Date;
  status: 'pending' | 'verified' | 'rejected' | 'funded' | 'closed';
  documents: Document[];
  donors: Donor[];
  imageUrl?: string;
  image_url?: string;
  verificationNotes?: string;
  verifiedBy?: string;
  createdAt: Date;
  updatedAt: Date;
  // Payment methods fields
  studentWalletAddress?: string;
  studentWalletQrUrl?: string;
  studentUpiId?: string;
  studentUpiQrUrl?: string;
  upi_id?: string;
  upi_qr_code?: string;
  // Blockchain integration
  blockchainCampaignId?: number;
}

let mockCampaigns: Campaign[] = [
  {
    id: 'campaign_1',
    title: 'Help John Complete Computer Science Degree',
    description: 'John is a bright student who needs funding to complete his computer science degree. Your support can make a big difference!',
    studentId: 'student_1',
    studentName: 'John Doe',
    instituteName: 'Harvard University',
    courseDetails: 'B.Tech Computer Science, 4-year program',
    targetAmount: 500000,
    raisedAmount: 120000,
    startDate: new Date('2023-01-01'),
    endDate: new Date('2023-12-31'),
    status: 'verified',
    documents: [],
    donors: [
      {
        donorId: 'donor_1',
        donorName: 'Alice Johnson',
        donorEmail: 'alice@example.com',
        amount: 50000,
        currency: 'INR',
        message: 'Best of luck with your studies!',
        timestamp: new Date('2023-06-15'),
        transactionId: 'txn_001'
      }
    ],
    imageUrl: 'https://images.unsplash.com/photo-1682685797521-e47ed2496c73?ixlib=rb-4.0.3&ixid=M3wxMjA3fDF8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D',
    createdAt: new Date(),
    updatedAt: new Date(),
    studentWalletAddress: '0x1234567890abcdef',
    studentWalletQrUrl: 'https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=0x1234567890abcdef',
    studentUpiId: 'johndoe@upi',
    studentUpiQrUrl: 'https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=johndoe@upi'
  },
  {
    id: 'campaign_2',
    title: 'Support Jane\'s Medical Education',
    description: 'Jane is a dedicated medical student who requires financial assistance to continue her studies. Every contribution counts!',
    studentId: 'student_2',
    studentName: 'Jane Smith',
    instituteName: 'Stanford Medical School',
    courseDetails: 'MBBS, 5-year program',
    targetAmount: 800000,
    raisedAmount: 350000,
    startDate: new Date('2023-02-15'),
    endDate: new Date('2024-01-31'),
    status: 'verified',
    documents: [],
    donors: [
      {
        donorId: 'donor_2',
        donorName: 'Bob Smith',
        donorEmail: 'bob@example.com',
        amount: 100000,
        currency: 'INR',
        message: 'Supporting future doctors!',
        timestamp: new Date('2023-07-20'),
        transactionId: 'txn_002'
      }
    ],
    imageUrl: 'https://images.unsplash.com/photo-1695656744539-54475c22949a?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D',
    createdAt: new Date(),
    updatedAt: new Date(),
    studentWalletAddress: '0xabcdef1234567890',
    studentWalletQrUrl: 'https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=0xabcdef1234567890',
    studentUpiId: 'janesmith@upi',
    studentUpiQrUrl: 'https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=janesmith@upi'
  },
  {
    id: 'campaign_3',
    title: 'Fund Mark\'s Engineering Project',
    description: 'Mark is working on an innovative engineering project and needs funds for materials and equipment. Be a part of his success!',
    studentId: 'student_3',
    studentName: 'Mark Johnson',
    instituteName: 'MIT',
    courseDetails: 'M.Tech Mechanical Engineering, 2-year program',
    targetAmount: 400000,
    raisedAmount: 50000,
    startDate: new Date('2023-03-01'),
    endDate: new Date('2023-11-30'),
    status: 'verified',
    documents: [],
    donors: [],
    imageUrl: 'https://images.unsplash.com/photo-1694939536299-994b9497a343?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D',
    createdAt: new Date(),
    updatedAt: new Date(),
    studentWalletAddress: '0x7890abcdef123456',
    studentWalletQrUrl: 'https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=0x7890abcdef123456',
    studentUpiId: 'markjohnson@upi',
    studentUpiQrUrl: 'https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=markjohnson@upi'
  },
];

// Function to check if campaign has all required documents verified
const hasAllDocumentsVerified = (campaign: Campaign): boolean => {
  if (campaign.documents.length === 0) return false;
  return campaign.documents.every(doc => doc.status === 'verified');
};

// Function to automatically update campaign status based on document verification
const updateCampaignStatus = (campaignId: string): void => {
  const campaign = mockCampaigns.find(c => c.id === campaignId);
  if (!campaign) return;

  // If all documents are verified, mark campaign as verified
  if (hasAllDocumentsVerified(campaign) && campaign.status === 'pending') {
    campaign.status = 'verified';
    campaign.updatedAt = new Date();
  }
  
  // If any document is rejected, mark campaign as rejected
  if (campaign.documents.some(doc => doc.status === 'rejected') && campaign.status !== 'rejected') {
    campaign.status = 'rejected';
    campaign.updatedAt = new Date();
  }
};

// Public functions that only show verified campaigns to regular users
export const getCampaigns = async (userRole?: string): Promise<Campaign[]> => {
  try {
    let query = supabase
      .from('campaigns')
      .select('*');
    
    // If not admin, only show verified campaigns
    if (userRole !== 'admin') {
      query = query.in('status', ['verified', 'funded', 'closed']);
    }
    
    const { data, error } = await query.order('created_at', { ascending: false });
    
    if (error) {
      console.error('Error fetching campaigns:', error);
      return mockCampaigns.filter(c => userRole === 'admin' || c.status === 'verified');
    }
    
    // Transform Supabase data to Campaign format
    const campaigns: Campaign[] = (data || []).map((row: any) => ({
      id: row.id,
      title: row.title,
      description: row.description,
      studentId: row.student_id,
      studentName: row.student_name || 'Unknown',
      instituteName: row.college || 'Unknown',
      courseDetails: row.course || row.description || '',
      targetAmount: Number(row.goal_amount),
      raisedAmount: Number(row.raised_amount),
      startDate: new Date(row.created_at),
      endDate: row.expire_at ? new Date(row.expire_at) : new Date(),
      status: row.status as any,
      documents: Array.isArray(row.documents) ? row.documents.map((doc: any) => ({
        id: doc.id,
        name: doc.name,
        fileUrl: doc.fileUrl,
        type: doc.type,
        campaignId: row.id,
        uploadDate: new Date(doc.uploadDate || doc.createdAt || row.created_at),
        status: doc.status || 'pending',
        verificationDetails: doc.verificationDetails,
        createdAt: new Date(doc.createdAt || row.created_at),
        updatedAt: new Date(doc.updatedAt || row.updated_at),
      })) : [],
      donors: [],
      imageUrl: row.campaign_image_url,
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at),
      studentWalletAddress: row.student_wallet_address,
      studentUpiId: row.upi_id,
      blockchainCampaignId: row.blockchain_campaign_id,
    }));
    
    return campaigns;
  } catch (error) {
    console.error('Error in getCampaigns:', error);
    return mockCampaigns.filter(c => userRole === 'admin' || c.status === 'verified');
  }
};

export const getAllCampaigns = async (userRole?: string): Promise<Campaign[]> => {
  return getCampaigns(userRole);
};

// This function specifically returns only verified campaigns for public display
export const getActiveCampaigns = async (): Promise<Campaign[]> => {
  return getCampaigns('donor'); // Will only return verified campaigns
};

export const getCampaign = async (id: string, userRole?: string): Promise<Campaign | undefined> => {
  try {
    const { data, error } = await supabase
      .from('campaigns')
      .select('*')
      .eq('id', id)
      .single();
    
    if (error || !data) {
      // Fallback to mock data
      return mockCampaigns.find(c => c.id === id && (userRole === 'admin' || c.status === 'verified'));
    }
    
    // Check if user can see this campaign
    if (userRole !== 'admin' && !['verified', 'funded', 'closed'].includes(data.status)) {
      return undefined;
    }
    
    return {
      id: data.id,
      title: data.title,
      description: data.description,
      studentId: data.student_id,
      studentName: data.student_name || 'Unknown',
      instituteName: data.college || 'Unknown',
      courseDetails: data.course || data.description || '',
      targetAmount: Number(data.goal_amount),
      raisedAmount: Number(data.raised_amount),
      startDate: new Date(data.created_at),
      endDate: data.expire_at ? new Date(data.expire_at) : new Date(),
      status: data.status as any,
      documents: Array.isArray(data.documents) ? data.documents.map((doc: any) => ({
        id: doc.id,
        name: doc.name,
        fileUrl: doc.fileUrl,
        type: doc.type,
        campaignId: data.id,
        uploadDate: new Date(doc.uploadDate || doc.createdAt || data.created_at),
        status: doc.status || 'pending',
        verificationDetails: doc.verificationDetails,
        createdAt: new Date(doc.createdAt || data.created_at),
        updatedAt: new Date(doc.updatedAt || data.updated_at),
      })) : [],
      donors: [],
      imageUrl: data.campaign_image_url,
      createdAt: new Date(data.created_at),
      updatedAt: new Date(data.updated_at),
      studentWalletAddress: data.student_wallet_address,
      studentUpiId: data.upi_id,
      blockchainCampaignId: data.blockchain_campaign_id,
    };
  } catch (error) {
    console.error('Error in getCampaign:', error);
    return mockCampaigns.find(c => c.id === id && (userRole === 'admin' || c.status === 'verified'));
  }
};

export const getCampaignById = async (id: string, userRole?: string): Promise<Campaign | undefined> => {
  return getCampaign(id, userRole);
};

export const getCampaignsByStudentId = async (studentId: string): Promise<Campaign[]> => {
  try {
    const { data, error } = await supabase
      .from('campaigns')
      .select('*')
      .eq('student_id', studentId)
      .order('created_at', { ascending: false });
    
    if (error) {
      console.error('Error fetching student campaigns:', error);
      return mockCampaigns.filter(c => c.studentId === studentId);
    }
    
    return (data || []).map((row: any) => ({
      id: row.id,
      title: row.title,
      description: row.description,
      studentId: row.student_id,
      studentName: row.student_name || 'Unknown',
      instituteName: row.college || 'Unknown',
      courseDetails: row.course || row.description || '',
      targetAmount: Number(row.goal_amount),
      raisedAmount: Number(row.raised_amount),
      startDate: new Date(row.created_at),
      endDate: row.expire_at ? new Date(row.expire_at) : new Date(),
      status: row.status as any,
      documents: Array.isArray(row.documents) ? row.documents.map((doc: any) => ({
        id: doc.id,
        name: doc.name,
        fileUrl: doc.fileUrl,
        type: doc.type,
        campaignId: row.id,
        uploadDate: new Date(doc.uploadDate || doc.createdAt || row.created_at),
        status: doc.status || 'pending',
        verificationDetails: doc.verificationDetails,
        createdAt: new Date(doc.createdAt || row.created_at),
        updatedAt: new Date(doc.updatedAt || row.updated_at),
      })) : [],
      donors: [],
      imageUrl: row.campaign_image_url,
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at),
      studentWalletAddress: row.student_wallet_address,
      studentUpiId: row.upi_id,
      blockchainCampaignId: row.blockchain_campaign_id,
    }));
  } catch (error) {
    console.error('Error in getCampaignsByStudentId:', error);
    return mockCampaigns.filter(c => c.studentId === studentId);
  }
};

export const getStudentCampaigns = async (studentId: string): Promise<Campaign[]> => {
  return getCampaignsByStudentId(studentId);
};

export const getPlatformStats = (userRole?: string) => {
  const campaigns = userRole === 'admin' ? mockCampaigns : mockCampaigns.filter(c => c.status === 'verified');
  
  const totalCampaigns = campaigns.length;
  const activeCampaigns = campaigns.filter(c => c.status === 'verified' && new Date(c.endDate) > new Date()).length;
  const totalRaised = campaigns.reduce((sum, c) => sum + c.raisedAmount, 0);
  const totalDonors = campaigns.reduce((sum, c) => sum + c.donors.length, 0);
  
  return {
    totalCampaigns,
    activeCampaigns,
    totalRaised,
    totalDonors,
    pendingVerification: userRole === 'admin' ? mockCampaigns.filter(c => c.status === 'pending').length : 0,
  };
};

export const createCampaign = async (campaignData: Partial<Campaign>): Promise<Campaign> => {
  try {
    // Get current user
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) {
      throw new Error('User not authenticated');
    }
    
    // Insert campaign into Supabase
    const { data, error } = await supabase
      .from('campaigns')
      .insert({
        title: campaignData.title || '',
        description: campaignData.description || '',
        student_id: user.id,
        student_name: campaignData.student_name || campaignData.studentName,
        college: campaignData.college,
        goal_amount: campaignData.targetAmount || 0,
        raised_amount: 0,
        status: 'pending',
        expire_at: campaignData.endDate?.toISOString(),
        campaign_image_url: campaignData.image_url || campaignData.imageUrl,
        upi_id: campaignData.upi_id,
        student_wallet_address: campaignData.studentWalletAddress,
        blockchain_campaign_id: (campaignData as any).blockchain_campaign_id,
      })
      .select('*')
      .single();
    
    if (error) {
      console.error('Error creating campaign:', error);
      throw error;
    }
    
    return {
      id: data.id,
      title: data.title,
      description: data.description,
      studentId: data.student_id,
      studentName: data.student_name || campaignData.studentName || 'Unknown',
      instituteName: data.college || 'Unknown',
      courseDetails: data.course || campaignData.courseDetails || '',
      targetAmount: Number(data.goal_amount),
      raisedAmount: Number(data.raised_amount),
      startDate: new Date(data.created_at),
      endDate: data.expire_at ? new Date(data.expire_at) : new Date(),
      status: data.status as any,
      documents: [],
      donors: [],
      imageUrl: data.campaign_image_url,
      createdAt: new Date(data.created_at),
      updatedAt: new Date(data.updated_at),
      studentWalletAddress: data.student_wallet_address || campaignData.studentWalletAddress,
      studentUpiId: data.upi_id || campaignData.studentUpiId,
      blockchainCampaignId: data.blockchain_campaign_id,
    };
  } catch (error) {
    console.error('Error in createCampaign:', error);
    throw error;
  }
};

export const updateCampaign = (id: string, campaignData: Partial<Campaign>): Campaign | undefined => {
  const campaignIndex = mockCampaigns.findIndex(campaign => campaign.id === id);
  if (campaignIndex === -1) {
    return undefined;
  }

  mockCampaigns[campaignIndex] = {
    ...mockCampaigns[campaignIndex],
    ...campaignData,
    updatedAt: new Date()
  };

  return mockCampaigns[campaignIndex];
};

export const deleteCampaign = (id: string): boolean => {
  const campaignIndex = mockCampaigns.findIndex(campaign => campaign.id === id);
  if (campaignIndex === -1) {
    return false;
  }

  mockCampaigns.splice(campaignIndex, 1);
  return true;
};

export const uploadDocument = async (campaignId: string, documentData: Partial<Document>): Promise<Document> => {
  try {
    const newDocument = {
      id: `document_${Date.now()}`,
      name: documentData.name || '',
      fileUrl: documentData.fileUrl || '',
      type: documentData.type || '',
      campaignId: campaignId,
      uploadDate: new Date().toISOString(),
      status: 'pending',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    // Get the current campaign from database
    const { data: campaign, error: fetchError } = await supabase
      .from('campaigns')
      .select('documents')
      .eq('id', campaignId)
      .single();

    if (fetchError) {
      console.error('Error fetching campaign:', fetchError);
      throw fetchError;
    }

    // Add new document to the array
    const currentDocuments = (campaign?.documents as any[]) || [];
    const updatedDocuments = [...currentDocuments, newDocument];

    // Update campaign with new documents array
    const { error: updateError } = await supabase
      .from('campaigns')
      .update({ documents: updatedDocuments })
      .eq('id', campaignId);

    if (updateError) {
      console.error('Error updating campaign documents:', updateError);
      throw updateError;
    }

    return {
      ...newDocument,
      uploadDate: new Date(newDocument.uploadDate),
      createdAt: new Date(newDocument.createdAt),
      updatedAt: new Date(newDocument.updatedAt)
    } as Document;
  } catch (error) {
    console.error('Error uploading document:', error);
    
    // Fallback to mock data
    const newDocument: Document = {
      id: `document_${Date.now()}`,
      name: documentData.name || '',
      fileUrl: documentData.fileUrl || '',
      type: documentData.type || '',
      campaignId: campaignId,
      uploadDate: new Date(),
      status: 'pending',
      createdAt: new Date(),
      updatedAt: new Date()
    };

    const campaign = mockCampaigns.find(campaign => campaign.id === campaignId);
    if (campaign) {
      campaign.documents.push(newDocument);
    }

    return newDocument;
  }
};

export const verifyDocument = async (
  campaignId: string,
  documentId: string,
  status: 'verified' | 'rejected',
  verifiedBy: 'admin' | 'ai',
  verifierId?: string,
  comments?: string
): Promise<Document | undefined> => {
  try {
    // Get the campaign from database
    const { data: campaignData, error: campaignError } = await supabase
      .from('campaigns')
      .select('documents')
      .eq('id', campaignId)
      .single();
    
    if (campaignError || !campaignData) {
      throw new Error('Campaign not found');
    }

    // Update the specific document in the documents array
    const documents = (campaignData.documents as any[]) || [];
    const documentIndex = documents.findIndex((d: any) => d.id === documentId);
    
    if (documentIndex === -1) {
      throw new Error('Document not found');
    }

    documents[documentIndex] = {
      ...documents[documentIndex],
      status,
      verificationDetails: {
        verifiedBy,
        verifierId,
        comments,
        verifiedAt: new Date().toISOString()
      },
      updatedAt: new Date().toISOString()
    };

    // Check if all documents are now verified or if any are rejected
    const allVerified = documents.every((d: any) => d.status === 'verified');
    const anyRejected = documents.some((d: any) => d.status === 'rejected');
    
    let newCampaignStatus = 'pending';
    if (allVerified) {
      newCampaignStatus = 'verified';
    } else if (anyRejected) {
      newCampaignStatus = 'rejected';
    }

    // Update campaign with new documents and status
    const { error: updateError } = await supabase
      .from('campaigns')
      .update({
        documents,
        status: newCampaignStatus,
        updated_at: new Date().toISOString()
      })
      .eq('id', campaignId);

    if (updateError) {
      throw updateError;
    }

    return documents[documentIndex] as Document;
  } catch (error) {
    console.error('Error verifying document:', error);
    
    // Fallback to mock data
    const campaign = mockCampaigns.find(c => c.id === campaignId);
    if (!campaign) return undefined;

    const document = campaign.documents.find(d => d.id === documentId);
    if (!document) return undefined;

    document.status = status;
    document.verificationDetails = {
      verifiedBy,
      verifierId,
      comments,
      verifiedAt: new Date()
    };
    document.updatedAt = new Date();

    // Update campaign status based on document verification
    updateCampaignStatus(campaignId);

    return document;
  }
};

export const getDocumentsByCampaignId = (campaignId: string): Document[] => {
  const campaign = mockCampaigns.find(campaign => campaign.id === campaignId);
  return campaign?.documents || [];
};
