import { useState, useEffect } from "react";
import { Plus, Upload, X, Check, TrendingDown, TrendingUp, ChevronDown, PiggyBank, CalendarIcon, Delete } from "lucide-react";
import { format } from "date-fns";
import { CreateProjectDialog } from "@/components/CreateProjectDialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useLocation, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useCurrency } from "@/contexts/CurrencyContext";
import { applyAmountKey } from "@/lib/amount-entry";
import { toast } from "sonner";

const spendingReasons = [
  { value: "planned", label: "🎯 Planned" },
  { value: "impulse", label: "⚡ Impulse" },
  { value: "necessity", label: "🔒 Necessity" },
  { value: "peer-pressure", label: "👥 Peer Push" },
  { value: "treat", label: "🎁 Treat" },
];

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

const amountKeys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", ".", "0", "backspace"];

export default function Expenses() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { currencyInfo } = useCurrency();
  const prefill = (location.state as any)?.prefill;

  const [activeTab, setActiveTab] = useState<"expense" | "income">(prefill?.tab || "expense");
  const [selectedProject, setSelectedProject] = useState<string | null>(null);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [dbProjects, setDbProjects] = useState<{ id: string; name: string; emoji: string; partnerRelationship?: string }[]>([]);
  const [createProjectOpen, setCreateProjectOpen] = useState(false);

  useEffect(() => {
    if (!user) return;
    const loadProjects = async () => {
      // Get projects user owns
      const { data: ownedProjects } = await supabase
        .from("user_projects")
        .select("id, name, emoji");
      
      // Get projects user is member of with relationship
      const { data: memberProjects } = await supabase
        .from("project_members")
        .select("project_id, user_projects(id, name, emoji)")
        .eq("user_id", user.id);
      
      // Get invites to determine relationships
      const { data: invites } = await supabase
        .from("project_invites")
        .select("project_id, relationship, invited_email, invited_by")
        .or(`invited_email.eq.${user.email},invited_by.eq.${user.id}`);
      
      const projectsMap = new Map<string, { id: string; name: string; emoji: string; partnerRelationship?: string }>();
      
      // Add owned projects
      ownedProjects?.forEach(p => {
        const invite = invites?.find(i => i.project_id === p.id && i.invited_by === user.id);
        const rel = invite?.relationship?.toLowerCase();
        let partnerRel: string | undefined;
        if (rel === "husband") partnerRel = "wife";
        else if (rel === "wife") partnerRel = "husband";
        projectsMap.set(p.id, { ...p, partnerRelationship: partnerRel });
      });
      
      // Add member projects
      memberProjects?.forEach(m => {
        const proj = m.user_projects as any;
        if (proj && !projectsMap.has(proj.id)) {
          const invite = invites?.find(i => i.project_id === proj.id && i.invited_email === user.email);
          const rel = invite?.relationship?.toLowerCase();
          projectsMap.set(proj.id, { ...proj, partnerRelationship: rel });
        }
      });
      
      setDbProjects(Array.from(projectsMap.values()));
    };
    loadProjects();
  }, [user]);
  const [customCategories, setCustomCategories] = useState<{ value: string; label: string }[]>([]);
  const [customSources, setCustomSources] = useState<{ value: string; label: string }[]>([]);
  const [newCategory, setNewCategory] = useState("");
  const [showNewCategory, setShowNewCategory] = useState(false);
  const [title, setTitle] = useState(prefill?.title || "");
  const [amount, setAmount] = useState(prefill?.amount?.toString() || "");
  const [date, setDate] = useState(prefill?.date || new Date().toISOString().split("T")[0]);
  const [paymentMethod, setPaymentMethod] = useState<"upi" | "cash" | "savings">("upi");
  const [spendReason, setSpendReason] = useState<string | null>(null);
  const [showExtras, setShowExtras] = useState(false);
  const [categoryPickerOpen, setCategoryPickerOpen] = useState(false);
  const [category, setCategory] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  const allExpenseCategories = [...expenseCategories, ...customCategories];
  const allIncomeSources = [...incomeSources, ...customSources];
  const selectedProjectData = dbProjects.find((p) => p.id === selectedProject);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setUploadedFile(e.target.files[0]);
    }
  };

  const handleSubmit = async () => {
    if (!user) {
      toast.error("Please log in first");
      return;
    }
    if (!title.trim() || !amount) {
      toast.error("Title and amount are required");
      return;
    }

    setSaving(true);
    try {
      const isLentCategory = category?.startsWith("lent-");
      const isGivenToPartner = category?.startsWith("given-");
      const isSavingsCategory = category === "savings";
      
      const { error } = await supabase.from("transactions").insert({
        user_id: user.id,
        title: title.trim(),
        amount: parseFloat(amount),
        type: activeTab,
        category: category || null,
        notes: notes || null,
        payment_method: paymentMethod,
        project_id: selectedProject || null,
        date: date || new Date().toISOString().split("T")[0],
        lent_status: (isLentCategory || isGivenToPartner) ? "waiting" : null,
      });

      if (error) throw error;

      // Auto-add to savings when category is "savings"
      if (isSavingsCategory) {
        const currentMonth = format(new Date(), "MMMM yyyy");
        if (activeTab === "expense") {
          // Expense with savings category = money going TO savings
          await supabase.from("user_savings").insert({
            user_id: user.id,
            amount: parseFloat(amount),
            type: "cash",
            month: currentMonth,
          });
        }
        if (activeTab === "income") {
          // Income with savings category = parking money to savings
          await supabase.from("user_savings").insert({
            user_id: user.id,
            amount: parseFloat(amount),
            type: "cash",
            month: currentMonth,
          });
        }
      }

      toast.success(`${activeTab === "expense" ? "Expense" : "Income"} added!${isSavingsCategory ? " Also added to savings 🐷" : ""}`);
      setTitle("");
      setAmount("");
      setCategory("");
      setNotes("");
      setSelectedProject(null);
      setUploadedFile(null);
      setSpendReason(null);
      setDate(new Date().toISOString().split("T")[0]);
    } catch (err: any) {
      toast.error(err.message || "Failed to save");
    } finally {
      setSaving(false);
    }
  };

  const handleAddCustom = () => {
    if (newCategory.trim()) {
      const val = newCategory.trim().toLowerCase().replace(/[^a-z]/g, "");
      const entry = { value: val || `custom-${Date.now()}`, label: newCategory.trim() };
      if (activeTab === "expense") {
        setCustomCategories((prev) => [...prev, entry]);
      } else {
        setCustomSources((prev) => [...prev, entry]);
      }
      setNewCategory("");
      setShowNewCategory(false);
    }
  };

  const categories = activeTab === "expense" ? allExpenseCategories : allIncomeSources;

  return (
    <div className="px-4 pt-4 pb-24">
      <div className="mx-auto max-w-md space-y-3">
        <h1 className="text-xl font-bold tracking-tight">Add entry</h1>

        {/* Expense / income switch */}
        <div className="flex items-center gap-1 rounded-2xl bg-secondary p-1" aria-label="Entry type">
          <button
            type="button"
            onClick={() => { setActiveTab("expense"); setShowNewCategory(false); }}
            className={`flex flex-1 items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold transition-colors ${
              activeTab === "expense" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"
            }`}
          >
            <TrendingDown className="h-4 w-4" />
            Expense
          </button>
          <button
            type="button"
            onClick={() => { setActiveTab("income"); setShowNewCategory(false); }}
            className={`flex flex-1 items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold transition-colors ${
              activeTab === "income" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"
            }`}
          >
            <TrendingUp className="h-4 w-4" />
            Income
          </button>
        </div>

        {/* Compact date selector */}
        <div className="flex justify-center">
          <Popover>
            <PopoverTrigger asChild>
              <button type="button" className="inline-flex h-9 items-center gap-2 rounded-full px-3 text-sm font-medium text-muted-foreground hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                <CalendarIcon className="h-4 w-4" />
                {date ? format(new Date(date + "T00:00:00"), "PPP") : "Pick a date"}
                <ChevronDown className="h-3.5 w-3.5" />
              </button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="center">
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

        {/* Amount is the primary focus */}
        <section className="rounded-3xl border border-primary/15 bg-card px-4 py-3 text-center shadow-sm" aria-label="Transaction amount">
          <label htmlFor="entry-amount" className="text-xs font-medium uppercase tracking-[0.16em] text-muted-foreground">Amount</label>
          <div className="mx-auto flex h-[4.5rem] w-full max-w-xs items-center justify-center gap-1">
            <span className="shrink-0 text-3xl font-semibold text-muted-foreground" aria-hidden="true">{currencyInfo.symbol}</span>
            <Input
              id="entry-amount"
              aria-label="Amount"
              inputMode="none"
              readOnly
              value={amount}
              placeholder="0"
              className="h-full min-w-0 border-0 bg-transparent px-1 text-center text-5xl font-bold tracking-tight tabular-nums shadow-none focus-visible:ring-0 focus-visible:ring-offset-0"
            />
          </div>
          <p className="text-xs text-muted-foreground">Enter the amount</p>
        </section>

        <Input
          aria-label="Title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={activeTab === "expense" ? "What was this expense for?" : "What was this income for?"}
          className="h-11 rounded-xl text-sm"
        />

        {/* Quick category and payment controls */}
        <div className="grid grid-cols-2 gap-2">
          <div className="min-w-0 rounded-2xl border border-border bg-card p-2">
            <label className="mb-1 block px-1 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
              {activeTab === "expense" ? "Category" : "Source"}
            </label>
            <Popover open={categoryPickerOpen} onOpenChange={setCategoryPickerOpen}>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  className={`flex h-9 w-full items-center justify-between gap-1 rounded-xl px-2 text-left text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                    categoryPickerOpen ? "bg-secondary text-foreground" : "text-foreground hover:bg-secondary"
                  }`}
                >
                  <span className="truncate">
                    {category ? categories.find((c) => c.value === category)?.label || category : "Choose"}
                  </span>
                  <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />
                </button>
              </PopoverTrigger>
              <PopoverContent
                align="start"
                sideOffset={6}
                className="max-h-72 w-[var(--radix-popover-trigger-width)] overflow-y-auto rounded-xl border-border/70 bg-popover/95 p-1.5 shadow-lg backdrop-blur-xl"
              >
                {categories.map((cat) => {
                  const selected = category === cat.value;
                  return (
                    <button
                      key={cat.value}
                      type="button"
                      onClick={() => { setCategory(cat.value); setCategoryPickerOpen(false); }}
                      className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm font-medium ${
                        selected ? "bg-primary/10 text-primary" : "text-foreground hover:bg-secondary"
                      }`}
                    >
                      <span>{cat.label}</span>
                      {selected && <Check className="h-4 w-4 shrink-0" />}
                    </button>
                  );
                })}
              </PopoverContent>
            </Popover>
            {!showNewCategory ? (
              <button
                type="button"
                onClick={() => setShowNewCategory(true)}
                className="mt-1 inline-flex items-center gap-0.5 px-1 text-[10px] font-medium text-primary"
              >
                <Plus className="h-3 w-3" /> Add custom
              </button>
            ) : (
              <div className="mt-1 flex gap-1">
                <Input
                  aria-label="Custom category or source"
                  placeholder={activeTab === "expense" ? "New category" : "New source"}
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                  className="h-8 min-w-0 rounded-lg px-2 text-xs"
                />
                <Button size="sm" variant="secondary" className="h-8 rounded-lg px-2 text-xs" onClick={handleAddCustom}>Add</Button>
                <Button
                  size="icon"
                  variant="ghost"
                  aria-label="Cancel custom category"
                  className="h-8 w-8 shrink-0 rounded-lg"
                  onClick={() => { setShowNewCategory(false); setNewCategory(""); }}
                >
                  <X className="h-3.5 w-3.5" />
                </Button>
              </div>
            )}
          </div>

          <div className="min-w-0 rounded-2xl border border-border bg-card p-2">
            <span className="mb-1 block px-1 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">Paid with</span>
            <div className="flex h-9 items-center gap-0.5 rounded-xl bg-secondary p-1">
              <button
                type="button"
                onClick={() => setPaymentMethod("upi")}
                className={`flex-1 rounded-lg px-1 py-2 text-[10px] font-semibold ${paymentMethod === "upi" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"}`}
              >UPI</button>
              <button
                type="button"
                onClick={() => setPaymentMethod("cash")}
                className={`flex-1 rounded-lg px-1 py-2 text-[10px] font-semibold ${paymentMethod === "cash" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"}`}
              >Cash</button>
              {activeTab === "expense" && (
                <button
                  type="button"
                  onClick={() => setPaymentMethod("savings")}
                  className={`flex-1 rounded-lg px-1 py-2 text-[10px] font-semibold ${paymentMethod === "savings" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"}`}
                >Save</button>
              )}
            </div>
          </div>
        </div>

        {/* Large, touch-friendly amount keypad */}
        <div className="grid grid-cols-3 gap-2" aria-label="Amount keypad">
          {amountKeys.map((key) => (
            <button
              key={key}
              type="button"
              aria-label={key === "backspace" ? "Delete last digit" : key === "." ? "Decimal point" : key}
              onClick={() => setAmount((current) => applyAmountKey(current, key))}
              className="flex h-12 items-center justify-center rounded-2xl border border-border/70 bg-secondary text-2xl font-semibold text-foreground active:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-14"
            >
              {key === "backspace" ? <Delete className="h-5 w-5" /> : key}
            </button>
          ))}
        </div>

        {/* Less-used fields remain available without competing with the amount */}
        <div>
          <button
            type="button"
            aria-expanded={showExtras}
            onClick={() => setShowExtras(!showExtras)}
            className="flex h-8 w-full items-center justify-center gap-1 text-xs font-medium text-muted-foreground"
          >
            <ChevronDown className={`h-3.5 w-3.5 transition-transform ${showExtras ? "rotate-180" : ""}`} />
            {showExtras ? "Hide details" : "More details, notes & receipt"}
          </button>

          {showExtras && (
            <div className="space-y-3 rounded-2xl border border-border bg-card p-3">
              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label className="text-xs font-medium text-muted-foreground">Project</label>
                  {activeTab === "expense" && selectedProjectData?.partnerRelationship && (
                    <button
                      type="button"
                      onClick={() => {
                        const rel = selectedProjectData.partnerRelationship;
                        setCategory(`given-${rel}`);
                        setTitle(`Given to ${rel?.charAt(0).toUpperCase()}${rel?.slice(1)}`);
                      }}
                      className="text-[10px] font-medium text-primary hover:underline"
                    >
                      💕 Given to {selectedProjectData.partnerRelationship?.charAt(0).toUpperCase()}{selectedProjectData.partnerRelationship?.slice(1)}
                    </button>
                  )}
                </div>
                {selectedProjectData ? (
                  <div className="flex items-center gap-2 rounded-xl border border-primary/20 bg-primary/10 p-2">
                    <span className="text-base">{selectedProjectData.emoji}</span>
                    <span className="flex-1 text-sm font-medium">{selectedProjectData.name}</span>
                    <button
                      type="button"
                      aria-label="Remove project"
                      onClick={() => setSelectedProject(null)}
                      className="flex h-6 w-6 items-center justify-center rounded-full bg-muted"
                    ><X className="h-3 w-3" /></button>
                  </div>
                ) : (
                  <div className="grid grid-cols-3 gap-1">
                    {dbProjects.map((p) => (
                      <button
                        type="button"
                        key={p.id}
                        onClick={() => setSelectedProject(p.id)}
                        className={`flex min-w-0 items-center gap-1 rounded-lg border p-1.5 text-left ${
                          selectedProject === p.id ? "border-primary bg-primary/10 ring-1 ring-primary/30" : "border-border bg-background"
                        }`}
                      >
                        <span className="text-sm">{p.emoji}</span>
                        <span className="truncate text-[10px] font-medium">{p.name}</span>
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => setCreateProjectOpen(true)}
                      className="flex items-center gap-1 rounded-lg border border-dashed border-border p-1.5 text-muted-foreground"
                    ><Plus className="h-3.5 w-3.5" /><span className="text-[10px] font-medium">New</span></button>
                  </div>
                )}
              </div>

              {activeTab === "expense" && (
                <div>
                  <label className="text-xs font-medium text-muted-foreground">Why this spend?</label>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    {spendingReasons.map((reason) => (
                      <button
                        type="button"
                        key={reason.value}
                        onClick={() => setSpendReason(spendReason === reason.value ? null : reason.value)}
                        className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold ${
                          spendReason === reason.value ? "border-primary bg-primary/15 text-primary shadow-sm" : "border-border bg-background text-muted-foreground"
                        }`}
                      >{reason.label}</button>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <label className="text-xs font-medium text-muted-foreground">Notes</label>
                <Textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder={activeTab === "expense" ? "Notes about this expense..." : "Notes about this income..."}
                  className="mt-1 min-h-[50px] resize-none rounded-xl text-sm"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-muted-foreground">{activeTab === "expense" ? "Upload Bill" : "Upload Proof"}</label>
                <div className="mt-1">
                  {uploadedFile ? (
                    <div className="flex items-center gap-2 rounded-xl border border-border bg-secondary p-2">
                      <Upload className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                      <span className="flex-1 truncate text-xs">{uploadedFile.name}</span>
                      <button
                        type="button"
                        aria-label="Remove uploaded file"
                        onClick={() => setUploadedFile(null)}
                        className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-muted"
                      ><X className="h-2.5 w-2.5" /></button>
                    </div>
                  ) : (
                    <label className="flex cursor-pointer items-center gap-2 rounded-xl border-2 border-dashed border-border p-2.5 hover:border-primary/40">
                      <Upload className="h-4 w-4 text-muted-foreground" />
                      <span className="text-xs text-muted-foreground">{activeTab === "expense" ? "Tap to upload receipt" : "Tap to upload proof"}</span>
                      <input type="file" accept="image/*,.pdf" onChange={handleFileUpload} className="hidden" />
                    </label>
                  )}
                </div>
              </div>

              {activeTab === "income" && (
                <Button
                  variant="outline"
                  className="h-11 w-full rounded-xl border-primary/30 text-sm font-semibold text-primary hover:bg-primary/5"
                  onClick={async () => {
                    if (!user || !amount) {
                      toast.error("Enter an amount first");
                      return;
                    }
                    setSaving(true);
                    try {
                      const currentMonth = format(new Date(), "MMMM yyyy");
                      const { error } = await supabase.from("transactions").insert({
                        user_id: user.id,
                        title: title.trim() || "Parked to Savings",
                        amount: parseFloat(amount),
                        type: "income",
                        category: "savings",
                        payment_method: paymentMethod,
                        date: date || new Date().toISOString().split("T")[0],
                      });
                      if (error) throw error;
                      await supabase.from("user_savings").insert({
                        user_id: user.id,
                        amount: parseFloat(amount),
                        type: "cash",
                        month: currentMonth,
                      });
                      toast.success("Saved as income & parked to savings! 🐷");
                      setAmount("");
                      setTitle("");
                      setCategory("");
                      setNotes("");
                      setDate("");
                    } catch (err: any) {
                      toast.error(err.message || "Failed to park savings");
                    } finally {
                      setSaving(false);
                    }
                  }}
                  disabled={saving || !amount}
                >
                  <PiggyBank className="mr-2 h-4 w-4" /> Park to Savings
                </Button>
              )}
            </div>
          )}
        </div>

        <Button className="h-12 w-full rounded-2xl text-base font-semibold shadow-sm" onClick={handleSubmit} disabled={saving}>
          {saving ? "Saving..." : activeTab === "expense" ? "Add Expense" : "Add Income"}
        </Button>
      </div>
      <CreateProjectDialog
        open={createProjectOpen}
        onOpenChange={setCreateProjectOpen}
        onCreated={(project) => {
          setDbProjects((prev) => [...prev, project]);
          setSelectedProject(project.id);
        }}
      />
    </div>
  );
}
