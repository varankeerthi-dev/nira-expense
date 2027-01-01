DROP POLICY IF EXISTS "Anyone can read invite by code" ON public.project_invites;

CREATE POLICY "Users can view relevant project invites"
  ON public.project_invites
  FOR SELECT
  TO authenticated
  USING (
    invited_by = (SELECT auth.uid())
    OR lower(invited_email) = lower((SELECT auth.jwt() ->> 'email'))
    OR (SELECT public.is_project_admin_or_owner((SELECT auth.uid()), project_id))
  );

CREATE OR REPLACE FUNCTION public.get_invite_acceptance_details(_invite_code text)
RETURNS TABLE(invite_id uuid, invited_by uuid)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT i.id, i.invited_by
  FROM public.project_invites AS i
  WHERE i.invite_code = _invite_code
    AND (SELECT auth.uid()) IS NOT NULL
  LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public.get_invite_acceptance_details(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_invite_acceptance_details(text) TO authenticated;