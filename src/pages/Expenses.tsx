import { useState, useEffect } from "react";
import { Plus, Upload, X, Check, TrendingDown, TrendingUp, ChevronDown, PiggyBank, CalendarIcon } from "lucide-react";
import { format } from "date-fns";
import { CreateProjectDialog } from "@/components/CreateProjectDialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useLocation, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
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

export default function Expenses() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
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
    <div className="px-4 pt-10 pb-24">
      <div className="space-y-3">
        {/* Tab Switcher */}
        <div className="flex items-center gap-1 p-1 rounded-xl bg-secondary">
          <button
            onClick={() => { setActiveTab("expense"); setShowNewCategory(false); }}
            className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-semibold transition-all ${
              activeTab === "expense"
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground"
            }`}
          >
            <TrendingDown className="h-4 w-4" />
            Expense
          </button>
          <button
            onClick={() => { setActiveTab("income"); setShowNewCategory(false); }}
            className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-semibold transition-all ${
              activeTab === "income"
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground"
            }`}
          >
            <TrendingUp className="h-4 w-4" />
            Income
          </button>
        </div>

        {/* Title + Amount row */}
        <div className="grid grid-cols-5 gap-2">
          <div className="col-span-3">
            <label className="text-xs font-medium text-muted-foreground">Title</label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={activeTab === "expense" ? "e.g. Team Lunch" : "e.g. Salary"}
              className="mt-1 rounded-xl h-11"
            />
          </div>
          <div className="col-span-2">
            <label className="text-xs font-medium text-muted-foreground">Amount</label>
            <Input
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0"
              className="mt-1 rounded-xl text-lg font-bold h-11"
            />
          </div>
        </div>

        {/* Payment Method */}
        <div className="flex items-center gap-1 p-1 rounded-xl bg-secondary w-fit overflow-x-auto max-w-full">
          <button
            onClick={() => setPaymentMethod("upi")}
            className={`px-2 py-1 shrink-0 rounded-lg text-[10px] font-semibold transition-all ${
              paymentMethod === "upi"
                ? "bg-primary text-primary-foreground shadow-sm"
                : "text-muted-foreground"
            }`}
          >
            📱 UPI
          </button>
          <button
            onClick={() => setPaymentMethod("cash")}
            className={`px-2 py-1 shrink-0 rounded-lg text-[10px] font-semibold transition-all ${
              paymentMethod === "cash"
                ? "bg-primary text-primary-foreground shadow-sm"
                : "text-muted-foreground"
            }`}
          >
            💵 Cash
          </button>
          {activeTab === "expense" && (
            <button
              onClick={() => setPaymentMethod("savings")}
              className={`px-2 py-1 shrink-0 rounded-lg text-[10px] font-semibold transition-all ${
                paymentMethod === "savings"
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "text-muted-foreground"
              }`}
            >
              💰 From Savings
            </button>
          )}
        </div>

        {/* Date Picker */}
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
          <label className="text-xs font-medium text-muted-foreground">Expense Account</label>
          {selectedProjectData ? (
            <div className="mt-1 flex items-center gap-2 p-2 rounded-xl bg-primary/10 border border-primary/20">
              <span className="text-base">{selectedProjectData.emoji}</span>
              <span className="font-medium text-sm flex-1">{selectedProjectData.name}</span>
              <button
                onClick={() => setSelectedProject(null)}
                className="h-5 w-5 rounded-full bg-muted flex items-center justify-center"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          ) : (
            <div className="mt-1 grid grid-cols-3 gap-1">
              {dbProjects.map((p) => (
                <button
                  key={p.id}
                  onClick={() => setSelectedProject(p.id)}
                  className={`flex items-center gap-1 p-1.5 rounded-lg border text-left transition-all ${
                    selectedProject === p.id
                      ? "border-primary bg-primary/10 ring-1 ring-primary/30"
                      : "border-border bg-card hover:border-primary/40"
                  }`}
                >
                  <span className="text-sm">{p.emoji}</span>
                  <span className="font-medium truncate text-[10px]">{p.name}</span>
                </button>
              ))}
              <button
                onClick={() => setCreateProjectOpen(true)}
                className="flex items-center gap-1 p-1.5 rounded-lg border border-dashed border-border text-muted-foreground hover:border-primary/40 transition-all"
              >
                <Plus className="h-3.5 w-3.5" />
                <span className="text-[10px] font-medium">New</span>
              </button>
            </div>
          )}
        </div>

        {/* Category / Source */}
        <div>
          <div className="flex items-center justify-between">
            <label className="text-xs font-medium text-muted-foreground">
              {activeTab === "expense" ? "Category" : "Source"}
            </label>
            {activeTab === "expense" && selectedProjectData?.partnerRelationship && (
              <button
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
          <Popover open={categoryPickerOpen} onOpenChange={setCategoryPickerOpen}>
            <PopoverTrigger asChild>
              <button
                className={`mt-1 w-full h-10 rounded-xl border bg-card px-3 flex items-center justify-between text-sm transition-all duration-200 hover:border-primary/50 hover:bg-secondary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 ${
                  categoryPickerOpen ? "border-primary ring-2 ring-primary/20" : "border-border"
                }`}
              >
                <span className={category ? "text-foreground font-medium" : "text-muted-foreground"}>
                  {category ? categories.find(c => c.value === category)?.label || category : (activeTab === "expense" ? "Select category" : "Select source")}
                </span>
                <ChevronDown
                  className={`h-4 w-4 text-muted-foreground transition-transform duration-200 ${
                    categoryPickerOpen ? "rotate-180 text-primary" : ""
                  }`}
                />
              </button>
            </PopoverTrigger>
            <PopoverContent
              align="start"
              sideOffset={6}
              className="p-1.5 rounded-xl w-[var(--radix-popover-trigger-width)] max-h-72 overflow-y-auto shadow-lg border-border/70 bg-popover/95 backdrop-blur-xl"
            >
              {categories.map((cat, i) => {
                const selected = category === cat.value;
                return (
                  <button
                    key={cat.value}
                    onClick={() => { setCategory(cat.value); setCategoryPickerOpen(false); }}
                    style={{ animationDelay: `${i * 15}ms` }}
                    className={`group w-full text-left px-3 py-2 rounded-lg text-sm font-medium flex items-center justify-between transition-all duration-150 animate-fade-in ${
                      selected
                        ? "bg-primary/10 text-primary"
                        : "text-foreground hover:bg-secondary hover:translate-x-0.5"
                    }`}
                  >
                    <span>{cat.label}</span>
                    {selected ? (
                      <Check className="h-4 w-4 shrink-0" />
                    ) : (
                      <span className="h-4 w-4 shrink-0 opacity-0 group-hover:opacity-40 transition-opacity">
                        <Check className="h-4 w-4" />
                      </span>
                    )}
                  </button>
                );
              })}
            </PopoverContent>
          </Popover>
          {!showNewCategory ? (
            <button
              onClick={() => setShowNewCategory(true)}
              className="mt-1 text-[10px] text-primary font-medium flex items-center gap-0.5"
            >
              <Plus className="h-2.5 w-2.5" /> Add custom
            </button>
          ) : (
            <div className="mt-1 flex gap-1.5">
              <Input
                placeholder={activeTab === "expense" ? "e.g. 🎓 Education" : "e.g. 🏠 Rent"}
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                className="rounded-xl text-xs h-8"
              />
              <Button size="sm" variant="secondary" className="rounded-xl h-8 text-xs shrink-0" onClick={handleAddCustom}>
                Add
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className="rounded-xl h-8 shrink-0 px-1.5"
                onClick={() => { setShowNewCategory(false); setNewCategory(""); }}
              >
                <X className="h-3.5 w-3.5" />
              </Button>
            </div>
          )}
        </div>

        {/* Spending Reason - expense only */}
        {activeTab === "expense" && (
          <div>
            <label className="text-xs font-medium text-muted-foreground">Why this spend?</label>
            <div className="mt-1 flex flex-wrap gap-1.5">
              {spendingReasons.map((r) => (
                <button
                  key={r.value}
                  onClick={() => setSpendReason(spendReason === r.value ? null : r.value)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-all ${
                    spendReason === r.value
                      ? "border-primary bg-primary/15 text-primary shadow-sm"
                      : "border-border bg-card text-muted-foreground hover:border-primary/40"
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Collapsible extras: Notes + Upload */}
        <button
          onClick={() => setShowExtras(!showExtras)}
          className="flex items-center gap-1 text-xs text-muted-foreground font-medium w-full"
        >
          <ChevronDown className={`h-3.5 w-3.5 transition-transform ${showExtras ? "rotate-180" : ""}`} />
          {showExtras ? "Hide" : "Add"} notes & receipt
        </button>

        {showExtras && (
          <div className="space-y-3">
            <div>
              <label className="text-xs font-medium text-muted-foreground">Notes</label>
              <Textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={activeTab === "expense" ? "Notes about this expense..." : "Notes about this income..."}
                className="mt-1 rounded-xl min-h-[50px] resize-none text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground">
                {activeTab === "expense" ? "Upload Bill" : "Upload Proof"}
              </label>
              <div className="mt-1">
                {uploadedFile ? (
                  <div className="flex items-center gap-2 p-2 rounded-xl bg-secondary border border-border">
                    <Upload className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                    <span className="text-xs truncate flex-1">{uploadedFile.name}</span>
                    <button
                      onClick={() => setUploadedFile(null)}
                      className="h-4 w-4 rounded-full bg-muted flex items-center justify-center shrink-0"
                    >
                      <X className="h-2.5 w-2.5" />
                    </button>
                  </div>
                ) : (
                  <label className="flex items-center gap-2 p-2.5 rounded-xl border-2 border-dashed border-border hover:border-primary/40 cursor-pointer transition-colors">
                    <Upload className="h-4 w-4 text-muted-foreground" />
                    <span className="text-xs text-muted-foreground">
                      {activeTab === "expense" ? "Tap to upload receipt" : "Tap to upload proof"}
                    </span>
                    <input
                      type="file"
                      accept="image/*,.pdf"
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                  </label>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Park to Savings - income only */}
        {activeTab === "income" && (
          <Button
            variant="outline"
            className="w-full rounded-xl h-11 text-sm font-semibold border-primary/30 text-primary hover:bg-primary/5"
            onClick={async () => {
              if (!user || !amount) {
                toast.error("Enter an amount first");
                return;
              }
              setSaving(true);
              try {
                const currentMonth = format(new Date(), "MMMM yyyy");
                // 1. Save as income transaction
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

                // 2. Also park to user_savings (auto-create month entry)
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
            <PiggyBank className="h-4 w-4 mr-2" />
            Park to Savings
          </Button>
        )}

        {/* Submit */}
        <Button className="w-full rounded-xl h-11 text-base font-semibold" onClick={handleSubmit} disabled={saving}>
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
