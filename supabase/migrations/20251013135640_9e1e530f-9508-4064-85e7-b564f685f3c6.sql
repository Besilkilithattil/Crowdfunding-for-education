-- Create campaigns table
CREATE TABLE IF NOT EXISTS public.campaigns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  title text NOT NULL,
  description text NOT NULL,
  student_name text NOT NULL,
  college text NOT NULL,
  course text,
  year text,
  goal_amount numeric NOT NULL,
  raised_amount numeric DEFAULT 0,
  currency text DEFAULT 'INR',
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'verified', 'rejected', 'funded', 'closed')),
  student_wallet_address text,
  upi_id text,
  campaign_image_url text,
  documents jsonb DEFAULT '[]'::jsonb,
  expire_at timestamp with time zone,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now()
);

-- Create donations table
CREATE TABLE IF NOT EXISTS public.donations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid REFERENCES public.campaigns(id) ON DELETE CASCADE NOT NULL,
  donor_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  donor_name text NOT NULL,
  donor_email text NOT NULL,
  amount numeric NOT NULL,
  currency text NOT NULL,
  payment_method text NOT NULL CHECK (payment_method IN ('crypto', 'upi', 'razorpay')),
  crypto_currency text,
  conversion_rate numeric,
  amount_in_inr numeric NOT NULL,
  transaction_hash text,
  razorpay_payment_id text,
  razorpay_order_id text,
  donor_wallet_address text,
  message text,
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'failed')),
  created_at timestamp with time zone DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.donations ENABLE ROW LEVEL SECURITY;

-- Campaigns policies
CREATE POLICY "Anyone can view verified campaigns"
  ON public.campaigns FOR SELECT
  USING (status = 'verified' OR status = 'funded');

CREATE POLICY "Students can view own campaigns"
  ON public.campaigns FOR SELECT
  USING (auth.uid() = student_id);

CREATE POLICY "Admins can view all campaigns"
  ON public.campaigns FOR SELECT
  USING (public.has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Students can create campaigns"
  ON public.campaigns FOR INSERT
  WITH CHECK (auth.uid() = student_id);

CREATE POLICY "Students can update own campaigns"
  ON public.campaigns FOR UPDATE
  USING (auth.uid() = student_id);

CREATE POLICY "Admins can update all campaigns"
  ON public.campaigns FOR UPDATE
  USING (public.has_role(auth.uid(), 'admin'::app_role));

-- Donations policies
CREATE POLICY "Donors can view own donations"
  ON public.donations FOR SELECT
  USING (auth.uid() = donor_id);

CREATE POLICY "Students can view donations to their campaigns"
  ON public.donations FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.campaigns
      WHERE campaigns.id = donations.campaign_id
      AND campaigns.student_id = auth.uid()
    )
  );

CREATE POLICY "Admins can view all donations"
  ON public.donations FOR SELECT
  USING (public.has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Anyone can insert donations"
  ON public.donations FOR INSERT
  WITH CHECK (true);

-- Create trigger for updated_at
CREATE TRIGGER update_campaigns_updated_at
  BEFORE UPDATE ON public.campaigns
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- Create function to update campaign raised amount
CREATE OR REPLACE FUNCTION public.update_campaign_raised_amount()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.status = 'completed' THEN
    UPDATE public.campaigns
    SET raised_amount = raised_amount + NEW.amount_in_inr
    WHERE id = NEW.campaign_id;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER update_raised_amount_on_donation
  AFTER INSERT OR UPDATE ON public.donations
  FOR EACH ROW
  EXECUTE FUNCTION public.update_campaign_raised_amount();

-- Create RPC function for updating campaign status (for admins)
CREATE OR REPLACE FUNCTION public.update_campaign_status(
  campaign_id uuid,
  new_status text,
  admin_notes text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin'::app_role) THEN
    RAISE EXCEPTION 'Only admins can update campaign status';
  END IF;

  UPDATE public.campaigns
  SET status = new_status,
      updated_at = now()
  WHERE id = campaign_id;
END;
$$;