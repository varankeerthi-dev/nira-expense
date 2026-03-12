import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import type { RealtimePostgresChangesPayload } from "@supabase/supabase-js";

export interface Transaction {
  id: string;
  title: string;
  amount: number;
  type: string; // "expense" | "income"
  category: string | null;
  date: string;
  notes: string | null;
  bill_url: string | null;
  project_id: string | null;
  user_id: string;
  created_at: string;
  updated_at: string;
  // Joined
  project_name?: string | null;
  project_emoji?: string | null;
  added_by?: string | null;
}

export function useRealtimeTransactions(month?: Date) {
  const { user } = useAuth();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchTransactions = useCallback(async () => {
    if (!user) {
      setTransactions([]);
      setLoading(false);
      return;
    }

    let query = supabase
      .from("transactions")
      .select("*")
      .order("date", { ascending: false })
      .order("created_at", { ascending: false });

    // Filter by month if provided
    if (month) {
      const y = month.getFullYear();
      const m = month.getMonth();
      const startDate = new Date(y, m, 1).toISOString().slice(0, 10);
      const endDate = new Date(y, m + 1, 0).toISOString().slice(0, 10);
      query = query.gte("date", startDate).lte("date", endDate);
    }

    const { data, error } = await query;

    if (error) {
      console.error("Error fetching transactions:", error);
      setLoading(false);
      return;
    }

    // Enrich with project names and user display names
    const txns = data || [];
    const projectIds = [...new Set(txns.map((t) => t.project_id).filter(Boolean))] as string[];
    const userIds = [...new Set(txns.map((t) => t.user_id))] as string[];

    const [projectsRes, profilesRes] = await Promise.all([
      projectIds.length > 0
        ? supabase.from("user_projects").select("id, name, emoji").in("id", projectIds)
        : { data: [] },
      userIds.length > 0
        ? supabase.from("profiles").select("user_id, display_name, email").in("user_id", userIds)
        : { data: [] },
    ]);

    const projectMap = new Map((projectsRes.data || []).map((p) => [p.id, p]));
    const profileMap = new Map((profilesRes.data || []).map((p) => [p.user_id, p]));

    const enriched: Transaction[] = txns.map((t) => {
      const proj = projectMap.get(t.project_id!);
      const profile = profileMap.get(t.user_id);
      return {
        ...t,
        project_name: proj?.name || null,
        project_emoji: proj?.emoji || null,
        added_by: t.user_id === user.id ? "You" : (profile?.display_name || profile?.email?.split("@")[0] || null),
      };
    });

    setTransactions(enriched);
    setLoading(false);
  }, [user, month?.getFullYear(), month?.getMonth()]);

  useEffect(() => {
    fetchTransactions();
  }, [fetchTransactions]);

  // Realtime subscription
  useEffect(() => {
    if (!user) return;

    const channel = supabase
      .channel("transactions-realtime")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "transactions" },
        (_payload: RealtimePostgresChangesPayload<Record<string, unknown>>) => {
          // Refetch on any change for simplicity & correctness
          fetchTransactions();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, fetchTransactions]);

  const expenses = transactions.filter((t) => t.type === "expense");
  const incomes = transactions.filter((t) => t.type === "income");
  const totalExpense = expenses.reduce((s, t) => s + t.amount, 0);
  const totalIncome = incomes.reduce((s, t) => s + t.amount, 0);

  const updateTransactionLocally = (id: string, updates: Partial<Transaction>) => {
    setTransactions((prev) =>
      prev.map((t) => (t.id === id ? { ...t, ...updates } : t))
    );
  };

  return { transactions, expenses, incomes, totalExpense, totalIncome, loading, refetch: fetchTransactions, updateTransactionLocally };
}
