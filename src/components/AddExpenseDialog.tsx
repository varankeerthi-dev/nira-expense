import { useState, useEffect } from "react";
import { Plus, Upload, X, Check } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

const defaultCategories = [
  { value: "food", label: "🍽️ Food" },
  { value: "transport", label: "🚗 Transport" },
  { value: "utilities", label: "⚡ Utilities" },
  { value: "entertainment", label: "🎬 Entertainment" },
  { value: "supplies", label: "📦 Supplies" },
  { value: "software", label: "🛠️ Software" },
  { value: "other", label: "📋 Other" },
];

interface AddExpenseDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function AddExpenseDialog({ open, onOpenChange }: AddExpenseDialogProps) {
  const { user } = useAuth();
  const [selectedProject, setSelectedProject] = useState<string | null>(null);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [customCategories, setCustomCategories] = useState<{ value: string; label: string }[]>([]);
  const [newCategory, setNewCategory] = useState("");
  const [showNewCategory, setShowNewCategory] = useState(false);
  const [projects, setProjects] = useState<{ id: string; name: string; emoji: string }[]>([]);

  useEffect(() => {
    if (!user) return;
    supabase.from("user_projects").select("id, name, emoji").then(({ data }) => {
      if (data) setProjects(data);
    });
  }, [user]);

  const allCategories = [...defaultCategories, ...customCategories];
  const selectedProjectData = projects.find((p) => p.id === selectedProject);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setUploadedFile(e.target.files[0]);
    }
  };

  const handleClose = () => {
    onOpenChange(false);
    setSelectedProject(null);
    setUploadedFile(null);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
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
            <label className="text-sm font-medium text-muted-foreground">Expense Account</label>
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
  );
}
