
import React, { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { Wallet, QrCode, Copy, Save, Eye, EyeOff } from 'lucide-react';
import ImageUpload from './ImageUpload';

interface PaymentMethodsManagementProps {
  currentUpiId?: string;
  currentUpiQrUrl?: string;
  onSave: (data: {
    upiId?: string;
    upiQrUrl?: string;
  }) => void;
}

const PaymentMethodsManagement: React.FC<PaymentMethodsManagementProps> = ({
  currentUpiId = '',
  currentUpiQrUrl = '',
  onSave
}) => {
  // UPI states
  const [upiId, setUpiId] = useState(currentUpiId);
  const [upiQrUrl, setUpiQrUrl] = useState(currentUpiQrUrl);
  const [showUpiPreview, setShowUpiPreview] = useState(false);

  const [saving, setSaving] = useState(false);
  const { toast } = useToast();

  // Validate UPI ID format
  const isValidUpiId = (id: string) => {
    const upiRegex = /^[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+$/;
    return upiRegex.test(id);
  };

  // Generate UPI QR code
  const generateUpiQR = () => {
    if (!upiId || !isValidUpiId(upiId)) {
      toast({
        title: 'Invalid UPI ID',
        description: 'Please enter a valid UPI ID',
        variant: 'destructive',
      });
      return;
    }

    // Generate UPI payment QR code URL
    const upiString = `upi://pay?pa=${upiId}&pn=Student&cu=INR`;
    const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(upiString)}`;
    
    setUpiQrUrl(qrUrl);
    setShowUpiPreview(true);
    
    toast({
      title: 'UPI QR generated',
      description: 'UPI payment QR code has been generated',
    });
  };

  // Copy to clipboard
  const copyToClipboard = (text: string, type: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: 'Copied!',
      description: `${type} copied to clipboard`,
    });
  };

  const handleSave = async () => {
    if (!upiId && !upiQrUrl) {
      toast({
        title: 'UPI payment required',
        description: 'Please provide either UPI ID or QR code',
        variant: 'destructive',
      });
      return;
    }

    setSaving(true);
    
    try {
      const data = {
        upiId: upiId || undefined,
        upiQrUrl: upiQrUrl || undefined,
      };

      await onSave(data);
      
      toast({
        title: 'UPI payment method saved',
        description: 'Your UPI payment method has been saved successfully',
      });
    } catch (error) {
      toast({
        title: 'Save failed',
        description: 'Failed to save payment method. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>UPI Payment Method</CardTitle>
        <p className="text-sm text-muted-foreground">
          Set up your UPI payment method. Provide either UPI ID or QR code (not both required).
        </p>
      </CardHeader>
      <CardContent>
        <div className="space-y-6 mt-6">
            {/* UPI ID Input */}
            <div className="space-y-2">
              <Label htmlFor="upi-id">UPI ID</Label>
              <div className="flex space-x-2">
                <Input
                  id="upi-id"
                  type="text"
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  placeholder="yourname@paytm"
                  className="font-mono"
                />
                {upiId && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => copyToClipboard(upiId, 'UPI ID')}
                  >
                    <Copy className="w-4 h-4" />
                  </Button>
                )}
              </div>
              <div className="text-xs text-gray-500">
                Enter your UPI ID (e.g., username@paytm, username@googlepay)
              </div>
              {upiId && !isValidUpiId(upiId) && (
                <div className="text-xs text-red-500">
                  Invalid UPI ID format
                </div>
              )}
            </div>

            {/* UPI QR Code Generation/Upload */}
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>UPI QR Code (Optional)</Label>
                <div className="text-xs text-muted-foreground mb-2">
                  You can either generate a QR from your UPI ID above, or upload your own QR code
                </div>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={generateUpiQR}
                    disabled={!upiId || !isValidUpiId(upiId)}
                    className="flex-1"
                  >
                    <QrCode className="w-4 h-4 mr-2" />
                    Generate from UPI ID
                  </Button>
                </div>
              </div>

              {/* Manual UPI QR Upload */}
              <div className="space-y-2">
                <Label>Or Upload Your Own QR Code</Label>
                <ImageUpload
                  currentImage={upiQrUrl}
                  onImageUpload={setUpiQrUrl}
                />
                <div className="text-xs text-muted-foreground">
                  If you have a custom UPI QR code, upload it here (PNG, JPG)
                </div>
              </div>
            </div>

            {/* UPI QR Preview */}
            {upiQrUrl && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label>UPI QR Preview</Label>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowUpiPreview(!showUpiPreview)}
                  >
                    {showUpiPreview ? (
                      <>
                        <EyeOff className="w-4 h-4 mr-2" />
                        Hide
                      </>
                    ) : (
                      <>
                        <Eye className="w-4 h-4 mr-2" />
                        Show
                      </>
                    )}
                  </Button>
                </div>
                
                {showUpiPreview && (
                  <div className="bg-gray-50 p-4 rounded-lg text-center">
                    <img 
                      src={upiQrUrl} 
                      alt="UPI QR Code" 
                      className="mx-auto w-40 h-40 border rounded"
                    />
                    <div className="text-xs text-gray-500 mt-2">
                      Donors can scan this QR code to pay via UPI
                    </div>
                  </div>
                )}
              </div>
            )}
        </div>

        {/* Save Button */}
        <div className="mt-6">
          <Button
            onClick={handleSave}
            disabled={saving || (!upiId && !upiQrUrl)}
            className="w-full"
          >
            {saving ? (
              <>
                <Save className="w-4 h-4 mr-2 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save className="w-4 h-4 mr-2" />
                Save UPI Payment Method
              </>
            )}
          </Button>
        </div>

        {/* Info Section */}
        <div className="mt-6 space-y-4">
          <div className="bg-blue-50 dark:bg-blue-900/20 p-3 rounded-lg">
            <div className="text-sm font-medium text-blue-800 dark:text-blue-200 mb-1">
              💡 About MetaMask Wallet:
            </div>
            <div className="text-xs text-blue-600 dark:text-blue-300">
              Your MetaMask wallet will be connected when you submit the campaign. Donors can donate crypto directly to your wallet address.
            </div>
          </div>

          <div className="bg-green-50 dark:bg-green-900/20 p-3 rounded-lg">
            <div className="text-sm font-medium text-green-800 dark:text-green-200 mb-1">
              ✅ UPI Payment Benefits:
            </div>
            <ul className="text-xs text-green-600 dark:text-green-300 space-y-1">
              <li>• Direct UPI payments to your ID</li>
              <li>• Instant INR transfers</li>
              <li>• QR code enables quick mobile payments</li>
              <li>• Platform fee: 0.1% on successful donations</li>
            </ul>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default PaymentMethodsManagement;
