import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Plus, Upload, X, Check, TrendingDown, TrendingUp, ChevronDown } from "lucide-react";
import { projects } from "@/lib/mock-data";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useLocation } from "react-router-dom";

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
  { value: "refund", label: "🔄 Refund" },
  { value: "other", label: "📋 Other" },
];

export default function Expenses() {
  const location = useLocation();
  const prefill = (location.state as any)?.prefill;

  const [activeTab, setActiveTab] = useState<"expense" | "income">(prefill?.tab || "expense");
  const [selectedProject, setSelectedProject] = useState<string | null>(null);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [customCategories, setCustomCategories] = useState<{ value: string; label: string }[]>([]);
  const [customSources, setCustomSources] = useState<{ value: string; label: string }[]>([]);
  const [newCategory, setNewCategory] = useState("");
  const [showNewCategory, setShowNewCategory] = useState(false);
  const [title, setTitle] = useState(prefill?.title || "");
  const [amount, setAmount] = useState(prefill?.amount?.toString() || "");
  const [date, setDate] = useState(prefill?.date || "");
  const [paymentMethod, setPaymentMethod] = useState<"upi" | "cash">("upi");
  const [spendReason, setSpendReason] = useState<string | null>(null);
  const [showExtras, setShowExtras] = useState(false);

  const allExpenseCategories = [...expenseCategories, ...customCategories];
  const allIncomeSources = [...incomeSources, ...customSources];
  const selectedProjectData = projects.find((p) => p.id === selectedProject);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setUploadedFile(e.target.files[0]);
    }
  };

  const handleSubmit = () => {
    setSelectedProject(null);
    setUploadedFile(null);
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
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-5"
      >
        {/* Tab Switcher */}
        <div className="flex items-center gap-1 p-1 rounded-xl bg-secondary">
          <button
            onClick={() => { setActiveTab("expense"); setShowNewCategory(false); }}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-semibold transition-all ${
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
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-semibold transition-all ${
              activeTab === "income"
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground"
            }`}
          >
            <TrendingUp className="h-4 w-4" />
            Income
          </button>
        </div>

        {/* Title */}
        <div>
          <label className="text-sm font-medium text-muted-foreground">Title</label>
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={activeTab === "expense" ? "e.g. Team Lunch" : "e.g. Monthly Salary"}
            className="mt-1.5 rounded-xl"
          />
        </div>

        {/* Amount */}
        <div>
          <label className="text-sm font-medium text-muted-foreground">Amount (₹)</label>
          <Input
            type="number"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0"
            className="mt-1.5 rounded-xl text-2xl font-bold h-14"
          />
          {/* UPI / Cash Toggle */}
          <div className="mt-2 flex items-center gap-2 p-1 rounded-xl bg-secondary w-fit">
            <button
              onClick={() => setPaymentMethod("upi")}
              className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                paymentMethod === "upi"
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground"
              }`}
            >
              📱 UPI
            </button>
            <button
              onClick={() => setPaymentMethod("cash")}
              className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                paymentMethod === "cash"
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground"
              }`}
            >
              💵 Cash
            </button>
          </div>
        </div>

        {/* Date (show if pre-filled from SMS) */}
        {date && (
          <div>
            <label className="text-sm font-medium text-muted-foreground">Date</label>
            <Input
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="mt-1.5 rounded-xl"
            />
          </div>
        )}

        {/* Project */}
        <div>
          <label className="text-sm font-medium text-muted-foreground">Project</label>
          {selectedProjectData && (
            <div className="mt-1.5 flex items-center gap-2 p-2.5 rounded-xl bg-primary/10 border border-primary/20">
              <span className="text-lg">{selectedProjectData.emoji}</span>
              <span className="font-medium text-sm flex-1">{selectedProjectData.name}</span>
              <button
                onClick={() => setSelectedProject(null)}
                className="h-5 w-5 rounded-full bg-muted flex items-center justify-center"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          )}
          <div className="mt-2 grid grid-cols-2 gap-1.5">
            {projects.map((p) => (
              <button
                key={p.id}
                onClick={() => setSelectedProject(p.id)}
                className={`flex items-center gap-1.5 p-2 rounded-xl border text-left transition-all ${
                  selectedProject === p.id
                    ? "border-primary bg-primary/10 ring-1 ring-primary/30"
                    : "border-border bg-card hover:border-primary/40"
                }`}
              >
                <span className="text-base">{p.emoji}</span>
                <span className="font-medium truncate text-xs">{p.name}</span>
                {selectedProject === p.id && (
                  <Check className="h-3.5 w-3.5 text-primary ml-auto shrink-0" />
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Category / Source */}
        <div>
          <label className="text-sm font-medium text-muted-foreground">
            {activeTab === "expense" ? "Category" : "Source"}
          </label>
          <Select>
            <SelectTrigger className="mt-1.5 rounded-xl">
              <SelectValue placeholder={activeTab === "expense" ? "Select category" : "Select source"} />
            </SelectTrigger>
            <SelectContent>
              {categories.map((cat) => (
                <SelectItem key={cat.value} value={cat.value}>{cat.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          {!showNewCategory ? (
            <button
              onClick={() => setShowNewCategory(true)}
              className="mt-1.5 text-xs text-primary font-medium flex items-center gap-1"
            >
              <Plus className="h-3 w-3" /> Add custom {activeTab === "expense" ? "category" : "source"}
            </button>
          ) : (
            <div className="mt-1.5 flex gap-2">
              <Input
                placeholder={activeTab === "expense" ? "e.g. 🎓 Education" : "e.g. 🏠 Rent Income"}
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                className="rounded-xl text-sm h-9"
              />
              <Button size="sm" variant="secondary" className="rounded-xl h-9 shrink-0" onClick={handleAddCustom}>
                Add
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className="rounded-xl h-9 shrink-0 px-2"
                onClick={() => { setShowNewCategory(false); setNewCategory(""); }}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          )}
        </div>

        {/* Notes */}
        <div>
          <label className="text-sm font-medium text-muted-foreground">Notes</label>
          <Textarea
            placeholder={activeTab === "expense" ? "Add any notes about this expense..." : "Add any notes about this income..."}
            className="mt-1.5 rounded-xl min-h-[70px] resize-none"
          />
        </div>

        {/* Upload Bill (expense only) / Upload Proof (income) */}
        <div>
          <label className="text-sm font-medium text-muted-foreground">
            {activeTab === "expense" ? "Upload Bill" : "Upload Proof"}
          </label>
          <div className="mt-1.5">
            {uploadedFile ? (
              <div className="flex items-center gap-2 p-3 rounded-xl bg-secondary border border-border">
                <Upload className="h-4 w-4 text-muted-foreground shrink-0" />
                <span className="text-sm truncate flex-1">{uploadedFile.name}</span>
                <button
                  onClick={() => setUploadedFile(null)}
                  className="h-5 w-5 rounded-full bg-muted flex items-center justify-center shrink-0"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            ) : (
              <label className="flex flex-col items-center gap-2 p-4 rounded-xl border-2 border-dashed border-border hover:border-primary/40 cursor-pointer transition-colors">
                <Upload className="h-6 w-6 text-muted-foreground" />
                <span className="text-xs text-muted-foreground">
                  {activeTab === "expense" ? "Tap to upload receipt or bill" : "Tap to upload payment proof"}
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

        {/* Submit */}
        <Button className="w-full rounded-xl h-12 text-base font-semibold" onClick={handleSubmit}>
          {activeTab === "expense" ? "Add Expense" : "Add Income"}
        </Button>
      </motion.div>
    </div>
  );
}
