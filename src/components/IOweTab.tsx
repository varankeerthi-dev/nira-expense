import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Wallet, Clock, CheckCircle2, Plus, X, CircleDot, CalendarClock } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useCurrency } from "@/contexts/CurrencyContext";
import { Slider } from "@/components/ui/slider";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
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

interface OweEntry {
  id: string;
  title: string;
  amount: number;
  date: string;
  notes: string | null;
  lent_status: string;
  payment_method: string;
  updated_at?: string;
}

interface EmiEntry {
  id: string;
  amount: number;
  due_date: string;
  description: string;
  is_settled: boolean;
}

const statusConfig = {
  owing: { label: "Not Yet", icon: Clock, color: "text-amber-500" },
  partial: { label: "Partially Given", icon: CircleDot, color: "text-blue-500" },
  paid: { label: "Settled", icon: CheckCircle2, color: "text-emerald-500" },
};

const sliderToStatus = (val: number): string => {
  if (val <= 20) return "owing";
  if (val <= 60) return "partial";
  return "paid";
};

const statusToSlider = (status: string): number => {
  if (status === "partial") return 50;
  if (status === "paid") return 100;
  return 0;
};

export function IOweTab() {
  const { user } = useAuth();
  const { formatAmount } = useCurrency();
  const [entries, setEntries] = useState<OweEntry[]>([]);
  const [emis, setEmis] = useState<EmiEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);

  // Confirmation state
  const [pendingChange, setPendingChange] = useState<{ entry: OweEntry; newStatus: string } | null>(null);
  const [pendingEmiSettle, setPendingEmiSettle] = useState<EmiEntry | null>(null);

  // Partial payment dialog state
  const [partialEntry, setPartialEntry] = useState<OweEntry | null>(null);
  const [partialAmount, setPartialAmount] = useState("");
  const [partialDate, setPartialDate] = useState(new Date().toISOString().split("T")[0]);

  // Add form state
  const [personName, setPersonName] = useState("");
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);

  const fetchData = async () => {
    if (!user) return;
    
    // Fetch Owe entries
    const { data: oweData } = await supabase
      .from("transactions")
      .select("id, title, amount, date, notes, lent_status, payment_method, updated_at")
      .eq("user_id", user.id)
      .eq("type", "expense")
      .eq("category", "i-owe")
      .order("date", { ascending: false });

    if (oweData) setEntries(oweData as OweEntry[]);

    // Fetch EMIs
    const { data: emiData } = await supabase
      .from("user_emis")
      .select("*")
      .eq("user_id", user.id)
      .eq("is_settled", false)
      .order("due_date", { ascending: true });
      
    if (emiData) setEmis(emiData);
    
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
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
      fetchData();
    }
    setSaving(false);
  };

  const handleSettleEmi = async () => {
    if (!pendingEmiSettle || !user) return;
    const emi = pendingEmiSettle;
    setPendingEmiSettle(null);

    // Add repayment expense
    const { error: expenseError } = await supabase.from("transactions").insert({
      user_id: user.id,
      title: `EMI Paid: ${emi.description}`,
      amount: emi.amount,
      type: "expense",
      category: "emi",
      date: new Date().toISOString().split("T")[0],
      notes: `Settled fixed EMI: ${emi.description}`,
      payment_method: "upi",
    });

    if (expenseError) {
      toast.error("Failed to record EMI payment");
      return;
    }

    // Mark EMI as settled for this cycle
    const { error: emiError } = await supabase
      .from("user_emis")
      .update({ is_settled: true, settled_at: new Date().toISOString() })
      .eq("id", emi.id);

    if (emiError) {
      toast.error("Failed to update EMI status");
    } else {
      toast.success(`EMI for ${emi.description} marked as settled!`);
      setEmis(emis.filter(e => e.id !== emi.id));
    }
  };

  const handleSliderCommit = (entry: OweEntry, sliderVal: number[]) => {
    const newStatus = sliderToStatus(sliderVal[0]);
    if (newStatus === entry.lent_status) return;

    if (newStatus === "partial") {
      // Open partial payment dialog
      setPartialEntry(entry);
      setPartialAmount("");
      setPartialDate(new Date().toISOString().split("T")[0]);
    } else {
      setPendingChange({ entry, newStatus });
    }
  };

  const confirmStatusMessages: Record<string, { title: string; desc: string }> = {
    paid: { title: "Mark as Settled?", desc: "This will add a repayment expense entry for the full amount." },
    owing: { title: "Move back to Not Yet?", desc: "This will set it back to pending status." },
  };

  const handleConfirm = async () => {
    if (!pendingChange || !user) return;
    const { entry, newStatus } = pendingChange;
    setPendingChange(null);

    if (newStatus === "paid") {
      // Add repayment expense
      const { error: expenseError } = await supabase.from("transactions").insert({
        user_id: user.id,
        title: `Paid back: ${entry.title.replace("Owe ", "")}`,
        amount: entry.amount,
        type: "expense",
        category: "repayment",
        date: new Date().toISOString().split("T")[0],
        notes: `Repaid debt: "${entry.title}"`,
        payment_method: "upi",
      });

      if (expenseError) {
        toast.error("Failed to record payment");
        return;
      }
      toast.success(`${formatAmount(entry.amount)} marked as settled!`);
    }

    if (newStatus === "owing") {
      toast("Moved back to Not Yet");
    }

    const { error } = await supabase
      .from("transactions")
      .update({ lent_status: newStatus })
      .eq("id", entry.id);

    if (!error) {
      setEntries((prev) =>
        prev.map((e) => (e.id === entry.id ? { ...e, lent_status: newStatus } : e))
      );
    }
  };

  const handlePartialConfirm = async () => {
    if (!partialEntry || !user || !partialAmount) return;
    const paidAmount = parseFloat(partialAmount);
    if (isNaN(paidAmount) || paidAmount <= 0) {
      toast.error("Enter a valid amount");
      return;
    }

    // Add partial repayment as an expense
    const { error: expenseError } = await supabase.from("transactions").insert({
      user_id: user.id,
      title: `Partial payment: ${partialEntry.title.replace("Owe ", "")}`,
      amount: paidAmount,
      type: "expense",
      category: "repayment",
      date: partialDate,
      notes: `Partial repayment of "${partialEntry.title}" (${formatAmount(paidAmount)} of ${formatAmount(partialEntry.amount)})`,
      payment_method: "upi",
    });

    if (expenseError) {
      toast.error("Failed to record partial payment");
      setPartialEntry(null);
      return;
    }

    // Update original entry: reduce remaining amount & mark as partial
    const remaining = partialEntry.amount - paidAmount;
    const updates: Record<string, unknown> = { lent_status: "partial" };
    if (remaining <= 0) {
      updates.lent_status = "paid";
    } else {
      updates.amount = remaining;
    }

    const { error } = await supabase
      .from("transactions")
      .update(updates)
      .eq("id", partialEntry.id);

    if (!error) {
      setEntries((prev) =>
        prev.map((e) =>
          e.id === partialEntry.id
            ? { ...e, lent_status: updates.lent_status as string, amount: remaining > 0 ? remaining : e.amount }
            : e
        )
      );
      if (remaining <= 0) {
        toast.success("Fully settled! 🎉");
      } else {
        toast.success(`${formatAmount(paidAmount)} paid. ${formatAmount(remaining)} remaining.`);
      }
    }
    setPartialEntry(null);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <div className="h-6 w-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  // Active = owing or partial; Settled = paid (hidden after 3 days)
  const activeEntries = entries.filter(
    (e) => e.lent_status !== "paid"
  );
  const settledEntries = entries.filter((e) => {
    if (e.lent_status !== "paid") return false;
    if (e.updated_at) {
      const daysSince = (new Date().getTime() - new Date(e.updated_at).getTime()) / (1000 * 3600 * 24);
      if (daysSince > 3) return false;
    }
    return true;
  });

  return (
    <div className="space-y-4">
      {/* EMIs Section */}
      {emis.length > 0 && (
        <div className="space-y-2.5">
          <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider ml-1 flex items-center gap-1.5">
            <CalendarClock className="h-3.5 w-3.5" /> Pending EMIs
          </h3>
          {emis.map((emi) => (
            <motion.div
              key={emi.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="glass-card rounded-xl p-3.5 flex items-center justify-between border-l-4 border-l-primary"
            >
              <div className="flex-1 min-w-0 pr-3">
                <p className="font-medium text-sm truncate">{emi.description}</p>
                <p className="text-[10px] text-muted-foreground">
                  Due: <span className="font-medium text-foreground/80">{new Date(emi.due_date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}</span>
                </p>
              </div>
              <div className="flex items-center gap-3">
                <p className="font-bold text-sm">{formatAmount(emi.amount)}</p>
                <Button 
                  size="sm" 
                  className="h-7 px-3 text-[10px] rounded-lg bg-primary/10 text-primary hover:bg-primary/20"
                  onClick={() => setPendingEmiSettle(emi)}
                >
                  Settle
                </Button>
              </div>
            </motion.div>
          ))}
        </div>
      )}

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
              placeholder="Reason (loan, dinner...)"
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

      {/* Active entries */}
      {activeEntries.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider ml-1">
            Manual Debts
          </h3>
          {activeEntries.map((entry, i) => {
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

                <div className="space-y-1.5">
                  <Slider
                    defaultValue={[statusToSlider(entry.lent_status)]}
                    onValueCommit={(val) => handleSliderCommit(entry, val)}
                    max={100}
                    step={1}
                    className="w-full"
                  />
                  <div className="flex justify-between text-[9px] text-muted-foreground px-0.5">
                    <span>⏳ Not Yet</span>
                    <span>🔵 Partially</span>
                    <span>✅ Settled</span>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Settled section */}
      {settledEntries.length > 0 && (
        <div className="pt-2">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 ml-1">Settled</p>
          {settledEntries.map((entry) => {
            const status = statusConfig[entry.lent_status as keyof typeof statusConfig] || statusConfig.paid;
            const StatusIcon = status.icon;
            return (
              <div key={entry.id} className="glass-card rounded-xl p-3 flex items-center gap-3 opacity-60 mb-2">
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm truncate">{entry.title}</p>
                  <p className="text-[10px] text-muted-foreground">
                    {new Date(entry.date).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: '2-digit' }).replace(/\//g, '-')}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <p className="font-semibold text-sm">{formatAmount(entry.amount)}</p>
                  <StatusIcon className={`h-3.5 w-3.5 ${status.color}`} />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {activeEntries.length === 0 && settledEntries.length === 0 && emis.length === 0 && !showAdd && (
        <div className="text-center py-12 text-muted-foreground">
          <Wallet className="h-10 w-10 mx-auto mb-3 opacity-40" />
          <p className="text-sm">Nothing owed yet</p>
          <p className="text-xs mt-1">Track money you owe to others or EMIs</p>
        </div>
      )}

      {/* EMI Settled Confirmation Dialog */}
      <AlertDialog open={!!pendingEmiSettle} onOpenChange={(open) => !open && setPendingEmiSettle(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Settle EMI?</AlertDialogTitle>
            <AlertDialogDescription>
              This will add a repayment expense entry for <strong>{pendingEmiSettle?.description}</strong> and mark it as settled.
              <span className="block mt-2 font-semibold text-foreground">
                {pendingEmiSettle && formatAmount(pendingEmiSettle.amount)}
              </span>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleSettleEmi}>Confirm Payment</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Settled Confirmation Dialog */}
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
                  {pendingChange.entry.title} — {formatAmount(pendingChange.entry.amount)}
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
      <Dialog open={!!partialEntry} onOpenChange={() => setPartialEntry(null)}>
        <DialogContent className="max-w-xs rounded-2xl">
          <DialogHeader>
            <DialogTitle>Partial Payment</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">
              How much did you pay back to{" "}
              <span className="font-semibold text-foreground">
                {partialEntry?.title.replace("Owe ", "")}
              </span>
              ?
            </p>
            <p className="text-xs text-muted-foreground">
              Total owed: <span className="font-bold text-foreground">{formatAmount(partialEntry?.amount || 0)}</span>
            </p>
            <div>
              <label className="text-xs font-medium text-muted-foreground">Amount Paid</label>
              <Input
                type="number"
                placeholder="Enter amount"
                value={partialAmount}
                onChange={(e) => setPartialAmount(e.target.value)}
                className="rounded-xl h-10 text-sm mt-1"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground">Date of Payment</label>
              <Input
                type="date"
                value={partialDate}
                onChange={(e) => setPartialDate(e.target.value)}
                className="rounded-xl h-10 text-sm mt-1"
              />
            </div>
          </div>
          <DialogFooter className="flex gap-2 mt-2">
            <Button variant="outline" className="flex-1 rounded-xl" onClick={() => setPartialEntry(null)}>
              Cancel
            </Button>
            <Button
              className="flex-1 rounded-xl"
              disabled={!partialAmount || parseFloat(partialAmount) <= 0}
              onClick={handlePartialConfirm}
            >
              Confirm Payment
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
