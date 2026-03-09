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

export function useLocalBackup() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const downloadBackup = async () => {
    if (!user) throw new Error("Not authenticated");

    const [transactionsRes, notesRes, projectsRes, profileRes, savingsRes, emisRes] = await Promise.all([
      supabase.from("transactions").select("*").eq("user_id", user.id),
      supabase.from("notes").select("*").eq("user_id", user.id),
      supabase.from("user_projects").select("*").eq("user_id", user.id),
      supabase.from("profiles").select("*").eq("user_id", user.id).single(),
      supabase.from("user_savings").select("*").eq("user_id", user.id),
      supabase.from("user_emis").select("*").eq("user_id", user.id),
    ]);

    const backupData = {
      version: 1,
      app: "nira-expense",
      created_at: new Date().toISOString(),
      user_email: user.email,
      data: {
        transactions: transactionsRes.data || [],
        notes: notesRes.data || [],
        projects: projectsRes.data || [],
        profile: profileRes.data || null,
        savings: savingsRes.data || [],
        emis: emisRes.data || [],
      },
    };

    const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `nira-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    toast.success("Backup downloaded!");
  };

  const importBackup = async (file: File) => {
    if (!user) throw new Error("Not authenticated");

    const text = await file.text();
    let backupData: any;

    try {
      backupData = JSON.parse(text);
    } catch {
      throw new Error("Invalid backup file");
    }

    if (!backupData?.app || backupData.app !== "nira-expense") {
      throw new Error("This file is not a valid Nira Expense backup");
    }

    const data = backupData.data;
    let restored = 0;

    // Restore transactions
    if (data.transactions?.length) {
      const txns = data.transactions.map((t: any) => ({
        ...t,
        user_id: user.id,
        id: undefined, // let DB generate new IDs
      }));
      for (const txn of txns) {
        delete txn.id;
        const { error } = await supabase.from("transactions").insert(txn);
        if (!error) restored++;
      }
    }

    // Restore notes
    if (data.notes?.length) {
      for (const note of data.notes) {
        const { id, ...rest } = note;
        await supabase.from("notes").insert({ ...rest, user_id: user.id });
      }
    }

    // Restore savings
    if (data.savings?.length) {
      for (const saving of data.savings) {
        const { id, ...rest } = saving;
        await supabase.from("user_savings").insert({ ...rest, user_id: user.id });
      }
    }

    // Restore EMIs
    if (data.emis?.length) {
      for (const emi of data.emis) {
        const { id, ...rest } = emi;
        await supabase.from("user_emis").insert({ ...rest, user_id: user.id });
      }
    }

    queryClient.invalidateQueries();
    toast.success(`Backup imported! ${restored} transactions restored.`);
  };

  return { downloadBackup, importBackup };
}
