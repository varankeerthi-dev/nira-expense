import { useState, useEffect } from "react";
import { Trash2, ChevronDown, CalendarIcon } from "lucide-react";
import { format } from "date-fns";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useRealtimeProjects } from "@/hooks/use-realtime-projects";
import { toast } from "sonner";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { cn } from "@/lib/utils";
import type { Transaction } from "@/hooks/use-realtime-transactions";

const expenseCategories = [
  { value: "food", label: "🍽️ Food" },
  { value: "transport", label: "🚗 Transport" },
  { value: "utilities", label: "⚡ Utilities" },
  { value: "entertainment", label: "🎬 Entertainment" },
  { value: "supplies", label: "📦 Supplies" },
  { value: "software", label: "🛠️ Software" },
  { value: "savings", label: "🐷 Savings" },
  { value: "lent-friend", label: "🤝 Lent to Friend" },
  { value: "lent-dinner", label: "🍕 Paid Their Dinner" },
  { value: "lent-tickets", label: "🎬 Paid Their Tickets" },
  { value: "lent-other", label: "💸 Lent - Other" },
  { value: "other", label: "📋 Other" },
];

const incomeSources = [
  { value: "salary", label: "💰 Salary" },
  { value: "freelance", label: "💼 Freelance" },
  { value: "investment", label: "📈 Investment" },
  { value: "business", label: "🚀 Business" },
  { value: "gift", label: "🎁 Gift" },
  { value: "appa-pappa", label: "👨‍👦 Appa/Pappa's love" },
  { value: "ma-amma", label: "👩‍👦 Ma/Amma's love" },
  { value: "sister", label: "👧 Sister given" },
  { value: "savings", label: "🐷 Savings" },
  { value: "refund", label: "🔄 Refund" },
  { value: "other", label: "📋 Other" },
];

interface EditTransactionDialogProps {
  transaction: Transaction | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUpdated?: () => void;
}

