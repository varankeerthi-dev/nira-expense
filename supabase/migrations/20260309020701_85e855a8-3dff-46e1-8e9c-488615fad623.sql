-- Create a function to auto-join users to projects based on invited_email
CREATE OR REPLACE FUNCTION public.auto_join_invited_projects()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Find all pending invites for this user's email
  INSERT INTO public.project_members (project_id, user_id, role, invited_by)
  SELECT 
    pi.project_id,
    NEW.id,
    'member'::project_role,
    pi.invited_by
  FROM public.project_invites pi
  WHERE pi.invited_email = NEW.email
    AND pi.accepted_at IS NULL
    AND pi.expires_at > now();
  
  -- Mark those invites as accepted
  UPDATE public.project_invites
  SET accepted_at = now()
  WHERE invited_email = NEW.email
    AND accepted_at IS NULL
    AND expires_at > now();
  
  RETURN NEW;
END;
$$;

-- Create trigger to run after new user signup
DROP TRIGGER IF EXISTS on_auth_user_created_auto_join ON auth.users;
CREATE TRIGGER on_auth_user_created_auto_join
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.auto_join_invited_projects();