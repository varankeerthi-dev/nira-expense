import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Wallet, Clock, CheckCircle2, Plus, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useCurrency } from "@/contexts/CurrencyContext";
import { Slider } from "@/components/ui/slider";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";

interface OweEntry {
  id: string;
  title: string;
  amount: number;
  date: string;
  notes: string | null;
  lent_status: string;
  payment_method: string;
}

const statusConfig = {
  owing: { label: "Owing", icon: Clock, color: "text-amber-500" },
  paid: { label: "Paid Back", icon: CheckCircle2, color: "text-emerald-500" },
};

export function IOweTab() {
  const { user } = useAuth();
  const { formatAmount } = useCurrency();
  const [entries, setEntries] = useState<OweEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [confirmEntry, setConfirmEntry] = useState<OweEntry | null>(null);

  // Add form state
  const [personName, setPersonName] = useState("");
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);

  const fetchEntries = async () => {
    if (!user) return;
    const { data, error } = await supabase
      .from("transactions")
      .select("id, title, amount, date, notes, lent_status, payment_method")
      .eq("user_id", user.id)
      .eq("type", "expense")
      .eq("category", "i-owe")
      .order("date", { ascending: false });

    if (!error && data) {
      setEntries(data as OweEntry[]);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchEntries();
  }, [user]);

  const handleAdd = async () => {
    if (!user || !personName.trim() || !amount) return;
    setSaving(true);

    const { error } = await supabase.from("transactions").insert({
      user_id: user.id,
      title: `Owe ${personName.trim()}`,
      amount: parseFloat(amount),
      type: "expense",
      category: "i-owe",
      lent_status: "owing",
      date: new Date().toISOString().split("T")[0],
      notes: reason.trim() || null,
      payment_method: "cash",
    });

    if (error) {
      toast.error("Failed to add entry");
    } else {
      toast.success("Added to I Owe Them");
      setPersonName("");
      setAmount("");
      setReason("");
      setShowAdd(false);
      fetchEntries();
    }
    setSaving(false);
  };

  const handleSliderChange = (entry: OweEntry, val: number[]) => {
    if (val[0] >= 50 && entry.lent_status === "owing") {
      setConfirmEntry(entry);
    }
  };

  const confirmPayback = async () => {
    if (!confirmEntry || !user) return;

    // Add as expense (money going out to pay back)
    const { error: expenseError } = await supabase.from("transactions").insert({
      user_id: user.id,
      title: `Paid back: ${confirmEntry.title.replace("Owe ", "")}`,
      amount: confirmEntry.amount,
      type: "expense",
      category: "repayment",
      date: new Date().toISOString().split("T")[0],
      notes: `Repaid debt: "${confirmEntry.title}"`,
      payment_method: "upi",
    });

    if (expenseError) {
      toast.error("Failed to record payment");
      setConfirmEntry(null);
      return;
    }

    // Update status to paid
    const { error } = await supabase
      .from("transactions")
      .update({ lent_status: "paid" })
      .eq("id", confirmEntry.id);

    if (!error) {
      setEntries((prev) =>
        prev.map((e) => (e.id === confirmEntry.id ? { ...e, lent_status: "paid" } : e))
      );
      toast.success(`${formatAmount(confirmEntry.amount)} marked as paid back!`);
    }
    setConfirmEntry(null);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <div className="h-6 w-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Add button */}
      <AnimatePresence mode="wait">
        {!showAdd ? (
          <motion.div key="btn" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <Button
              variant="outline"
              className="w-full rounded-xl h-10 border-dashed border-2 text-sm font-medium"
              onClick={() => setShowAdd(true)}
            >
              <Plus className="h-4 w-4 mr-1.5" /> Add what you owe
            </Button>
          </motion.div>
        ) : (
          <motion.div
            key="form"
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="glass-card rounded-xl p-3 space-y-2.5"
          >
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold">New Entry</p>
              <button onClick={() => setShowAdd(false)} className="h-6 w-6 rounded-full bg-muted flex items-center justify-center">
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <Input
              placeholder="Who do you owe? (e.g. Rahul)"
              value={personName}
              onChange={(e) => setPersonName(e.target.value)}
              className="rounded-xl h-9 text-sm"
            />
            <Input
              type="number"
              placeholder="Amount"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="rounded-xl h-9 text-sm"
            />
            <Input
              placeholder="Reason (loan, dinner, EMI...)"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="rounded-xl h-9 text-sm"
            />
            <Button
              className="w-full rounded-xl h-9 text-sm font-semibold"
              disabled={!personName.trim() || !amount || saving}
              onClick={handleAdd}
            >
              {saving ? "Saving..." : "Add Entry"}
            </Button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Entries list */}
      {entries.map((entry, i) => {
        const status = statusConfig[entry.lent_status as keyof typeof statusConfig] || statusConfig.owing;
        const StatusIcon = status.icon;

        return (
          <motion.div
            key={entry.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.04 }}
            className="glass-card rounded-xl p-4 space-y-3"
          >
            <div className="flex items-center justify-between">
              <div className="flex-1 min-w-0">
                <p className="font-medium text-sm truncate">{entry.title}</p>
                <p className="text-[10px] text-muted-foreground">
                  {new Date(entry.date).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: '2-digit' }).replace(/\//g, '-')}{entry.notes ? ` · ${entry.notes}` : ""}
                </p>
              </div>
              <div className="text-right shrink-0 ml-3">
                <p className="font-bold text-base">{formatAmount(entry.amount)}</p>
                <div className={`flex items-center gap-1 justify-end ${status.color}`}>
                  <StatusIcon className="h-3 w-3" />
                  <span className="text-[10px] font-medium">{status.label}</span>
                </div>
              </div>
            </div>

            {entry.lent_status === "owing" && (
              <div className="space-y-1.5">
                <Slider
                  value={[0]}
                  onValueCommit={(val) => handleSliderChange(entry, val)}
                  max={100}
                  step={50}
                  className="w-full"
                />
                <div className="flex justify-between text-[9px] text-muted-foreground px-0.5">
                  <span>⏳ Owing</span>
                  <span>✅ Paid Back</span>
                </div>
              </div>
            )}
          </motion.div>
        );
      })}

      {entries.length === 0 && !showAdd && (
        <div className="text-center py-12 text-muted-foreground">
          <Wallet className="h-10 w-10 mx-auto mb-3 opacity-40" />
          <p className="text-sm">Nothing owed yet</p>
          <p className="text-xs mt-1">Track money you owe to others</p>
        </div>
      )}

      {/* Confirmation Dialog */}
      <Dialog open={!!confirmEntry} onOpenChange={() => setConfirmEntry(null)}>
        <DialogContent className="max-w-xs rounded-2xl">
          <DialogHeader>
            <DialogTitle>Confirm Payback</DialogTitle>
            <DialogDescription>
              Mark {formatAmount(confirmEntry?.amount || 0)} as paid back to{" "}
              <span className="font-semibold text-foreground">
                {confirmEntry?.title.replace("Owe ", "")}
              </span>
              ? This will be added as an expense.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex gap-2">
            <Button variant="outline" className="flex-1 rounded-xl" onClick={() => setConfirmEntry(null)}>
              Cancel
            </Button>
            <Button className="flex-1 rounded-xl" onClick={confirmPayback}>
              Yes, Paid Back
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
