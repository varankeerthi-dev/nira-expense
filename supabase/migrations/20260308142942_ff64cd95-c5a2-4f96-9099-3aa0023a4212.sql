
-- Allow anyone authenticated to read an invite by its code (for joining)
CREATE POLICY "Anyone can read invite by code"
  ON public.project_invites FOR SELECT
  TO authenticated
  USING (true);

-- Drop the old restrictive SELECT policy
DROP POLICY IF EXISTS "Members can view invites" ON public.project_invites;

-- Allow authenticated users to update invites (mark as accepted)
CREATE POLICY "Authenticated users can accept invites"
  ON public.project_invites FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Allow users to join a project themselves (self-insert as member)
CREATE POLICY "Users can join via invite"
  ON public.project_members FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id AND role = 'member'::project_role);
