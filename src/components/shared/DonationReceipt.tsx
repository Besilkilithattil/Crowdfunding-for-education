import React from 'react';
import { Button } from '@/components/ui/button';
import { Download, FileText } from 'lucide-react';

interface ReceiptData {
  donorName: string;
  donorEmail?: string;
  walletAddress?: string;
  campaignTitle: string;
  campaignId: string;
  donationMethod: 'crypto' | 'inr';
  currency: string;
  amount: number;
  platformFee: number;
  transactionId: string;
  timestamp: Date;
  studentName: string;
  instituteName: string;
  creatorWallet?: string;
}

interface DonationReceiptProps {
  receiptData: ReceiptData;
  onDownload?: () => void;
}

const DonationReceipt: React.FC<DonationReceiptProps> = ({ receiptData, onDownload }) => {
  const formatCurrency = (amount: number, currency: string) => {
    if (currency === 'INR') {
      return `₹${amount.toLocaleString('en-IN')}`;
    }
    return `${amount} ${currency}`;
  };

  const generateReceiptHTML = () => {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>EduChain Donation Receipt</title>
        <style>
          body { 
            font-family: Arial, sans-serif; 
            max-width: 600px; 
            margin: 0 auto; 
            padding: 20px;
            background: white;
          }
          .header { 
            text-align: center; 
            border-bottom: 2px solid #8B5CF6; 
            padding-bottom: 20px; 
            margin-bottom: 30px;
          }
          .logo { 
            color: #8B5CF6; 
            font-size: 28px; 
            font-weight: bold; 
            margin-bottom: 10px;
          }
          .receipt-id { 
            color: #666; 
            font-size: 14px; 
          }
          .section { 
            margin-bottom: 25px; 
            padding: 15px; 
            border-left: 4px solid #8B5CF6; 
            background: #f8f9fa;
          }
          .section-title { 
            font-weight: bold; 
            color: #333; 
            margin-bottom: 10px;
            font-size: 16px;
          }
          .detail-row { 
            display: flex; 
            justify-content: space-between; 
            margin-bottom: 8px;
            padding: 5px 0;
            border-bottom: 1px solid #eee;
          }
          .detail-label { 
            color: #666; 
            font-weight: 500;
          }
          .detail-value { 
            color: #333; 
            font-weight: 600;
          }
          .amount-highlight { 
            background: #8B5CF6; 
            color: white; 
            padding: 15px; 
            text-align: center; 
            border-radius: 8px; 
            margin: 20px 0;
          }
          .footer { 
            text-align: center; 
            margin-top: 40px; 
            padding-top: 20px; 
            border-top: 1px solid #ddd; 
            color: #666; 
            font-size: 12px;
          }
          .thank-you { 
            color: #8B5CF6; 
            font-size: 18px; 
            font-weight: bold; 
            margin-bottom: 10px;
          }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="logo">🎓 EduChain</div>
          <div style="color: #666; font-size: 16px;">Blockchain-Powered Education Funding</div>
          <div class="receipt-id">Receipt ID: ${receiptData.transactionId}</div>
        </div>

        <div class="thank-you">Thank You for Your Donation!</div>
        
        <div class="amount-highlight">
          <div style="font-size: 24px; font-weight: bold;">
            ${formatCurrency(receiptData.amount, receiptData.currency)}
          </div>
          <div>Successfully Donated</div>
        </div>

        <div class="section">
          <div class="section-title">💝 Donation Details</div>
          <div class="detail-row">
            <span class="detail-label">Amount:</span>
            <span class="detail-value">${formatCurrency(receiptData.amount, receiptData.currency)}</span>
          </div>
          <div class="detail-row">
            <span class="detail-label">Platform Fee (0.1%):</span>
            <span class="detail-value">${formatCurrency(receiptData.platformFee, receiptData.currency)}</span>
          </div>
          <div class="detail-row">
            <span class="detail-label">Payment Method:</span>
            <span class="detail-value">${receiptData.donationMethod === 'crypto' ? 'Cryptocurrency' : 'INR Payment'}</span>
          </div>
          <div class="detail-row">
            <span class="detail-label">Transaction ID:</span>
            <span class="detail-value" style="font-family: monospace; font-size: 12px;">${receiptData.transactionId}</span>
          </div>
          <div class="detail-row">
            <span class="detail-label">Date & Time:</span>
            <span class="detail-value">${receiptData.timestamp.toLocaleString('en-IN')}</span>
          </div>
        </div>

        <div class="section">
          <div class="section-title">👨‍🎓 Campaign Information</div>
          <div class="detail-row">
            <span class="detail-label">Campaign:</span>
            <span class="detail-value">${receiptData.campaignTitle}</span>
          </div>
          <div class="detail-row">
            <span class="detail-label">Student:</span>
            <span class="detail-value">${receiptData.studentName}</span>
          </div>
          <div class="detail-row">
            <span class="detail-label">Institution:</span>
            <span class="detail-value">${receiptData.instituteName}</span>
          </div>
          <div class="detail-row">
            <span class="detail-label">Campaign ID:</span>
            <span class="detail-value">${receiptData.campaignId}</span>
          </div>
        </div>

        <div class="section">
          <div class="section-title">👤 Donor Information</div>
          <div class="detail-row">
            <span class="detail-label">Name:</span>
            <span class="detail-value">${receiptData.donorName}</span>
          </div>
          ${receiptData.donorEmail ? `
          <div class="detail-row">
            <span class="detail-label">Email:</span>
            <span class="detail-value">${receiptData.donorEmail}</span>
          </div>
          ` : ''}
          ${receiptData.walletAddress ? `
          <div class="detail-row">
            <span class="detail-label">Wallet Address:</span>
            <span class="detail-value" style="font-family: monospace; font-size: 12px;">${receiptData.walletAddress}</span>
          </div>
          ` : ''}
        </div>

        ${receiptData.creatorWallet ? `
        <div class="section">
          <div class="section-title">💰 Payment Destination</div>
          <div class="detail-row">
            <span class="detail-label">Creator Wallet:</span>
            <span class="detail-value" style="font-family: monospace; font-size: 12px;">${receiptData.creatorWallet}</span>
          </div>
        </div>
        ` : ''}

        <div class="footer">
          <div>🔐 This transaction is secured by blockchain technology</div>
          <div>📧 For support, contact: support@educhain.platform</div>
          <div style="margin-top: 15px;">
            <strong>EduChain Platform</strong><br>
            Empowering Education Through Blockchain Technology
          </div>
        </div>
      </body>
      </html>
    `;
  };

  const downloadReceipt = () => {
    const receiptHTML = generateReceiptHTML();
    const blob = new Blob([receiptHTML], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    
    const link = document.createElement('a');
    link.href = url;
    link.download = `educhain-receipt-${receiptData.transactionId.substring(0, 8)}.html`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    
    if (onDownload) {
      onDownload();
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-primary/5 border border-primary/20 rounded-lg p-4">
        <div className="flex items-center space-x-3 mb-3">
          <FileText className="h-5 w-5 text-primary" />
          <div>
            <h3 className="font-semibold text-primary">Receipt Generated</h3>
            <p className="text-sm text-muted-foreground">
              Your donation receipt is ready for download
            </p>
          </div>
        </div>
        
        <div className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span>Amount:</span>
            <span className="font-medium">{formatCurrency(receiptData.amount, receiptData.currency)}</span>
          </div>
          <div className="flex justify-between">
            <span>Transaction ID:</span>
            <span className="font-mono text-xs">{receiptData.transactionId.substring(0, 16)}...</span>
          </div>
          <div className="flex justify-between">
            <span>Date:</span>
            <span>{receiptData.timestamp.toLocaleDateString()}</span>
          </div>
        </div>
        
        <Button 
          onClick={downloadReceipt}
          className="w-full mt-4"
          variant="outline"
        >
          <Download className="h-4 w-4 mr-2" />
          Download Receipt
        </Button>
      </div>
    </div>
  );
};

export default DonationReceipt;