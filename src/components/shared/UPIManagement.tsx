import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { QrCode, Upload, Save, Eye, EyeOff } from 'lucide-react';
import ImageUpload from './ImageUpload';

interface UPIManagementProps {
  currentUpiId?: string;
  currentQrCodeUrl?: string;
  onSave: (upiId: string, qrCodeUrl?: string) => void;
}

const UPIManagement: React.FC<UPIManagementProps> = ({
  currentUpiId = '',
  currentQrCodeUrl = '',
  onSave
}) => {
  const [upiId, setUpiId] = useState(currentUpiId);
  const [qrCodeUrl, setQrCodeUrl] = useState(currentQrCodeUrl);
  const [showPreview, setShowPreview] = useState(false);
  const [saving, setSaving] = useState(false);
  
  const { toast } = useToast();

  // Validate UPI ID format
  const isValidUpiId = (id: string) => {
    const upiRegex = /^[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+$/;
    return upiRegex.test(id);
  };

  const generateQRCode = () => {
    if (!upiId || !isValidUpiId(upiId)) {
      toast({
        title: 'Invalid UPI ID',
        description: 'Please enter a valid UPI ID to generate QR code',
        variant: 'destructive',
      });
      return;
    }

    // Generate UPI QR code URL using a QR code service
    const upiString = `upi://pay?pa=${upiId}&pn=Student&cu=INR`;
    const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(upiString)}`;
    
    setQrCodeUrl(qrUrl);
    setShowPreview(true);
    
    toast({
      title: 'QR Code generated',
      description: 'UPI QR code has been generated successfully',
    });
  };

  const handleSave = async () => {
    if (!upiId) {
      toast({
        title: 'UPI ID required',
        description: 'Please enter your UPI ID',
        variant: 'destructive',
      });
      return;
    }

    if (!isValidUpiId(upiId)) {
      toast({
        title: 'Invalid UPI ID',
        description: 'Please enter a valid UPI ID (e.g., username@upi)',
        variant: 'destructive',
      });
      return;
    }

    setSaving(true);
    
    try {
      await onSave(upiId, qrCodeUrl);
      
      toast({
        title: 'UPI details saved',
        description: 'Your UPI payment details have been saved successfully',
      });
    } catch (error) {
      toast({
        title: 'Save failed',
        description: 'Failed to save UPI details. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center">
          <QrCode className="w-5 h-5 mr-2" />
          UPI Payment Setup
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* UPI ID Input */}
        <div className="space-y-2">
          <Label htmlFor="upi-id">UPI ID</Label>
          <Input
            id="upi-id"
            type="text"
            value={upiId}
            onChange={(e) => setUpiId(e.target.value)}
            placeholder="yourname@paytm"
            className="font-mono"
          />
          <div className="text-xs text-gray-500">
            Enter your UPI ID (e.g., username@paytm, username@googlepay)
          </div>
          {upiId && !isValidUpiId(upiId) && (
            <div className="text-xs text-red-500">
              Invalid UPI ID format
            </div>
          )}
        </div>

        {/* QR Code Generation */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <Label>UPI QR Code</Label>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={generateQRCode}
              disabled={!upiId || !isValidUpiId(upiId)}
            >
              <QrCode className="w-4 h-4 mr-2" />
              Generate QR
            </Button>
          </div>

          {/* Manual QR Upload */}
          <div className="space-y-2">
            <Label>Or Upload Custom QR Code</Label>
            <ImageUpload
              currentImage={qrCodeUrl}
              onImageUpload={setQrCodeUrl}
            />
            <div className="text-xs text-gray-500">
              Upload your own UPI QR code image (PNG, JPG)
            </div>
          </div>
        </div>

        {/* QR Code Preview */}
        {qrCodeUrl && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>QR Code Preview</Label>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setShowPreview(!showPreview)}
              >
                {showPreview ? (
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
            
            {showPreview && (
              <div className="bg-gray-50 p-4 rounded-lg text-center">
                <img 
                  src={qrCodeUrl} 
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

        {/* Save Button */}
        <Button
          onClick={handleSave}
          disabled={saving || !upiId || !isValidUpiId(upiId)}
          className="w-full"
        >
          {saving ? (
            <>
              <Upload className="w-4 h-4 mr-2 animate-spin" />
              Saving...
            </>
          ) : (
            <>
              <Save className="w-4 h-4 mr-2" />
              Save UPI Details
            </>
          )}
        </Button>

        {/* Usage Info */}
        <div className="bg-blue-50 p-3 rounded-lg">
          <div className="text-sm font-medium text-blue-800 mb-1">
            How UPI donations work:
          </div>
          <ul className="text-xs text-blue-600 space-y-1">
            <li>• Donors can pay directly to your UPI ID</li>
            <li>• QR code enables quick mobile payments</li>
            <li>• Both manual and Razorpay integration supported</li>
            <li>• No additional fees for direct UPI payments</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
};

export default UPIManagement;
