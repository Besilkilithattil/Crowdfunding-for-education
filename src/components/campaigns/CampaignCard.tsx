
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Campaign } from '@/services/campaignService';

interface CampaignCardProps {
  campaign: Campaign;
}

const CampaignCard: React.FC<CampaignCardProps> = ({ campaign }) => {
  const navigate = useNavigate();
  
  // Calculate funding progress percentage
  const progressPercentage = Math.min(
    Math.round((campaign.raisedAmount / campaign.targetAmount) * 100),
    100
  );
  
  // Format currency
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(amount);
  };
  
  // Calculate days remaining and check if expired
  const daysRemaining = Math.ceil(
    (new Date(campaign.endDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)
  );
  const isExpired = daysRemaining <= 0;
  
  return (
    <Card className="overflow-hidden card-hover">
      <div className="h-48 bg-gray-200 overflow-hidden">
        <img 
          src={campaign.imageUrl || '/placeholder.svg'} 
          alt={campaign.title}
          className="w-full h-full object-cover"
        />
      </div>
      <CardHeader className="pb-2">
        <CardTitle className="text-lg line-clamp-2">{campaign.title}</CardTitle>
        <div className="text-sm text-gray-500">
          {campaign.studentName} • {campaign.instituteName}
        </div>
      </CardHeader>
      <CardContent className="space-y-3 pb-4">
        <div className="text-sm line-clamp-2 text-gray-600 mb-2">
          {campaign.description}
        </div>
        
        <div className="space-y-1">
          <div className="flex justify-between text-sm">
            <span>{formatCurrency(campaign.raisedAmount)}</span>
            <span className="text-gray-500">
              {progressPercentage}% of {formatCurrency(campaign.targetAmount)}
            </span>
          </div>
          <Progress value={progressPercentage} className="h-2" />
        </div>
        
        <div className="flex justify-between text-sm pt-1">
          {isExpired ? (
            <span className="text-red-500 font-medium">Campaign Ended</span>
          ) : (
            <span className="text-gray-600">{daysRemaining} days remaining</span>
          )}
          <span className="text-gray-600">
            {campaign.donors.length} {campaign.donors.length === 1 ? 'donor' : 'donors'}
          </span>
        </div>
      </CardContent>
      <CardFooter className="pt-0">
        <Button
          className="w-full"
          variant={campaign.status === 'verified' && !isExpired ? "default" : "outline"}
          disabled={campaign.status !== 'verified' || isExpired}
          onClick={() => navigate(`/campaigns/${campaign.id}`)}
        >
          {isExpired ? 'Campaign Ended' : campaign.status === 'verified' ? 'Donate Now' : 'View Details'}
        </Button>
      </CardFooter>
    </Card>
  );
};

export default CampaignCard;