export function EditTransactionDialog({ transaction, open, onOpenChange, onUpdated }: EditTransactionDialogProps) {
  const { user } = useAuth();
  const { projects } = useRealtimeProjects();
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("");
  const [date, setDate] = useState("");
  const [notes, setNotes] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"upi" | "cash" | "savings">("upi");
  const [projectId, setProjectId] = useState<string | null>(null);
  const [txnType, setTxnType] = useState<"expense" | "income">("expense");
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [categoryPickerOpen, setCategoryPickerOpen] = useState(false);
  const [accountPickerOpen, setAccountPickerOpen] = useState(false);

  useEffect(() => {
    if (transaction) {
      setTitle(transaction.title || "");
      setAmount(transaction.amount?.toString() || "");
      setCategory(transaction.category || "");
      setDate(transaction.date || "");
      setNotes(transaction.notes || "");
      setPaymentMethod((transaction as any).payment_method || "upi");
      setProjectId(transaction.project_id || null);
      setTxnType(transaction.type as "expense" | "income");
    }
  }, [transaction]);

  if (!transaction) return null;

  const isExpense = txnType === "expense";
  const categories = isExpense ? expenseCategories : incomeSources;
  const categoryLabel = categories.find(c => c.value === category)?.label || category || "Select";
  const selectedProject = projects.find(p => p.id === projectId);
  const accountLabel = selectedProject ? `${selectedProject.emoji} ${selectedProject.name}` : "💼 Personal";

  const handleSave = async () => {
    if (!user || !transaction) return;
    if (!title.trim() || !amount) {
      toast.error("Title and amount are required");
      return;
    }

    setSaving(true);
    try {
      const { error } = await supabase
        .from("transactions")
        .update({
          title: title.trim(),
          amount: parseFloat(amount),
          category: category || null,
          date: date || new Date().toISOString().split("T")[0],
          notes: notes || null,
          payment_method: paymentMethod,
          project_id: projectId,
          type: txnType,
        })
        .eq("id", transaction.id)
        .eq("user_id", user.id);

      if (error) throw error;

      toast.success("Transaction updated!");
      onOpenChange(false);
      onUpdated?.();
    } catch (err: any) {
      toast.error(err.message || "Failed to update");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!user || !transaction) return;

    setDeleting(true);
    try {
      const { error } = await supabase
        .from("transactions")
        .delete()
        .eq("id", transaction.id)
        .eq("user_id", user.id);

      if (error) throw error;

      toast.success("Transaction deleted");
      onOpenChange(false);
      onUpdated?.();
    } catch (err: any) {
      toast.error(err.message || "Failed to delete");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm mx-auto rounded-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center justify-between pr-12">
            <DialogTitle>Edit Transaction</DialogTitle>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10">
                  <Trash2 className="h-4 w-4" />
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent className="max-w-xs rounded-2xl">
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete transaction?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This will permanently delete "{transaction.title}". This action cannot be undone.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel className="rounded-xl">Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={handleDelete}
                    className="rounded-xl bg-destructive text-destructive-foreground hover:bg-destructive/90"
                    disabled={deleting}
                  >
                    {deleting ? "Deleting..." : "Delete"}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </DialogHeader>

        <div className="space-y-3 mt-1">
          {/* Type Toggle */}
          <div className="flex items-center gap-1 p-1 rounded-xl bg-secondary w-full">
            <button
              onClick={() => { setTxnType("expense"); setCategory(""); }}
              className={`flex-1 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                txnType === "expense"
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground"
              }`}
            >
              Expense
            </button>
            <button
              onClick={() => { setTxnType("income"); setCategory(""); }}
              className={`flex-1 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                txnType === "income"
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground"
              }`}
            >
              Income
            </button>
          </div>

          {/* Title + Amount */}
          <div className="grid grid-cols-5 gap-2">
            <div className="col-span-3">
              <label className="text-xs font-medium text-muted-foreground">Title</label>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="mt-1 rounded-xl h-11"
              />
            </div>
            <div className="col-span-2">
              <label className="text-xs font-medium text-muted-foreground">Amount</label>
              <Input
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="mt-1 rounded-xl text-lg font-bold h-11"
              />
            </div>
          </div>

          {/* Date */}
          <div>
            <label className="text-xs font-medium text-muted-foreground">Date</label>
            <Popover>
              <PopoverTrigger asChild>
                <button className="mt-1 w-full h-11 rounded-xl border border-border bg-card px-3 flex items-center justify-between text-sm">
                  <span className={date ? "text-foreground" : "text-muted-foreground"}>
                    {date ? format(new Date(date + "T00:00:00"), "PPP") : "Pick a date"}
                  </span>
                  <CalendarIcon className="h-4 w-4 text-muted-foreground" />
                </button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={date ? new Date(date + "T00:00:00") : undefined}
                  onSelect={(d) => { if (d) setDate(format(d, "yyyy-MM-dd")); }}
                  initialFocus
                  className={cn("p-3 pointer-events-auto")}
                />
              </PopoverContent>
            </Popover>
          </div>

          {/* Expense Account */}
          <div>
            <label className="text-xs font-medium text-muted-foreground">Account</label>
            <button
              onClick={() => setAccountPickerOpen(true)}
              className="mt-1 w-full h-10 rounded-xl border border-border bg-card px-3 flex items-center justify-between text-sm"
            >
              <span className="text-foreground">{accountLabel}</span>
              <ChevronDown className="h-4 w-4 text-muted-foreground" />
            </button>
            <Dialog open={accountPickerOpen} onOpenChange={setAccountPickerOpen}>
              <DialogContent className="w-[90vw] max-w-md rounded-2xl p-5 max-h-[70vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Select Account</DialogTitle>
                </DialogHeader>
                <div className="grid grid-cols-2 gap-2 pt-2">
                  <button
                    onClick={() => { setProjectId(null); setAccountPickerOpen(false); }}
                    className={`p-3 rounded-xl border text-left text-sm font-medium transition-all ${
                      !projectId
                        ? "border-primary bg-primary/10 ring-1 ring-primary/30"
                        : "border-border bg-card hover:border-primary/40"
                    }`}
                  >
                    💼 Personal
                  </button>
                  {projects.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => { setProjectId(p.id); setAccountPickerOpen(false); }}
                      className={`p-3 rounded-xl border text-left text-sm font-medium transition-all ${
                        projectId === p.id
                          ? "border-primary bg-primary/10 ring-1 ring-primary/30"
                          : "border-border bg-card hover:border-primary/40"
                      }`}
                    >
                      {p.emoji} {p.name}
                    </button>
                  ))}
                </div>
              </DialogContent>
            </Dialog>
          </div>

          {/* Payment Method */}
          <div className="flex items-center gap-1 p-1 rounded-xl bg-secondary w-fit">
            {["upi", "cash", ...(isExpense ? ["savings"] : [])].map((method) => (
              <button
                key={method}
                onClick={() => setPaymentMethod(method as any)}
                className={`px-2 py-1 rounded-lg text-[10px] font-semibold transition-all ${
                  paymentMethod === method
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground"
                }`}
              >
                {method === "upi" ? "📱 UPI" : method === "cash" ? "💵 Cash" : "💰 From Savings"}
              </button>
            ))}
          </div>

          {/* Category */}
          <div>
            <label className="text-xs font-medium text-muted-foreground">
              {isExpense ? "Category" : "Source"}
            </label>
            <button
              onClick={() => setCategoryPickerOpen(true)}
              className="mt-1 w-full h-10 rounded-xl border border-border bg-card px-3 flex items-center justify-between text-sm"
            >
              <span className={category ? "text-foreground" : "text-muted-foreground"}>
                {categoryLabel}
              </span>
              <ChevronDown className="h-4 w-4 text-muted-foreground" />
            </button>
            <Dialog open={categoryPickerOpen} onOpenChange={setCategoryPickerOpen}>
              <DialogContent className="w-[90vw] max-w-md rounded-2xl p-5 max-h-[70vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>{isExpense ? "Select Category" : "Select Source"}</DialogTitle>
                </DialogHeader>
                <div className="grid grid-cols-2 gap-2 pt-2">
                  {categories.map((cat) => (
                    <button
                      key={cat.value}
                      onClick={() => { setCategory(cat.value); setCategoryPickerOpen(false); }}
                      className={`p-3 rounded-xl border text-left text-sm font-medium transition-all ${
                        category === cat.value
                          ? "border-primary bg-primary/10 ring-1 ring-primary/30"
                          : "border-border bg-card hover:border-primary/40"
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>
              </DialogContent>
            </Dialog>
          </div>

          {/* Notes */}
          <div>
            <label className="text-xs font-medium text-muted-foreground">Notes</label>
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Add notes..."
              className="mt-1 rounded-xl min-h-[50px] resize-none text-sm"
            />
          </div>

          {/* Save */}
          <Button
            className="w-full rounded-xl h-11 text-base font-semibold"
            onClick={handleSave}
            disabled={saving}
          >
            {saving ? "Saving..." : "Save Changes"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
