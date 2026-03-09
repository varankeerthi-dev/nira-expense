import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Plus, PiggyBank, Lock, Trash2, Coins, Pencil, ChevronRight, X } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useCurrency } from "@/contexts/CurrencyContext";
import { toast } from "sonner";
import { format } from "date-fns";

interface Saving {
  id: string;
  month: string;
  amount: number;
  type: string;
  created_at: string;
}

interface SavingsTransaction {
  id: string;
  title: string;
  amount: number;
  date: string;
  category: string;
  type: string;
}

const defaultSavingTypes = [
  { value: "cash", label: "💵 Cash" },
  { value: "gold", label: "🏆 Gold" },
  { value: "investment", label: "📈 Investment" },
  { value: "land", label: "🏠 Land" },
];

const typeIcons: Record<string, string> = {
  cash: "💵",
  gold: "🏆",
  investment: "📈",
  land: "🏠",
};

export function SavingsTab() {
  const { user } = useAuth();
  const { formatAmount } = useCurrency();
  const [savings, setSavings] = useState<Saving[]>([]);
  const [utilisedAmount, setUtilisedAmount] = useState(0);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isRefillOpen, setIsRefillOpen] = useState(false);
  const [isBreakdownOpen, setIsBreakdownOpen] = useState(false);
  const [selectedSaving, setSelectedSaving] = useState<Saving | null>(null);
  const [breakdownTransactions, setBreakdownTransactions] = useState<SavingsTransaction[]>([]);
  const [amount, setAmount] = useState("");
  const [type, setType] = useState("cash");
  const [month, setMonth] = useState(format(new Date(), "MMMM yyyy"));
  const [customTypes, setCustomTypes] = useState<{ value: string; label: string }[]>([]);
  const [newCustomType, setNewCustomType] = useState("");
  const [showAddCustom, setShowAddCustom] = useState(false);

  const allSavingTypes = [...defaultSavingTypes, ...customTypes];

  useEffect(() => {
    if (!user) return;
    fetchSavings();
    fetchUtilised();
  }, [user]);

  const fetchSavings = async () => {
    const { data } = await supabase
      .from("user_savings")
      .select("*")
      .order("created_at", { ascending: false });
    if (data) setSavings(data);
  };

  const fetchUtilised = async () => {
    const { data } = await supabase
      .from("transactions")
      .select("amount")
      .eq("user_id", user?.id)
      .eq("payment_method", "savings")
      .eq("type", "expense");
    
    if (data) {
      const total = data.reduce((sum, t) => sum + Number(t.amount), 0);
      setUtilisedAmount(total);
    }
  };

  const fetchBreakdownForMonth = async (savingMonth: string) => {
    // Fetch all savings-category transactions
    const { data } = await supabase
      .from("transactions")
      .select("id, title, amount, date, category, type")
      .eq("user_id", user?.id)
      .eq("category", "savings")
      .order("date", { ascending: false });
    
    if (data) setBreakdownTransactions(data);
  };

  const handleAddSaving = async () => {
    if (!amount || !month) return;
    const { error } = await supabase.from("user_savings").insert({
      user_id: user?.id,
      amount: parseFloat(amount),
      type,
      month,
    });

    if (error) {
      toast.error("Failed to save");
      return;
    }

    toast.success("Savings added securely!");
    setIsAddOpen(false);
    resetForm();
    fetchSavings();
  };

  const handleEditSaving = async () => {
    if (!selectedSaving || !amount) return;
    const { error } = await supabase
      .from("user_savings")
      .update({ amount: parseFloat(amount), type, month })
      .eq("id", selectedSaving.id);

    if (error) {
      toast.error("Failed to update");
      return;
    }

    toast.success("Savings updated!");
    setIsEditOpen(false);
    resetForm();
    fetchSavings();
  };

  const handleRefillSavings = async () => {
    if (!amount) return;
    const currentMonth = format(new Date(), "MMMM yyyy");
    // Create an income transaction that goes to savings
    const { error } = await supabase.from("transactions").insert({
      user_id: user?.id,
      title: "Refilled Savings",
      amount: parseFloat(amount),
      type: "income",
      category: "savings",
      payment_method: "cash",
      date: new Date().toISOString().split("T")[0],
    });

    if (error) {
      toast.error("Failed to save");
      return;
    }

    // Add to user_savings - auto-create month
    await supabase.from("user_savings").insert({
      user_id: user?.id,
      amount: parseFloat(amount),
      type: "cash",
      month: currentMonth,
    });

    toast.success("Savings refilled! 💪");
    setIsRefillOpen(false);
    resetForm();
    fetchSavings();
    fetchUtilised();
  };

  const handleDelete = async (id: string) => {
    const { error } = await supabase.from("user_savings").delete().eq("id", id);
    if (!error) {
      toast.success("Deleted");
      fetchSavings();
    }
  };

  const handleAddCustomType = () => {
    if (newCustomType.trim()) {
      const val = newCustomType.trim().toLowerCase().replace(/[^a-z]/g, "") || `custom-${Date.now()}`;
      setCustomTypes((prev) => [...prev, { value: val, label: newCustomType.trim() }]);
      setType(val);
      setNewCustomType("");
      setShowAddCustom(false);
    }
  };

  const resetForm = () => {
    setAmount("");
    setType("cash");
    setMonth(format(new Date(), "MMMM yyyy"));
    setSelectedSaving(null);
  };

  const openEdit = (saving: Saving) => {
    setSelectedSaving(saving);
    setAmount(saving.amount.toString());
    setType(saving.type);
    setMonth(saving.month);
    setIsEditOpen(true);
  };

  const openBreakdown = (saving: Saving) => {
    setSelectedSaving(saving);
    fetchBreakdownForMonth(saving.month);
    setIsBreakdownOpen(true);
  };

  // Group savings by month
  const groupedByMonth = savings.reduce<Record<string, Saving[]>>((acc, s) => {
    (acc[s.month] = acc[s.month] || []).push(s);
    return acc;
  }, {});

  const totalSaved = savings.reduce((sum, s) => sum + Number(s.amount), 0);

  return (
    <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-300">
      <div className="flex items-center justify-between bg-card border border-border p-4 rounded-xl shadow-sm relative overflow-hidden">
        <div className="absolute -right-6 -bottom-6 opacity-5 pointer-events-none">
          <PiggyBank className="w-32 h-32" />
        </div>
        <div className="relative z-10">
          <div className="flex items-center gap-1.5 text-muted-foreground text-[11px] font-medium mb-1.5 uppercase tracking-wider">
            <Lock className="w-3 h-3" /> Never revealing to anyone
          </div>
          <p className="text-sm font-medium text-foreground/80 mb-0.5">Total Savings</p>
          <p className="text-3xl font-bold tracking-tight bg-gradient-to-br from-primary to-primary/70 bg-clip-text text-transparent">
            {formatAmount(totalSaved)}
          </p>
        </div>
        <button
          onClick={() => setIsAddOpen(true)}
          className="h-11 w-11 bg-primary/10 text-primary rounded-full flex items-center justify-center hover:bg-primary/20 transition-colors relative z-10 shrink-0 shadow-sm border border-primary/20"
        >
          <Plus className="w-5 h-5" />
        </button>
      </div>

      {utilisedAmount > 0 && (
        <button
          onClick={() => setIsRefillOpen(true)}
          className="w-full bg-destructive/5 border border-destructive/20 p-3 rounded-xl flex items-start gap-3 shadow-sm hover:bg-destructive/10 transition-colors text-left"
        >
          <div className="p-2 bg-destructive/10 rounded-lg mt-0.5 shrink-0">
            <PiggyBank className="w-4 h-4 text-destructive" />
          </div>
          <div className="flex-1 pt-0.5">
            <p className="text-[13px] text-destructive font-semibold leading-tight">
              You have utilised {formatAmount(utilisedAmount)} from your savings...
            </p>
            <p className="text-[11px] text-destructive/80 mt-1">
              Fill it again soon to keep your savings intact! 💪
            </p>
          </div>
          <ChevronRight className="w-4 h-4 text-destructive/60 mt-2 shrink-0" />
        </button>
      )}

      {/* Grouped by month - clickable */}
      <div className="space-y-3 pt-2">
        {Object.entries(groupedByMonth).map(([monthName, entries]) => {
          const monthTotal = entries.reduce((s, e) => s + Number(e.amount), 0);
          return (
            <div key={monthName} className="space-y-1.5">
              <button
                onClick={() => {
                  setSelectedSaving(entries[0]);
                  fetchBreakdownForMonth(monthName);
                  setIsBreakdownOpen(true);
                }}
                className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-secondary/50 hover:bg-secondary transition-colors"
              >
                <span className="text-xs font-bold text-foreground">{monthName}</span>
                <span className="text-xs font-bold text-primary tabular-nums">{formatAmount(monthTotal)}</span>
              </button>
              {entries.map((saving) => (
                <div key={saving.id} className="glass-card rounded-xl p-3 flex items-center gap-3 ml-2">
                  <div className="h-9 w-9 rounded-xl bg-secondary flex items-center justify-center text-base shrink-0">
                    {typeIcons[saving.type] || "💰"}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[11px] text-muted-foreground capitalize font-medium">As {saving.type}</p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <p className="font-bold text-sm text-foreground tabular-nums">{formatAmount(saving.amount)}</p>
                    <button
                      onClick={(e) => { e.stopPropagation(); openEdit(saving); }}
                      className="text-muted-foreground hover:text-primary transition-colors p-1"
                    >
                      <Pencil className="w-3 h-3" />
                    </button>
                    <button
                      onClick={(e) => { e.stopPropagation(); handleDelete(saving.id); }}
                      className="text-muted-foreground hover:text-destructive transition-colors p-1"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          );
        })}

        {savings.length === 0 && (
          <div className="text-center py-16 text-muted-foreground">
            <Coins className="w-12 h-12 mx-auto mb-3 opacity-20" />
            <p className="text-sm font-semibold">No savings added yet</p>
            <p className="text-xs mt-1 opacity-80">Add your secret stash here 🤫</p>
          </div>
        )}
      </div>

      {/* Add Savings Dialog */}
      <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
        <DialogContent className="w-[90vw] max-w-md rounded-2xl p-6">
          <DialogHeader>
            <DialogTitle className="text-xl">Add New Savings</DialogTitle>
          </DialogHeader>
          <div className="space-y-5 pt-2">
            <div>
              <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Month / Title</label>
              <Input
                value={month}
                onChange={(e) => setMonth(e.target.value)}
                placeholder="e.g. October 2023"
                className="mt-1.5 h-11 rounded-xl"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Amount</label>
              <Input
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0"
                className="mt-1.5 h-11 rounded-xl text-lg font-bold"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Saved As</label>
              <Select value={type} onValueChange={setType}>
                <SelectTrigger className="mt-1.5 h-11 rounded-xl">
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  {allSavingTypes.map((t) => (
                    <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {!showAddCustom ? (
                <button
                  onClick={() => setShowAddCustom(true)}
                  className="mt-1.5 text-[10px] text-primary font-medium flex items-center gap-0.5"
                >
                  <Plus className="h-2.5 w-2.5" /> Add custom type
                </button>
              ) : (
                <div className="mt-1.5 flex gap-1.5">
                  <Input
                    placeholder="e.g. 🏦 FD"
                    value={newCustomType}
                    onChange={(e) => setNewCustomType(e.target.value)}
                    className="rounded-xl text-xs h-8"
                  />
                  <Button size="sm" variant="secondary" className="rounded-xl h-8 text-xs shrink-0" onClick={handleAddCustomType}>
                    Add
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="rounded-xl h-8 shrink-0 px-1.5"
                    onClick={() => { setShowAddCustom(false); setNewCustomType(""); }}
                  >
                    <X className="h-3.5 w-3.5" />
                  </Button>
                </div>
              )}
            </div>
            <Button className="w-full h-12 rounded-xl text-base font-bold mt-2" onClick={handleAddSaving}>
              Save Securely 🔒
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Edit Savings Dialog */}
      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent className="w-[90vw] max-w-md rounded-2xl p-6">
          <DialogHeader>
            <DialogTitle className="text-xl">Edit Savings</DialogTitle>
          </DialogHeader>
          <div className="space-y-5 pt-2">
            <div>
              <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Month / Title</label>
              <Input
                value={month}
                onChange={(e) => setMonth(e.target.value)}
                className="mt-1.5 h-11 rounded-xl"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Amount</label>
              <Input
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="mt-1.5 h-11 rounded-xl text-lg font-bold"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Saved As</label>
              <Select value={type} onValueChange={setType}>
                <SelectTrigger className="mt-1.5 h-11 rounded-xl">
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  {allSavingTypes.map((t) => (
                    <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button className="w-full h-12 rounded-xl text-base font-bold mt-2" onClick={handleEditSaving}>
              Update Savings
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Refill Savings Dialog */}
      <Dialog open={isRefillOpen} onOpenChange={setIsRefillOpen}>
        <DialogContent className="w-[90vw] max-w-md rounded-2xl p-6">
          <DialogHeader>
            <DialogTitle className="text-xl">Refill Your Savings 💪</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            You've used {formatAmount(utilisedAmount)} from your savings. Add it back to stay on track!
          </p>
          <div className="space-y-5 pt-2">
            <div>
              <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Amount to Refill</label>
              <Input
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder={utilisedAmount.toString()}
                className="mt-1.5 h-11 rounded-xl text-lg font-bold"
              />
            </div>
            <Button className="w-full h-12 rounded-xl text-base font-bold mt-2" onClick={handleRefillSavings}>
              Refill Savings
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Breakdown Dialog */}
      <Dialog open={isBreakdownOpen} onOpenChange={setIsBreakdownOpen}>
        <DialogContent className="w-[90vw] max-w-md rounded-2xl p-6">
          <DialogHeader>
            <DialogTitle className="text-xl">{selectedSaving?.month} — Breakup</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 pt-2 max-h-[50vh] overflow-y-auto">
            {/* Show all entries for this month */}
            {selectedSaving && groupedByMonth[selectedSaving.month]?.map((s) => (
              <div key={s.id} className="flex items-center justify-between p-3 bg-primary/5 rounded-xl border border-primary/20">
                <div className="flex items-center gap-2">
                  <span className="text-base">{typeIcons[s.type] || "💰"}</span>
                  <span className="text-sm font-medium capitalize">As {s.type}</span>
                </div>
                <span className="font-bold text-primary tabular-nums">{formatAmount(s.amount)}</span>
              </div>
            ))}

            {breakdownTransactions.length > 0 && (
              <>
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider pt-2">Savings Transactions</p>
                {breakdownTransactions.map((t) => (
                  <div key={t.id} className="flex items-center justify-between p-3 bg-secondary/30 rounded-xl">
                    <div>
                      <p className="text-sm font-medium">{t.title}</p>
                      <p className="text-[10px] text-muted-foreground">{t.date}</p>
                    </div>
                    <span className={`font-bold text-sm tabular-nums ${t.type === 'income' ? 'text-green-600' : 'text-red-500'}`}>
                      {t.type === 'income' ? '+' : '-'}{formatAmount(t.amount)}
                    </span>
                  </div>
                ))}
              </>
            )}
            {breakdownTransactions.length === 0 && (
              <p className="text-center text-sm text-muted-foreground py-4">No savings transactions yet</p>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
