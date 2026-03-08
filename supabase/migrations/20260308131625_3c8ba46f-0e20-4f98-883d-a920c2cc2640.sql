
-- Create backups table to track backup metadata
CREATE TABLE public.backups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  backup_type text NOT NULL DEFAULT 'manual', -- 'manual' or 'automatic'
  storage_path text, -- path in Supabase storage
  google_drive_file_id text, -- Google Drive file ID if synced
  size_bytes bigint,
  status text NOT NULL DEFAULT 'pending', -- 'pending', 'completed', 'failed'
  created_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz,
  notes text
);

ALTER TABLE public.backups ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own backups" ON public.backups
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create own backups" ON public.backups
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own backups" ON public.backups
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own backups" ON public.backups
  FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

-- Create storage bucket for backups
INSERT INTO storage.buckets (id, name, public) VALUES ('backups', 'backups', false);

-- Storage RLS: users can only access their own backup files
CREATE POLICY "Users can upload own backups" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'backups' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "Users can read own backups" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'backups' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "Users can delete own backups" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'backups' AND (storage.foldername(name))[1] = auth.uid()::text);

-- Add last_backup_device column to profiles to detect new devices
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS last_device_id text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS last_backup_at timestamptz;
