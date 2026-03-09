import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { Plus, X, UserPlus } from "lucide-react";

const emojiOptions = ["📁", "🏢", "👨‍👩‍👧‍👦", "💼", "🧑", "🏠", "🎓", "✈️", "🎉", "🛒", "💰", "🚗"];

const relationshipSuggestions = ["Friend", "Husband", "Wife", "Colleague", "Random Meet", "Family", "Business Partner"];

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
  const [inviteEmail, setInviteEmail] = useState("");
  const [relationship, setRelationship] = useState("");
  const [showInvite, setShowInvite] = useState(false);

  const handleCreate = async () => {
    if (!user) {
      toast.error("Please log in first");
      return;
    }
    if (!name.trim()) {
      toast.error("Account name is required");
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

      // If email provided, create an invite
      if (inviteEmail.trim()) {
        const { error: inviteError } = await supabase.from("project_invites").insert({
          project_id: data.id,
          invited_by: user.id,
          invited_email: inviteEmail.trim().toLowerCase(),
        });

        if (inviteError) {
          console.error("Invite error:", inviteError);
          toast.error("Account created but invite failed");
        } else {
          toast.success(`Account created & invite sent to ${inviteEmail.trim()}!`);
        }
      } else {
        toast.success("Expense Account created!");
      }

      onCreated?.(data);
      setName("");
      setEmoji("📁");
      setInviteEmail("");
      setRelationship("");
      setShowInvite(false);
      onOpenChange(false);
    } catch (err: any) {
      toast.error(err.message || "Failed to create account");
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

          {/* Invite Member Section */}
          {!showInvite ? (
            <button
              onClick={() => setShowInvite(true)}
              className="flex items-center gap-1.5 text-xs text-primary font-medium w-full"
            >
              <UserPlus className="h-3.5 w-3.5" />
              Add a member by email
            </button>
          ) : (
            <div className="space-y-3 p-3 rounded-xl bg-secondary/50 border border-border">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-foreground">Invite Member</p>
                <button onClick={() => { setShowInvite(false); setInviteEmail(""); setRelationship(""); }}>
                  <X className="h-3.5 w-3.5 text-muted-foreground" />
                </button>
              </div>
              <div>
                <label className="text-[10px] font-medium text-muted-foreground">Their Email</label>
                <Input
                  type="email"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="friend@email.com"
                  className="mt-1 rounded-xl h-9 text-sm"
                />
              </div>
              <div>
                <label className="text-[10px] font-medium text-muted-foreground">Relationship</label>
                <Input
                  value={relationship}
                  onChange={(e) => setRelationship(e.target.value)}
                  placeholder="e.g. Friend, Wife, Colleague"
                  className="mt-1 rounded-xl h-9 text-sm"
                />
                <div className="mt-1.5 flex flex-wrap gap-1">
                  {relationshipSuggestions.map((r) => (
                    <button
                      key={r}
                      onClick={() => setRelationship(r)}
                      className={`px-2 py-0.5 rounded-full text-[9px] font-semibold border transition-all ${
                        relationship === r
                          ? "border-primary bg-primary/15 text-primary"
                          : "border-border bg-card text-muted-foreground hover:border-primary/40"
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>
              <p className="text-[9px] text-muted-foreground">
                When they sign up / log in with this email, they'll automatically get access to this account.
              </p>
            </div>
          )}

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
