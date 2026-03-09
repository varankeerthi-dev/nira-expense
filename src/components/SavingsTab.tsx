import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Plus, PiggyBank, Lock, Trash2, Coins } from "lucide-react";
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

export function SavingsTab() {
  const { user } = useAuth();
  const { formatAmount } = useCurrency();
  const [savings, setSavings] = useState<Saving[]>([]);
  const [utilisedAmount, setUtilisedAmount] = useState(0);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [amount, setAmount] = useState("");
  const [type, setType] = useState("cash");
  const [month, setMonth] = useState(format(new Date(), "MMMM yyyy"));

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
    setAmount("");
    setType("cash");
    fetchSavings();
  };

  const handleDelete = async (id: string) => {
    const { error } = await supabase.from("user_savings").delete().eq("id", id);
    if (!error) {
      toast.success("Deleted");
      fetchSavings();
    }
  };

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
        <div className="bg-destructive/5 border border-destructive/20 p-3 rounded-xl flex items-start gap-3 shadow-sm">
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
        </div>
      )}

      <div className="space-y-2.5 pt-2">
        {savings.map((saving) => (
          <div key={saving.id} className="glass-card rounded-xl p-3 flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-secondary flex items-center justify-center text-lg shrink-0">
              {saving.type === 'gold' ? '🏆' : '💵'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-medium text-sm truncate">{saving.month}</p>
              <p className="text-[11px] text-muted-foreground capitalize font-medium mt-0.5">As {saving.type}</p>
            </div>
            <div className="flex flex-col items-end gap-1.5 shrink-0">
              <p className="font-bold text-[15px] text-foreground">{formatAmount(saving.amount)}</p>
              <button onClick={() => handleDelete(saving.id)} className="text-muted-foreground hover:text-destructive transition-colors">
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}

        {savings.length === 0 && (
          <div className="text-center py-16 text-muted-foreground">
            <Coins className="w-12 h-12 mx-auto mb-3 opacity-20" />
            <p className="text-sm font-semibold">No savings added yet</p>
            <p className="text-xs mt-1 opacity-80">Add your secret stash here 🤫</p>
          </div>
        )}
      </div>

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
                  <SelectItem value="cash">💵 Cash</SelectItem>
                  <SelectItem value="gold">🏆 Gold</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button className="w-full h-12 rounded-xl text-base font-bold mt-2" onClick={handleAddSaving}>
              Save Securely 🔒
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}