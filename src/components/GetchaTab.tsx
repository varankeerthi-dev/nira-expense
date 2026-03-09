import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { HandCoins, Clock, CheckCircle2, XCircle, Heart, Percent, Calendar } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Slider } from "@/components/ui/slider";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { useCurrency } from "@/contexts/CurrencyContext";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";

interface LentTransaction {
  id: string;
  title: string;
  amount: number;
  category: string | null;
  date: string;
  lent_status: string;
  payment_method: string;
  remaining_amount?: number;
}

const statusConfig = {
  waiting: { label: "Waiting", icon: Clock, color: "text-amber-500" },
  partial: { label: "Partial", icon: Percent, color: "text-blue-500" },
  received: { label: "Received", icon: CheckCircle2, color: "text-emerald-500" },
  sponsored: { label: "Sponsored", icon: Heart, color: "text-pink-500" },
  never: { label: "Never", icon: XCircle, color: "text-destructive" },
};

const sliderToStatus = (val: number): string => {
  if (val <= 12) return "waiting";
  if (val <= 32) return "partial";
  if (val <= 52) return "received";
  if (val <= 77) return "sponsored";
  return "never";
};

const statusToSlider = (status: string): number => {
  if (status === "partial") return 25;
  if (status === "received") return 45;
  if (status === "sponsored") return 66;
  if (status === "never") return 100;
  return 0; // waiting
};

