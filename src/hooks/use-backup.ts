import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

export function useBackups() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["backups", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("backups" as any)
        .select("*")
        .eq("user_id", user!.id)
        .eq("status", "completed")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as any[];
    },
    enabled: !!user,
  });
}

export function useLatestBackup() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["latest-backup", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("backups" as any)
        .select("*")
        .eq("user_id", user!.id)
        .eq("status", "completed")
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (error) throw error;
      return data as any | null;
    },
    enabled: !!user,
  });
}

export function useCreateBackup() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (backupType: "manual" | "automatic" = "manual") => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error("Not authenticated");

      const res = await supabase.functions.invoke("create-backup", {
        body: { backup_type: backupType },
      });

      if (res.error) throw res.error;
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["backups"] });
      queryClient.invalidateQueries({ queryKey: ["latest-backup"] });
      toast.success("Backup created successfully!");
    },
    onError: (err: any) => {
      toast.error(`Backup failed: ${err.message}`);
    },
  });
}

export function useRestoreBackup() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (backupId: string) => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error("Not authenticated");

      const res = await supabase.functions.invoke("restore-backup", {
        body: { backup_id: backupId },
      });

      if (res.error) throw res.error;
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries();
      toast.success("Data restored successfully!");
    },
    onError: (err: any) => {
      toast.error(`Restore failed: ${err.message}`);
    },
  });
}
