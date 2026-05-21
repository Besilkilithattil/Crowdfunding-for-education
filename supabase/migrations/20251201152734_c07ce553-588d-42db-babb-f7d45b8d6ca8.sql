-- Add blockchain_campaign_id to campaigns table for smart contract integration
ALTER TABLE public.campaigns 
ADD COLUMN blockchain_campaign_id integer;

-- Add index for faster lookups
CREATE INDEX idx_campaigns_blockchain_id ON public.campaigns(blockchain_campaign_id);