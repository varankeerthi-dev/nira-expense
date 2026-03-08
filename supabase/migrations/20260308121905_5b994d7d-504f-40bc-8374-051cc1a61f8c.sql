
-- 1. Create project role enum
CREATE TYPE public.project_role AS ENUM ('owner', 'admin', 'member');

-- 2. Create project_members table
CREATE TABLE public.project_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.user_projects(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role project_role NOT NULL DEFAULT 'member',
  invited_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (project_id, user_id)
);

-- 3. Create project invites table
CREATE TABLE public.project_invites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.user_projects(id) ON DELETE CASCADE,
  invite_code text NOT NULL UNIQUE DEFAULT encode(gen_random_bytes(6), 'hex'),
  invited_email text,
  invited_by uuid NOT NULL REFERENCES auth.users(id),
  accepted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '7 days')
);

-- 4. Security definer function to check project membership
CREATE OR REPLACE FUNCTION public.is_project_member(_user_id uuid, _project_id uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.project_members
    WHERE user_id = _user_id AND project_id = _project_id
  )
$$;

-- 5. Security definer function to check project role
CREATE OR REPLACE FUNCTION public.has_project_role(_user_id uuid, _project_id uuid, _role project_role)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.project_members
    WHERE user_id = _user_id AND project_id = _project_id AND role = _role
  )
$$;

-- 6. Function to check if user is owner or admin of project
CREATE OR REPLACE FUNCTION public.is_project_admin_or_owner(_user_id uuid, _project_id uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.project_members
    WHERE user_id = _user_id AND project_id = _project_id AND role IN ('owner', 'admin')
  )
$$;

-- 7. Enable RLS on project_members
ALTER TABLE public.project_members ENABLE ROW LEVEL SECURITY;

-- Members can view their project's members
CREATE POLICY "Members can view project members"
ON public.project_members FOR SELECT TO authenticated
USING (is_project_member(auth.uid(), project_id));

-- Owner/admin can add members
CREATE POLICY "Admins can add members"
ON public.project_members FOR INSERT TO authenticated
WITH CHECK (is_project_admin_or_owner(auth.uid(), project_id));

-- Owner/admin can update member roles
CREATE POLICY "Admins can update members"
ON public.project_members FOR UPDATE TO authenticated
USING (is_project_admin_or_owner(auth.uid(), project_id));

-- Only owner can remove members (not admin)
CREATE POLICY "Owner can remove members"
ON public.project_members FOR DELETE TO authenticated
USING (has_project_role(auth.uid(), project_id, 'owner'));

-- 8. Enable RLS on project_invites
ALTER TABLE public.project_invites ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members can view invites"
ON public.project_invites FOR SELECT TO authenticated
USING (is_project_member(auth.uid(), project_id));

CREATE POLICY "Admins can create invites"
ON public.project_invites FOR INSERT TO authenticated
WITH CHECK (is_project_admin_or_owner(auth.uid(), project_id));

-- 9. Update user_projects policies: members can also view shared projects
CREATE POLICY "Members can view shared projects"
ON public.user_projects FOR SELECT TO authenticated
USING (is_project_member(auth.uid(), id));

-- 10. Only owner can delete projects (drop old delete policy, re-create)
DROP POLICY IF EXISTS "Users can delete own projects" ON public.user_projects;
CREATE POLICY "Only owner can delete projects"
ON public.user_projects FOR DELETE TO authenticated
USING (has_project_role(auth.uid(), id, 'owner'));

-- 11. Update transactions: members can view project transactions
CREATE POLICY "Members can view project transactions"
ON public.transactions FOR SELECT TO authenticated
USING (
  project_id IS NOT NULL AND is_project_member(auth.uid(), project_id)
);

-- Members can add transactions to shared projects
CREATE POLICY "Members can add project transactions"
ON public.transactions FOR INSERT TO authenticated
WITH CHECK (
  auth.uid() = user_id AND (
    project_id IS NULL OR is_project_member(auth.uid(), project_id)
  )
);

-- Only the creator can update their own transactions
CREATE POLICY "Users can update own project transactions"
ON public.transactions FOR UPDATE TO authenticated
USING (auth.uid() = user_id);

-- Only owner of project can delete transactions (not admin)
DROP POLICY IF EXISTS "Users can delete own transactions" ON public.transactions;
CREATE POLICY "Owner or creator can delete transactions"
ON public.transactions FOR DELETE TO authenticated
USING (
  auth.uid() = user_id OR (
    project_id IS NOT NULL AND has_project_role(auth.uid(), project_id, 'owner')
  )
);

-- 12. Auto-add project creator as owner (trigger)
CREATE OR REPLACE FUNCTION public.auto_add_project_owner()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.project_members (project_id, user_id, role)
  VALUES (NEW.id, NEW.user_id, 'owner');
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_project_created
  AFTER INSERT ON public.user_projects
  FOR EACH ROW EXECUTE FUNCTION public.auto_add_project_owner();

-- 13. Enable realtime for project_members
ALTER PUBLICATION supabase_realtime ADD TABLE public.project_members;
ALTER PUBLICATION supabase_realtime ADD TABLE public.transactions;
