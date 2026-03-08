import { useState } from "react";
import { Camera, Loader2, Trash2, Plus, Check } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

interface ExtractedExpense {
  title: string;
  amount: number;
  date: string;
  category: string;
  selected: boolean;
}

interface ScreenshotExpenseDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectId?: string | null;
}

const categoryLabels: Record<string, string> = {
  food: "🍽️ Food",
  transport: "🚗 Transport",
  utilities: "⚡ Utilities",
  entertainment: "🎬 Entertainment",
  supplies: "📦 Supplies",
  software: "🛠️ Software",
  other: "📋 Other",
};

export function ScreenshotExpenseDialog({ open, onOpenChange, projectId }: ScreenshotExpenseDialogProps) {
  const { user } = useAuth();
  const [extracting, setExtracting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [expenses, setExpenses] = useState<ExtractedExpense[]>([]);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setPreviewUrl(URL.createObjectURL(file));
    setExtracting(true);
    setExpenses([]);

    try {
      // Convert to base64
      const buffer = await file.arrayBuffer();
      const bytes = new Uint8Array(buffer);
      let binary = "";
      for (let i = 0; i < bytes.length; i++) {
        binary += String.fromCharCode(bytes[i]);
      }
      const base64 = btoa(binary);

      const { data, error } = await supabase.functions.invoke("extract-expenses", {
        body: { imageBase64: base64, mimeType: file.type },
      });

      if (error) throw error;

      const txns = (data?.transactions || []).map((t: any) => ({
        ...t,
        selected: true,
      }));

      if (txns.length === 0) {
        toast.error("No transactions found in this screenshot");
      } else {
        toast.success(`Found ${txns.length} transaction(s)`);
      }

      setExpenses(txns);
    } catch (err: any) {
      console.error(err);
      toast.error(err.message || "Failed to extract expenses");
    } finally {
      setExtracting(false);
    }
  };

  const toggleSelect = (index: number) => {
    setExpenses((prev) =>
      prev.map((e, i) => (i === index ? { ...e, selected: !e.selected } : e))
    );
  };

  const updateExpense = (index: number, field: keyof ExtractedExpense, value: any) => {
    setExpenses((prev) =>
      prev.map((e, i) => (i === index ? { ...e, [field]: value } : e))
    );
  };

  const removeExpense = (index: number) => {
    setExpenses((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSaveAll = async () => {
    if (!user) {
      toast.error("Please log in to save expenses");
      return;
    }

    const selected = expenses.filter((e) => e.selected);
    if (selected.length === 0) {
      toast.error("No expenses selected");
      return;
    }

    setSaving(true);
    try {
      const rows = selected.map((e) => ({
        title: e.title,
        amount: e.amount,
        date: e.date,
        category: e.category,
        type: "expense" as const,
        user_id: user.id,
        project_id: projectId || null,
      }));

      const { error } = await supabase.from("transactions").insert(rows);
      if (error) throw error;

      toast.success(`${selected.length} expense(s) added!`);
      handleClose();
    } catch (err: any) {
      console.error(err);
      toast.error(err.message || "Failed to save expenses");
    } finally {
      setSaving(false);
    }
  };

  const handleClose = () => {
    onOpenChange(false);
    setExpenses([]);
    setPreviewUrl(null);
  };

  const selectedCount = expenses.filter((e) => e.selected).length;

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-sm mx-auto rounded-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Camera className="h-5 w-5 text-primary" />
            Scan Screenshot
          </DialogTitle>
        </DialogHeader>

        {/* Upload area */}
        {!previewUrl && (
          <label className="flex flex-col items-center gap-3 p-8 rounded-xl border-2 border-dashed border-border hover:border-primary/40 cursor-pointer transition-colors">
            <Camera className="h-10 w-10 text-muted-foreground" />
            <span className="text-sm text-muted-foreground text-center">
              Upload a GPay, PhonePe, or any UPI screenshot
            </span>
            <span className="text-xs text-muted-foreground/60">
              We'll extract dates & amounts automatically
            </span>
            <input
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleFileSelect}
              className="hidden"
            />
          </label>
        )}

        {/* Preview */}
        {previewUrl && (
          <div className="rounded-xl overflow-hidden border border-border max-h-40">
            <img src={previewUrl} alt="Screenshot" className="w-full h-full object-cover" />
          </div>
        )}

        {/* Loading */}
        {extracting && (
          <div className="flex items-center gap-3 p-4 rounded-xl bg-secondary">
            <Loader2 className="h-5 w-5 animate-spin text-primary" />
            <span className="text-sm text-muted-foreground">Extracting transactions...</span>
          </div>
        )}

        {/* Extracted expenses */}
        {expenses.length > 0 && (
          <div className="space-y-3">
            <p className="text-sm font-medium text-muted-foreground">
              {selectedCount} of {expenses.length} selected
            </p>
            {expenses.map((exp, i) => (
              <div
                key={i}
                className={`rounded-xl border p-3 space-y-2 transition-colors ${
                  exp.selected ? "border-primary/30 bg-primary/5" : "border-border opacity-50"
                }`}
              >
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => toggleSelect(i)}
                    className={`h-5 w-5 rounded-md border flex items-center justify-center shrink-0 ${
                      exp.selected ? "bg-primary border-primary" : "border-border"
                    }`}
                  >
                    {exp.selected && <Check className="h-3 w-3 text-primary-foreground" />}
                  </button>
                  <Input
                    value={exp.title}
                    onChange={(e) => updateExpense(i, "title", e.target.value)}
                    className="h-8 rounded-lg text-sm font-medium flex-1"
                  />
                  <button onClick={() => removeExpense(i)} className="text-muted-foreground hover:text-destructive">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <div className="flex gap-2 pl-7">
                  <div className="flex-1">
                    <Input
                      type="number"
                      value={exp.amount}
                      onChange={(e) => updateExpense(i, "amount", Number(e.target.value))}
                      className="h-8 rounded-lg text-sm"
                      placeholder="Amount"
                    />
                  </div>
                  <div className="flex-1">
                    <Input
                      type="date"
                      value={exp.date}
                      onChange={(e) => updateExpense(i, "date", e.target.value)}
                      className="h-8 rounded-lg text-sm"
                    />
                  </div>
                </div>
                <div className="pl-7">
                  <span className="text-xs text-muted-foreground">
                    {categoryLabels[exp.category] || exp.category}
                  </span>
                </div>
              </div>
            ))}

            <Button
              className="w-full rounded-xl h-12 text-base font-semibold"
              onClick={handleSaveAll}
              disabled={saving || selectedCount === 0}
            >
              {saving ? (
                <Loader2 className="h-5 w-5 animate-spin mr-2" />
              ) : (
                <Plus className="h-5 w-5 mr-2" />
              )}
              Add {selectedCount} Expense{selectedCount !== 1 ? "s" : ""}
            </Button>
          </div>
        )}

        {/* Retry */}
        {previewUrl && !extracting && expenses.length === 0 && (
          <label className="flex items-center justify-center gap-2 p-3 rounded-xl border border-dashed border-border hover:border-primary/40 cursor-pointer transition-colors">
            <Camera className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm text-muted-foreground">Try another screenshot</span>
            <input
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleFileSelect}
              className="hidden"
            />
          </label>
        )}
      </DialogContent>
    </Dialog>
  );
}
