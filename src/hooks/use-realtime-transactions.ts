import { useState, useEffect, useCallback } from "react";
import { format } from "date-fns";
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

interface MoveTransactionLocallyParams {
  transactionId: string;
  sourceDateKey: string;
  destinationDateKey: string;
  sourceIndex: number;
  destinationIndex: number;
  type: "expense" | "income";
}

const toDateKey = (isoDate: string) => format(new Date(isoDate), "dd-MM-yy");
const dateKeyToIso = (dateKey: string) => {
  const [dd, mm, yy] = dateKey.split("-");
  return `20${yy}-${mm}-${dd}`;
};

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

  const moveTransactionLocally = ({
    transactionId,
    destinationDateKey,
    destinationIndex,
    type,
  }: MoveTransactionLocallyParams) => {
    setTransactions((prev) => {
      const moving = prev.find((t) => t.id === transactionId);
      if (!moving) return prev;

      const next = prev.filter((t) => t.id !== transactionId);
      const nextMoving = { ...moving, date: dateKeyToIso(destinationDateKey) };

      const destinationItems = next.filter(
        (t) => t.type === type && toDateKey(t.date) === destinationDateKey
      );

      let insertAt = next.length;

      if (destinationItems.length > 0) {
        if (destinationIndex < destinationItems.length) {
          const targetId = destinationItems[destinationIndex].id;
          insertAt = next.findIndex((t) => t.id === targetId);
        } else {
          const lastId = destinationItems[destinationItems.length - 1].id;
          insertAt = next.findIndex((t) => t.id === lastId) + 1;
        }
      } else {
        const destinationIso = dateKeyToIso(destinationDateKey);
        const firstOlderSameTypeIndex = next.findIndex(
          (t) => t.type === type && t.date < destinationIso
        );

        if (firstOlderSameTypeIndex >= 0) {
          insertAt = firstOlderSameTypeIndex;
        } else {
          let lastSameTypeIndex = -1;
          for (let i = next.length - 1; i >= 0; i--) {
            if (next[i].type === type) {
              lastSameTypeIndex = i;
              break;
            }
          }
          insertAt = lastSameTypeIndex === -1 ? next.length : lastSameTypeIndex + 1;
        }
      }

      next.splice(Math.max(0, insertAt), 0, nextMoving);
      return next;
    });
  };

  return {
    transactions,
    expenses,
    incomes,
    totalExpense,
    totalIncome,
    loading,
    refetch: fetchTransactions,
    updateTransactionLocally,
    moveTransactionLocally,
  };
}
