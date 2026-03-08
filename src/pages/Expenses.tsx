import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, Search, Filter, Upload, X, Check } from "lucide-react";
import { recentExpenses, projects, formatINR } from "@/lib/mock-data";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const defaultCategories = [
  { value: "food", label: "🍽️ Food" },
  { value: "transport", label: "🚗 Transport" },
  { value: "utilities", label: "⚡ Utilities" },
  { value: "entertainment", label: "🎬 Entertainment" },
  { value: "supplies", label: "📦 Supplies" },
  { value: "software", label: "🛠️ Software" },
  { value: "other", label: "📋 Other" },
];

export default function Expenses() {
  const [showAdd, setShowAdd] = useState(false);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [selectedProject, setSelectedProject] = useState<string | null>(null);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [customCategories, setCustomCategories] = useState<{ value: string; label: string }[]>([]);
  const [newCategory, setNewCategory] = useState("");
  const [showNewCategory, setShowNewCategory] = useState(false);

  const allCategories = [...defaultCategories, ...customCategories];

  const filtered = recentExpenses.filter((e) => {
    if (filter !== "all" && e.projectName?.toLowerCase() !== filter) return false;
    if (search && !e.title.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const selectedProjectData = projects.find((p) => p.id === selectedProject);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setUploadedFile(e.target.files[0]);
    }
  };

  const handleClose = () => {
    setShowAdd(false);
    setSelectedProject(null);
    setUploadedFile(null);
  };

  return (
    <div className="px-4 pt-12 pb-24 space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold tracking-tight">Expenses</h1>
      </div>

      {/* Search & Filter */}
      <div className="flex gap-2">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search expenses..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 rounded-xl bg-card border-border"
          />
        </div>
        <Select value={filter} onValueChange={setFilter}>
          <SelectTrigger className="w-auto rounded-xl bg-card border-border gap-1.5">
            <Filter className="h-4 w-4" />
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All</SelectItem>
            <SelectItem value="office">Office</SelectItem>
            <SelectItem value="family">Family</SelectItem>
            <SelectItem value="personal">Personal</SelectItem>
            <SelectItem value="part-time">Part-time</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Expense List */}
      <div className="space-y-2">
        <AnimatePresence>
          {filtered.map((expense, i) => (
            <motion.div
              key={expense.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, x: -50 }}
              transition={{ delay: i * 0.03 }}
              className="glass-card rounded-xl p-3.5 flex items-center gap-3"
            >
              <div className="h-11 w-11 rounded-xl bg-secondary flex items-center justify-center text-xl">
                {expense.icon}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-sm">{expense.title}</p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {expense.category} · {expense.paidBy} · {expense.date}
                </p>
              </div>
              <div className="text-right">
                <p className="font-semibold text-sm expense-amount-negative">
                  -{formatINR(expense.amount)}
                </p>
                {expense.projectName && (
                  <span className="text-[10px] bg-secondary text-secondary-foreground px-1.5 py-0.5 rounded-full">
                    {expense.projectName}
                  </span>
                )}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
        {filtered.length === 0 && (
          <div className="text-center py-12 text-muted-foreground">
            <p className="text-sm">No expenses found</p>
          </div>
        )}
      </div>

      {/* Floating Add Button - Bottom Center */}
      <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-40">
        <Button
          size="lg"
          className="rounded-full h-14 px-8 text-base font-bold shadow-lg shadow-primary/30 gap-2"
          onClick={() => setShowAdd(true)}
        >
          <Plus className="h-5 w-5" /> Add Expense
        </Button>
      </div>

      {/* Add Expense Dialog */}
      <Dialog open={showAdd} onOpenChange={handleClose}>
        <DialogContent className="max-w-sm mx-auto rounded-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Add Expense</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 mt-2">
            <div>
              <label className="text-sm font-medium text-muted-foreground">Title</label>
              <Input placeholder="e.g. Team Lunch" className="mt-1.5 rounded-xl" />
            </div>
            <div>
              <label className="text-sm font-medium text-muted-foreground">Amount (₹)</label>
              <Input type="number" placeholder="0" className="mt-1.5 rounded-xl text-2xl font-bold h-14" />
            </div>

            {/* Project - Button style selector */}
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

            <div>
              <label className="text-sm font-medium text-muted-foreground">Category</label>
              <Select>
                <SelectTrigger className="mt-1.5 rounded-xl">
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {allCategories.map((cat) => (
                    <SelectItem key={cat.value} value={cat.value}>{cat.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {!showNewCategory ? (
                <button
                  onClick={() => setShowNewCategory(true)}
                  className="mt-1.5 text-xs text-primary font-medium flex items-center gap-1"
                >
                  <Plus className="h-3 w-3" /> Add custom category
                </button>
              ) : (
                <div className="mt-1.5 flex gap-2">
                  <Input
                    placeholder="e.g. 🎓 Education"
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    className="rounded-xl text-sm h-9"
                  />
                  <Button
                    size="sm"
                    variant="secondary"
                    className="rounded-xl h-9 shrink-0"
                    onClick={() => {
                      if (newCategory.trim()) {
                        const val = newCategory.trim().toLowerCase().replace(/[^a-z]/g, "");
                        setCustomCategories((prev) => [...prev, { value: val || `custom-${Date.now()}`, label: newCategory.trim() }]);
                        setNewCategory("");
                        setShowNewCategory(false);
                      }
                    }}
                  >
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
                placeholder="Add any notes about this expense..."
                className="mt-1.5 rounded-xl min-h-[70px] resize-none"
              />
            </div>

            {/* Upload Bill */}
            <div>
              <label className="text-sm font-medium text-muted-foreground">Upload Bill</label>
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
                    <span className="text-xs text-muted-foreground">Tap to upload receipt or bill</span>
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

            <Button className="w-full rounded-xl h-12 text-base font-semibold" onClick={handleClose}>
              Add Expense
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
