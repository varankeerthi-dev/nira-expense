import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

const emojiOptions = ["📁", "🏢", "👨‍👩‍👧‍👦", "💼", "🧑", "🏠", "🎓", "✈️", "🎉", "🛒", "💰", "🚗"];

interface CreateProjectDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated?: (project: { id: string; name: string; emoji: string }) => void;
}

export function CreateProjectDialog({ open, onOpenChange, onCreated }: CreateProjectDialogProps) {
  const { user } = useAuth();
  const [name, setName] = useState("");
  const [emoji, setEmoji] = useState("📁");
  const [saving, setSaving] = useState(false);

  const handleCreate = async () => {
    if (!user) {
      toast.error("Please log in first");
      return;
    }
    if (!name.trim()) {
      toast.error("Project name is required");
      return;
    }

    setSaving(true);
    try {
      const { data, error } = await supabase
        .from("user_projects")
        .insert({ name: name.trim(), emoji, user_id: user.id })
        .select("id, name, emoji")
        .single();

      if (error) throw error;

      toast.success("Project created!");
      onCreated?.(data);
      setName("");
      setEmoji("📁");
      onOpenChange(false);
    } catch (err: any) {
      toast.error(err.message || "Failed to create project");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xs mx-auto rounded-2xl">
        <DialogHeader>
          <DialogTitle>New Expense Account</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 mt-2">
          <div>
            <label className="text-xs font-medium text-muted-foreground">Account Name</label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Family, Office"
              className="mt-1 rounded-xl"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground">Emoji</label>
            <div className="mt-1.5 flex flex-wrap gap-2">
              {emojiOptions.map((e) => (
                <button
                  key={e}
                  onClick={() => setEmoji(e)}
                  className={`h-9 w-9 rounded-lg flex items-center justify-center text-lg transition-all ${
                    emoji === e
                      ? "bg-primary/15 ring-2 ring-primary"
                      : "bg-secondary hover:bg-secondary/80"
                  }`}
                >
                  {e}
                </button>
              ))}
            </div>
          </div>
          <Button
            className="w-full rounded-xl h-11 font-semibold"
            onClick={handleCreate}
            disabled={saving}
          >
            {saving ? "Creating..." : "Create Account"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
