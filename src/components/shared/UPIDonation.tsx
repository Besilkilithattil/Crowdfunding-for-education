
import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { QrCode, CreditCard, Loader2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import DonationReceipt from './DonationReceipt';
import { supabase } from '@/integrations/supabase/client';

interface UPIDonationProps {
  campaignId: string;
  studentId: string;
  campaignTitle: string;
  studentName: string;
  instituteName: string;
  targetAmount: number;
  raisedAmount: number;
  studentUpiId?: string;
  studentQrCodeUrl?: string;
  onDonationSuccess?: () => void;
}

const UPIDonation: React.FC<UPIDonationProps> = ({
  campaignId,
  studentId,
  campaignTitle,
  studentName,
  instituteName,
  targetAmount,
  raisedAmount,
  studentUpiId,
  studentQrCodeUrl,
  onDonationSuccess
}) => {
  const [amount, setAmount] = useState('');
  const [processingUPI, setProcessingUPI] = useState(false);
  const [processingRazorpay, setProcessingRazorpay] = useState(false);
  const [showReceipt, setShowReceipt] = useState(false);
  const [receiptData, setReceiptData] = useState<any>(null);
  const [razorpayKey, setRazorpayKey] = useState<string | null>(null);
  
  const { toast } = useToast();
  const { currentUser } = useAuth();

  // Fetch Razorpay key on component mount
  React.useEffect(() => {
    const fetchRazorpayKey = async () => {
      try {
        const response = await fetch(
          'https://mzdozbqanwzosjbbgcdp.supabase.co/functions/v1/get-razorpay-key',
          {
            method: 'GET',
            headers: {
              'Content-Type': 'application/json',
            },
          }
        );
        const data = await response.json();
        if (data.key) {
          setRazorpayKey(data.key);
        }
      } catch (error) {
        console.error('Error fetching Razorpay key:', error);
      }
    };
    fetchRazorpayKey();
  }, []);

  // Calculate remaining amount that can be donated
  const remainingAmount = targetAmount - raisedAmount;
  const donationAmount = parseFloat(amount) || 0;
  const exceedsCap = donationAmount > remainingAmount;

  const handleUPIDonation = async () => {
    if (!amount || donationAmount <= 0) {
      toast({
        title: 'Invalid amount',
        description: 'Please enter a valid donation amount',
        variant: 'destructive',
      });
      return;
    }

    if (exceedsCap) {
      toast({
        title: 'Donation exceeds cap',
        description: `Maximum donation allowed: ₹${remainingAmount.toLocaleString()}`,
        variant: 'destructive',
      });
      return;
    }

    if (!studentUpiId) {
      toast({
        title: 'UPI not available',
        description: 'Student has not provided UPI details',
        variant: 'destructive',
      });
      return;
    }

    setProcessingUPI(true);

    try {
      // Generate UPI payment URL
      const upiUrl = `upi://pay?pa=${studentUpiId}&pn=${encodeURIComponent(studentName)}&am=${amount}&cu=INR&tn=${encodeURIComponent(`Donation for ${campaignTitle}`)}`;
      
      // Open UPI app
      window.open(upiUrl, '_blank');

      // Generate receipt data (assuming successful payment)
      const receiptDataObj = {
        donorName: currentUser?.name || currentUser?.email || 'Anonymous',
        donorEmail: currentUser?.email,
        campaignTitle,
        campaignId,
        donationMethod: 'upi' as const,
        currency: 'INR',
        amount: donationAmount,
        platformFee: donationAmount * 0.001,
        transactionId: `upi_${Date.now()}`,
        timestamp: new Date(),
        studentName,
        instituteName,
        upiId: studentUpiId,
      };
      
      setReceiptData(receiptDataObj);
      setShowReceipt(true);

      toast({
        title: 'UPI payment initiated',
        description: 'Please complete the payment in your UPI app',
      });

      setAmount('');
      
      if (onDonationSuccess) {
        onDonationSuccess();
      }
      
    } catch (error: any) {
      console.error('UPI donation error:', error);
      toast({
        title: 'UPI payment failed',
        description: error.message || 'Failed to initiate UPI payment',
        variant: 'destructive',
      });
    } finally {
      setProcessingUPI(false);
    }
  };

  const handleRazorpayDonation = async () => {
    if (!amount || donationAmount <= 0) {
      toast({
        title: 'Invalid amount',
        description: 'Please enter a valid donation amount',
        variant: 'destructive',
      });
      return;
    }

    if (exceedsCap) {
      toast({
        title: 'Donation exceeds cap',
        description: `Maximum donation allowed: ₹${remainingAmount.toLocaleString()}`,
        variant: 'destructive',
      });
      return;
    }

    if (!razorpayKey) {
      toast({
        title: 'Payment unavailable',
        description: 'Razorpay is not configured. Please try crypto payment.',
        variant: 'destructive',
      });
      return;
    }

    setProcessingRazorpay(true);

    try {
      const options = {
        key: razorpayKey,
        amount: donationAmount * 100, // Amount in paise
        currency: 'INR',
        name: 'EduChain',
        description: `Donation for ${campaignTitle}`,
        image: '/favicon.ico',
        prefill: {
          name: currentUser?.name || '',
          email: currentUser?.email || '',
        },
        theme: {
          color: '#3B82F6',
        },
        handler: async function (response: any) {
          try {
            // Save donation to database
            const { error: donationError } = await supabase
              .from('donations')
              .insert({
                campaign_id: campaignId,
                donor_id: currentUser?.id || null,
                donor_name: currentUser?.name || currentUser?.email || 'Anonymous',
                donor_email: currentUser?.email || 'anonymous@donor.com',
                amount: donationAmount,
                amount_in_inr: donationAmount,
                currency: 'INR',
                payment_method: 'razorpay',
                razorpay_payment_id: response.razorpay_payment_id,
                status: 'completed'
              });

            if (donationError) {
              console.error('Error saving donation:', donationError);
            }

            // Generate receipt data
            const receiptDataObj = {
              donorName: currentUser?.name || currentUser?.email || 'Anonymous',
              donorEmail: currentUser?.email,
              campaignTitle,
              campaignId,
              donationMethod: 'razorpay' as const,
              currency: 'INR',
              amount: donationAmount,
              platformFee: donationAmount * 0.001,
              transactionId: response.razorpay_payment_id,
              timestamp: new Date(),
              studentName,
              instituteName,
            };
            
            setReceiptData(receiptDataObj);
            setShowReceipt(true);

            toast({
              title: 'Payment successful!',
              description: `Your donation of ₹${amount} has been processed`,
            });

            setAmount('');
            
            if (onDonationSuccess) {
              onDonationSuccess();
            }
          } catch (err) {
            console.error('Error in payment handler:', err);
          }
        },
        modal: {
          ondismiss: function() {
            toast({
              title: 'Payment cancelled',
              description: 'The payment was cancelled by the user',
              variant: 'destructive',
            });
          }
        }
      };

      const rzp = new (window as any).Razorpay(options);
      rzp.open();
      
    } catch (error: any) {
      console.error('Razorpay donation error:', error);
      toast({
        title: 'Payment failed',
        description: error.message || 'Failed to process Razorpay payment',
        variant: 'destructive',
      });
    } finally {
      setProcessingRazorpay(false);
    }
  };

  const setMaxDonation = () => {
    setAmount(remainingAmount.toString());
  };

  return (
    <div className="space-y-4">
      <Card className="bg-slate-900 border-slate-700">
        <CardHeader>
          <CardTitle className="text-white text-lg flex items-center">
            <QrCode className="w-5 h-5 mr-2" />
            UPI & Razorpay Donation
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Donation Cap Info */}
          <div className="bg-slate-800 p-3 rounded-lg">
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-300">Campaign Progress:</span>
              <span className="text-white font-medium">
                ₹{raisedAmount.toLocaleString()} / ₹{targetAmount.toLocaleString()}
              </span>
            </div>
            <div className="flex items-center justify-between text-sm mt-1">
              <span className="text-slate-300">Remaining:</span>
              <span className="text-green-400 font-medium">
                ₹{remainingAmount.toLocaleString()}
              </span>
            </div>
          </div>

          {/* Amount Input */}
          <div className="space-y-2">
            <Label className="text-white">Donation Amount (INR)</Label>
            <div className="flex space-x-2">
              <Input
                type="number"
                min="1"
                max={remainingAmount}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="1000"
                className="bg-slate-800 border-slate-600 text-white placeholder-slate-400"
              />
              <Button
                type="button"
                variant="outline"
                onClick={setMaxDonation}
                className="px-3 bg-slate-800 border-slate-600 text-white hover:bg-slate-700"
              >
                Max
              </Button>
            </div>
            
            {exceedsCap && (
              <div className="text-red-400 text-xs">
                Exceeds remaining campaign amount
              </div>
            )}
          </div>

          {/* Student UPI Info */}
          {studentUpiId && (
            <div className="bg-slate-800 p-3 rounded-lg">
              <div className="text-sm text-slate-300 mb-2">Student UPI ID:</div>
              <div className="text-white font-mono text-sm">{studentUpiId}</div>
            </div>
          )}

          {/* QR Code Display */}
          {studentQrCodeUrl && (
            <div className="bg-slate-800 p-3 rounded-lg text-center">
              <div className="text-sm text-slate-300 mb-2">Scan QR Code to Pay:</div>
              <img 
                src={studentQrCodeUrl} 
                alt="UPI QR Code" 
                className="mx-auto w-32 h-32 bg-white p-2 rounded"
              />
            </div>
          )}

          {/* Razorpay Payment */}
          <Button
            onClick={handleRazorpayDonation}
            disabled={processingRazorpay || !amount || donationAmount <= 0 || exceedsCap || !razorpayKey}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white"
          >
            {processingRazorpay ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Processing...
              </>
            ) : !razorpayKey ? (
              <>
                <CreditCard className="w-4 h-4 mr-2" />
                Razorpay Loading...
              </>
            ) : (
              <>
                <CreditCard className="w-4 h-4 mr-2" />
                Pay ₹{amount || '0'} via Razorpay
              </>
            )}
          </Button>

          {/* Payment Info */}
          <div className="text-xs text-slate-400 space-y-1">
            <div>• Razorpay: Cards, UPI, Net Banking, Wallets</div>
            <div>• Platform fee: 0.1% on successful donations</div>
            <div>• Donation caps enforced automatically</div>
          </div>
        </CardContent>
      </Card>

      {/* Receipt Display */}
      {showReceipt && receiptData && (
        <DonationReceipt 
          receiptData={receiptData}
          onDownload={() => setShowReceipt(false)}
        />
      )}
    </div>
  );
};

export default UPIDonation;
