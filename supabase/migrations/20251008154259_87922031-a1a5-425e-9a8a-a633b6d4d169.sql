-- Create enum for user roles
CREATE TYPE public.app_role AS ENUM ('admin', 'student', 'donor');

-- Create user_roles table for secure role management
CREATE TABLE public.user_roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    role app_role NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    UNIQUE (user_id, role)
);

-- Enable RLS on user_roles
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- Create security definer function to check roles
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  )
$$;

-- RLS policy for user_roles
CREATE POLICY "Users can view their own roles"
ON public.user_roles
FOR SELECT
USING (user_id = auth.uid());

CREATE POLICY "Users can insert their own roles on signup"
ON public.user_roles
FOR INSERT
WITH CHECK (user_id = auth.uid());

-- Add missing fields to campaigns table
ALTER TABLE public.campaigns
ADD COLUMN IF NOT EXISTS student_name TEXT,
ADD COLUMN IF NOT EXISTS college TEXT,
ADD COLUMN IF NOT EXISTS image_url TEXT,
ADD COLUMN IF NOT EXISTS upi_id TEXT,
ADD COLUMN IF NOT EXISTS upi_qr_code TEXT;

-- Update the handle_new_user function to work with user_roles
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Insert profile
  INSERT INTO public.profiles (user_id, email, full_name)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', NEW.email)
  );
  
  -- Insert default role as student
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'student');
  
  RETURN NEW;
END;
$$;

-- Update RLS policies to use has_role function
DROP POLICY IF EXISTS "Students can create campaigns" ON public.campaigns;
CREATE POLICY "Students can create campaigns"
ON public.campaigns
FOR INSERT
WITH CHECK (
  student_id IN (
    SELECT id FROM profiles WHERE user_id = auth.uid()
  ) AND public.has_role(auth.uid(), 'student')
);

DROP POLICY IF EXISTS "Students can update their own campaigns" ON public.campaigns;
CREATE POLICY "Students can update their own campaigns"
ON public.campaigns
FOR UPDATE
USING (
  (student_id IN (SELECT id FROM profiles WHERE user_id = auth.uid()))
  OR public.has_role(auth.uid(), 'admin')
);

DROP POLICY IF EXISTS "Anyone can view verified campaigns" ON public.campaigns;
CREATE POLICY "Anyone can view campaigns based on status and role"
ON public.campaigns
FOR SELECT
USING (
  (status IN ('verified', 'funded', 'closed'))
  OR public.has_role(auth.uid(), 'admin')
  OR (student_id IN (SELECT id FROM profiles WHERE user_id = auth.uid()))
);

-- Update the update_campaign_status function to use has_role
CREATE OR REPLACE FUNCTION public.update_campaign_status(
  campaign_id UUID,
  new_status TEXT,
  admin_notes TEXT DEFAULT NULL,
  rejection_reason TEXT DEFAULT NULL
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    campaign_record RECORD;
    student_user_id UUID;
    notification_title TEXT;
    notification_message TEXT;
BEGIN
    -- Check if user is admin using has_role
    IF NOT public.has_role(auth.uid(), 'admin') THEN
        RAISE EXCEPTION 'Only admins can update campaign status';
    END IF;
    
    -- Get campaign details
    SELECT * INTO campaign_record 
    FROM public.campaigns 
    WHERE id = campaign_id;
    
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Campaign not found';
    END IF;
    
    -- Get student user_id
    SELECT user_id INTO student_user_id 
    FROM public.profiles 
    WHERE id = campaign_record.student_id;
    
    -- Update campaign
    UPDATE public.campaigns 
    SET 
        status = new_status,
        verification_notes = COALESCE(admin_notes, verification_notes),
        verified_by = CASE WHEN new_status = 'verified' THEN auth.uid() ELSE verified_by END,
        verified_at = CASE WHEN new_status = 'verified' THEN now() ELSE verified_at END,
        rejection_reason = CASE WHEN new_status = 'rejected' THEN rejection_reason ELSE NULL END,
        updated_at = now()
    WHERE id = campaign_id;
    
    -- Prepare notification
    IF new_status = 'verified' THEN
        notification_title := 'Campaign Approved! 🎉';
        notification_message := 'Your campaign "' || campaign_record.title || '" has been approved and is now live for donations.';
    ELSIF new_status = 'rejected' THEN
        notification_title := 'Campaign Needs Updates';
        notification_message := 'Your campaign "' || campaign_record.title || '" requires some updates. Reason: ' || COALESCE(rejection_reason, 'Please check the requirements and resubmit.');
    END IF;
    
    -- Send notification to student
    IF notification_title IS NOT NULL THEN
        PERFORM public.send_notification(
            student_user_id,
            notification_title,
            notification_message,
            CASE WHEN new_status = 'verified' THEN 'success' ELSE 'warning' END
        );
    END IF;
    
    RETURN TRUE;
END;
$$;