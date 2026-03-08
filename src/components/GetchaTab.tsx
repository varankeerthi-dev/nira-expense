import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { HandCoins, Clock, CheckCircle2, XCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Slider } from "@/components/ui/slider";
import { toast } from "sonner";

interface LentTransaction {
  id: string;
  title: string;
  amount: number;
  category: string | null;
  date: string;
  lent_status: string;
  payment_method: string;
}

const statusConfig = {
  waiting: { label: "Waiting", icon: Clock, color: "text-amber-500" },
  received: { label: "Received", icon: CheckCircle2, color: "text-emerald-500" },
  never: { label: "Will Never", icon: XCircle, color: "text-destructive" },
};

const sliderToStatus = (val: number) => {
  if (val <= 33) return "waiting";
  if (val <= 66) return "received";
  return "never";
};

const statusToSlider = (status: string) => {
  if (status === "received") return 50;
  if (status === "never") return 100;
  return 0;
};

export function GetchaTab() {
  const { user } = useAuth();
  const [transactions, setTransactions] = useState<LentTransaction[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchLentTransactions = async () => {
    if (!user) return;
    const { data, error } = await supabase
      .from("transactions")
      .select("id, title, amount, category, date, lent_status, payment_method")
      .eq("user_id", user.id)
      .eq("type", "expense")
      .not("lent_status", "is", null)
      .order("date", { ascending: false });

    if (!error && data) {
      setTransactions(data as LentTransaction[]);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchLentTransactions();
  }, [user]);

  const handleStatusChange = async (txn: LentTransaction, sliderVal: number[]) => {
    const newStatus = sliderToStatus(sliderVal[0]);
    if (newStatus === txn.lent_status) return;

    if (newStatus === "received") {
      // Auto-add as income
      const { error: incomeError } = await supabase.from("transactions").insert({
        user_id: user!.id,
        title: `Received: ${txn.title}`,
        amount: txn.amount,
        type: "income",
        category: "refund",
        date: new Date().toISOString().split("T")[0],
        notes: `Money returned for "${txn.title}"`,
        payment_method: txn.payment_method,
      });

      if (incomeError) {
        toast.error("Failed to add income entry");
        return;
      }
      toast.success(`₹${txn.amount} added as income!`);
    }

    const { error } = await supabase
      .from("transactions")
      .update({ lent_status: newStatus })
      .eq("id", txn.id);

    if (!error) {
      setTransactions((prev) =>
        prev.map((t) => (t.id === txn.id ? { ...t, lent_status: newStatus } : t))
      );
      if (newStatus === "never") {
        toast("Marked as won't return", { icon: "😔" });
      }
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <div className="h-6 w-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (transactions.length === 0) {
    return (
      <div className="text-center py-16 text-muted-foreground">
        <HandCoins className="h-10 w-10 mx-auto mb-3 opacity-40" />
        <p className="text-sm">No lent money yet</p>
        <p className="text-xs mt-1">Add expenses with "Lent" categories to track here</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {transactions.map((txn, i) => {
        const status = statusConfig[txn.lent_status as keyof typeof statusConfig] || statusConfig.waiting;
        const StatusIcon = status.icon;

        return (
          <motion.div
            key={txn.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.04 }}
            className="glass-card rounded-xl p-4 space-y-3"
          >
            <div className="flex items-center justify-between">
              <div className="flex-1 min-w-0">
                <p className="font-medium text-sm truncate">{txn.title}</p>
                <p className="text-[10px] text-muted-foreground">
                  {txn.date} · {txn.category || "Uncategorized"} · {txn.payment_method?.toUpperCase()}
                </p>
              </div>
              <div className="text-right shrink-0 ml-3">
                <p className="font-bold text-base">₹{txn.amount}</p>
                <div className={`flex items-center gap-1 justify-end ${status.color}`}>
                  <StatusIcon className="h-3 w-3" />
                  <span className="text-[10px] font-medium">{status.label}</span>
                </div>
              </div>
            </div>

            {txn.lent_status !== "received" && (
              <div className="space-y-1.5">
                <Slider
                  value={[statusToSlider(txn.lent_status)]}
                  onValueCommit={(val) => handleStatusChange(txn, val)}
                  max={100}
                  step={50}
                  className="w-full"
                />
                <div className="flex justify-between text-[9px] text-muted-foreground px-0.5">
                  <span>⏳ Waiting</span>
                  <span>✅ Received</span>
                  <span>❌ Never</span>
                </div>
              </div>
            )}
          </motion.div>
        );
      })}
    </div>
  );
}
