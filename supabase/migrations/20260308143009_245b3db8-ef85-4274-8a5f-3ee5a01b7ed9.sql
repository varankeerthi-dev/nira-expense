
-- Tighten the UPDATE policy: only allow accepting non-expired, non-accepted invites
DROP POLICY IF EXISTS "Authenticated users can accept invites" ON public.project_invites;

CREATE POLICY "Authenticated users can accept invites"
  ON public.project_invites FOR UPDATE
  TO authenticated
  USING (accepted_at IS NULL AND expires_at > now())
  WITH CHECK (accepted_at IS NOT NULL);
