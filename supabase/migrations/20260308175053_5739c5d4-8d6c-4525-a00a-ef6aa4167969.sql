
CREATE OR REPLACE FUNCTION public.get_project_by_invite_code(_invite_code text)
RETURNS TABLE(project_id uuid, project_name text, project_emoji text, expired boolean, already_accepted boolean)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT 
    p.id AS project_id,
    p.name AS project_name,
    p.emoji AS project_emoji,
    (i.expires_at < now()) AS expired,
    (i.accepted_at IS NOT NULL) AS already_accepted
  FROM public.project_invites i
  JOIN public.user_projects p ON p.id = i.project_id
  WHERE i.invite_code = _invite_code
  LIMIT 1;
$$;