export function GetchaTab() {
  const { user } = useAuth();
  const { formatAmount } = useCurrency();
  const [transactions, setTransactions] = useState<LentTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [pendingChange, setPendingChange] = useState<{ txn: LentTransaction; newStatus: string } | null>(null);
  const [partialDialog, setPartialDialog] = useState<{ txn: LentTransaction } | null>(null);
  const [partialAmount, setPartialAmount] = useState("");
  const [partialDate, setPartialDate] = useState(new Date().toISOString().split("T")[0]);

  const fetchLentTransactions = async () => {
    if (!user) return;
    const { data, error } = await supabase
      .from("transactions")
      .select("id, title, amount, category, date, lent_status, payment_method, updated_at, notes")
      .eq("user_id", user.id)
      .eq("type", "expense")
      .not("lent_status", "is", null)
      .order("date", { ascending: false });

    if (!error && data) {
      // Parse remaining_amount from notes if partial
      const parsed = data.map((t: any) => {
        let remaining = t.amount;
        if (t.lent_status === "partial" && t.notes) {
          const match = t.notes.match(/Remaining: ([\d.]+)/);
          if (match) remaining = parseFloat(match[1]);
        }
        return { ...t, remaining_amount: remaining } as LentTransaction;
      });
      setTransactions(parsed);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchLentTransactions();
  }, [user]);

  const handleSliderCommit = (txn: LentTransaction, sliderVal: number[]) => {
    const newStatus = sliderToStatus(sliderVal[0]);
    if (newStatus === txn.lent_status) return;

    if (newStatus === "partial") {
      setPartialAmount("");
      setPartialDate(new Date().toISOString().split("T")[0]);
      setPartialDialog({ txn });
    } else {
      setPendingChange({ txn, newStatus });
    }
  };

  const confirmStatusMessages: Record<string, { title: string; desc: string }> = {
    received: { title: "Mark as Fully Received?", desc: "This will add income for the remaining amount." },
    sponsored: { title: "Mark as Sponsored?", desc: "This means you sponsored this — it'll be removed from pending." },
    never: { title: "Mark as Won't Return?", desc: "This will convert it to a regular expense (no longer tracked as lent)." },
    waiting: { title: "Move back to Waiting?", desc: "This will set it back to pending status." },
  };

  const handleConfirm = async () => {
    if (!pendingChange) return;
    const { txn, newStatus } = pendingChange;
    setPendingChange(null);

    const remainingAmount = txn.remaining_amount || txn.amount;

    if (newStatus === "received") {
      const { error: incomeError } = await supabase.from("transactions").insert({
        user_id: user!.id,
        title: `Received: ${txn.title}`,
        amount: remainingAmount,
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
      toast.success(`${formatAmount(remainingAmount)} added as income!`);
    }

    if (newStatus === "sponsored") {
      toast("Marked as sponsored 💝", { description: "Removed from pending list" });
    }

    if (newStatus === "never") {
      // Convert to regular expense - remove lent_status and change category
      const { error } = await supabase
        .from("transactions")
        .update({ lent_status: null, category: "other" })
        .eq("id", txn.id);

      if (!error) {
        setTransactions((prev) => prev.filter((t) => t.id !== txn.id));
        toast("Moved to regular expenses", { description: "No longer tracked as lent money" });
      }
      return;
    }

    const { error } = await supabase
      .from("transactions")
      .update({ lent_status: newStatus })
      .eq("id", txn.id);

    if (!error) {
      setTransactions((prev) =>
        prev.map((t) => (t.id === txn.id ? { ...t, lent_status: newStatus } : t))
      );
    }
  };

  const handlePartialConfirm = async () => {
    if (!partialDialog) return;
    const { txn } = partialDialog;
    const amount = parseFloat(partialAmount);

    if (isNaN(amount) || amount <= 0) {
      toast.error("Please enter a valid amount");
      return;
    }

    const maxAmount = txn.remaining_amount || txn.amount;
    if (amount > maxAmount) {
      toast.error(`Amount cannot exceed ${formatAmount(maxAmount)}`);
      return;
    }

    // Add income entry for partial amount
    const { error: incomeError } = await supabase.from("transactions").insert({
      user_id: user!.id,
      title: `Partial: ${txn.title}`,
      amount: amount,
      type: "income",
      category: "refund",
      date: partialDate,
      notes: `Partial payment for "${txn.title}"`,
      payment_method: txn.payment_method,
    });

    if (incomeError) {
      toast.error("Failed to add income entry");
      return;
    }

    const newRemaining = maxAmount - amount;
    const newNotes = `Remaining: ${newRemaining}`;

    // Update original transaction
    const { error } = await supabase
      .from("transactions")
      .update({ lent_status: newRemaining <= 0 ? "received" : "partial", notes: newNotes })
      .eq("id", txn.id);

    if (!error) {
      setTransactions((prev) =>
        prev.map((t) =>
          t.id === txn.id
            ? { ...t, lent_status: newRemaining <= 0 ? "received" : "partial", remaining_amount: newRemaining }
            : t
        )
      );
      toast.success(`${formatAmount(amount)} received! ${newRemaining > 0 ? `${formatAmount(newRemaining)} remaining` : "Fully paid!"}`);
    }

    setPartialDialog(null);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <div className="h-6 w-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  // Filter out sponsored & received from the active list
  const activeTransactions = transactions.filter(
    (t) => t.lent_status !== "sponsored" && t.lent_status !== "received"
  );
  const completedTransactions = transactions.filter((t) => {
    if (t.lent_status !== "sponsored" && t.lent_status !== "received") return false;
    if ((t as any).updated_at) {
      const daysSinceUpdate =
        (new Date().getTime() - new Date((t as any).updated_at).getTime()) / (1000 * 3600 * 24);
      if (daysSinceUpdate > 3) return false;
    }
    return true;
  });

  if (transactions.length === 0) {
    return (
      <div className="text-center py-16 text-muted-foreground">
        <HandCoins className="h-10 w-10 mx-auto mb-3 opacity-40" />
        <p className="text-sm">No lent money yet</p>
        <p className="text-xs mt-1">Add expenses with "Lent" categories to track here</p>
      </div>
    );
  }

  const categoryLabels: Record<string, string> = {
    "lent-friend": "Lent to Friend",
    "lent-dinner": "Paid Their Dinner",
    "lent-tickets": "Paid Their Tickets",
    "lent-other": "Lent - Other",
  };

  return (
    <div className="space-y-3">
      {activeTransactions.map((txn, i) => {
        const status = statusConfig[txn.lent_status as keyof typeof statusConfig] || statusConfig.waiting;
        const StatusIcon = status.icon;
        const catLabel = categoryLabels[txn.category || ""] || txn.category || "Uncategorized";
        const displayAmount = txn.lent_status === "partial" ? txn.remaining_amount || txn.amount : txn.amount;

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
                  {new Date(txn.date).toLocaleDateString("en-GB", { day: "2-digit", month: "2-digit", year: "2-digit" }).replace(/\//g, "-")} · {catLabel} · {txn.payment_method?.toUpperCase()}
                </p>
              </div>
              <div className="text-right shrink-0 ml-3">
                <p className="font-bold text-base">{formatAmount(displayAmount)}</p>
                {txn.lent_status === "partial" && txn.remaining_amount !== txn.amount && (
                  <p className="text-[9px] text-muted-foreground line-through">{formatAmount(txn.amount)}</p>
                )}
                <div className={`flex items-center gap-1 justify-end ${status.color}`}>
                  <StatusIcon className="h-3 w-3" />
                  <span className="text-[10px] font-medium">{status.label}</span>
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <Slider
                defaultValue={[statusToSlider(txn.lent_status)]}
                onValueCommit={(val) => handleSliderCommit(txn, val)}
                max={100}
                step={1}
                className="w-full"
              />
              <div className="flex justify-between text-[8px] text-muted-foreground px-0.5">
                <span>⏳</span>
                <span>📊 Partial</span>
                <span>✅ Full</span>
                <span>💝 Sponsored</span>
                <span>❌</span>
              </div>
            </div>
          </motion.div>
        );
      })}

      {/* Completed / Sponsored section */}
      {completedTransactions.length > 0 && (
        <div className="pt-3">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Settled</p>
          {completedTransactions.map((txn) => {
            const status = statusConfig[txn.lent_status as keyof typeof statusConfig] || statusConfig.waiting;
            const StatusIcon = status.icon;
            return (
              <div key={txn.id} className="glass-card rounded-xl p-3 flex items-center gap-3 opacity-60 mb-2">
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm truncate">{txn.title}</p>
                  <p className="text-[10px] text-muted-foreground">
                    {new Date(txn.date).toLocaleDateString("en-GB", { day: "2-digit", month: "2-digit", year: "2-digit" }).replace(/\//g, "-")}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <p className="font-semibold text-sm">{formatAmount(txn.amount)}</p>
                  <StatusIcon className={`h-3.5 w-3.5 ${status.color}`} />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Confirmation Dialog */}
      <AlertDialog open={!!pendingChange} onOpenChange={(open) => !open && setPendingChange(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {pendingChange ? confirmStatusMessages[pendingChange.newStatus]?.title : "Confirm"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {pendingChange ? confirmStatusMessages[pendingChange.newStatus]?.desc : ""}
              {pendingChange && (
                <span className="block mt-2 font-semibold text-foreground">
                  {pendingChange.txn.title} — {formatAmount(pendingChange.txn.remaining_amount || pendingChange.txn.amount)}
                </span>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirm}>Confirm</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Partial Payment Dialog */}
      <Dialog open={!!partialDialog} onOpenChange={(open) => !open && setPartialDialog(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Percent className="h-5 w-5 text-blue-500" />
              Partial Payment
            </DialogTitle>
          </DialogHeader>
          {partialDialog && (
            <div className="space-y-4">
              <div className="p-3 rounded-lg bg-secondary/50">
                <p className="font-medium text-sm">{partialDialog.txn.title}</p>
                <p className="text-xs text-muted-foreground">
                  Total: {formatAmount(partialDialog.txn.amount)} | Remaining: {formatAmount(partialDialog.txn.remaining_amount || partialDialog.txn.amount)}
                </p>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Amount Received</label>
                <Input
                  type="number"
                  placeholder="Enter amount"
                  value={partialAmount}
                  onChange={(e) => setPartialAmount(e.target.value)}
                  className="text-lg"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium flex items-center gap-1.5">
                  <Calendar className="h-4 w-4" />
                  Date Received
                </label>
                <Input type="date" value={partialDate} onChange={(e) => setPartialDate(e.target.value)} />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setPartialDialog(null)}>
              Cancel
            </Button>
            <Button onClick={handlePartialConfirm}>Record Payment</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
