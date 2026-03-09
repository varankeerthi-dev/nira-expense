
-- Add trial_expires_at column to profiles
ALTER TABLE public.profiles
ADD COLUMN trial_expires_at timestamp with time zone DEFAULT (now() + interval '3 months');

-- Set existing approved users to have no expiry (null = unlimited)
UPDATE public.profiles SET trial_expires_at = NULL WHERE is_approved = true;

-- Set existing non-approved users to 3 months from now
UPDATE public.profiles SET trial_expires_at = (now() + interval '3 months') WHERE is_approved = false;

-- Update default for is_approved to true (auto-approve new signups)
ALTER TABLE public.profiles ALTER COLUMN is_approved SET DEFAULT true;

-- Update handle_new_user to set trial_expires_at
CREATE OR REPLACE FUNCTION public.handle_new_user()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  INSERT INTO public.profiles (user_id, display_name, avatar_url, email, is_approved, trial_expires_at)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', NEW.raw_user_meta_data ->> 'name', ''),
    COALESCE(NEW.raw_user_meta_data ->> 'avatar_url', NEW.raw_user_meta_data ->> 'picture', ''),
    NEW.email,
    true,
    now() + interval '3 months'
  );
  RETURN NEW;
END;
$function$;
