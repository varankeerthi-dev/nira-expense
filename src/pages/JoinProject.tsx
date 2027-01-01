import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { UserPlus, Check, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export default function JoinProject() {
  const { code } = useParams<{ code: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [invite, setInvite] = useState<any>(null);
  const [project, setProject] = useState<{ id: string; name: string; emoji: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!code) return;

    let cancelled = false;
    setLoading(true);
    setError("");

    const loadInvite = async () => {
      // This function returns only safe project details for the invite link.
      const { data, error: err } = await supabase
        .rpc("get_project_by_invite_code", { _invite_code: code })
        .single();

      if (cancelled) return;
      if (err || !data) {
        setError("Invalid invite link");
        setLoading(false);
        return;
      }
      if (data.already_accepted) {
        setError("This invite has already been used");
        setLoading(false);
        return;
      }
      if (data.expired) {
        setError("This invite has expired");
        setLoading(false);
        return;
      }

      setProject({ id: data.project_id, name: data.project_name, emoji: data.project_emoji });

      // Invite row details are fetched through a narrow, authenticated RPC.
      if (!user) {
        setInvite(null);
        setLoading(false);
        return;
      }

      const { data: inviteData, error: inviteError } = await supabase
        .rpc("get_invite_acceptance_details", { _invite_code: code })
        .single();

      if (cancelled) return;
      if (inviteError || !inviteData) {
        setError("Invalid invite link");
        setLoading(false);
        return;
      }

      setInvite({ id: inviteData.invite_id, invited_by: inviteData.invited_by });
      setLoading(false);
    };

    void loadInvite();
    return () => {
      cancelled = true;
    };
  }, [code, user]);

  const handleJoin = async () => {
    if (!user || !invite || !project) return;
    setJoining(true);

    // Check if already a member
    const { data: existing } = await supabase
      .from("project_members")
      .select("id")
      .eq("project_id", project.id)
      .eq("user_id", user.id)
      .single();

    if (existing) {
      toast.info("You're already a member of this project!");
      navigate("/");
      return;
    }

    // Add as member
    const { error: joinErr } = await supabase
      .from("project_members")
      .insert({
        project_id: project.id,
        user_id: user.id,
        role: "member",
        invited_by: invite.invited_by,
      });

    if (joinErr) {
      toast.error("Failed to join project");
      setJoining(false);
      return;
    }

    // Mark invite as accepted
    await supabase
      .from("project_invites")
      .update({ accepted_at: new Date().toISOString() })
      .eq("id", invite.id);

    toast.success(`Joined ${project.name}!`);
    navigate("/");
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="h-8 w-8 rounded-full border-2 border-primary border-t-transparent animate-spin" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center px-6 bg-background">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center space-y-4"
        >
          <div className="h-16 w-16 rounded-full bg-destructive/15 flex items-center justify-center mx-auto">
            <X className="h-8 w-8 text-destructive" />
          </div>
          <h1 className="text-xl font-bold">{error}</h1>
          <p className="text-sm text-muted-foreground">Ask the project owner for a new invite link.</p>
          <Button variant="secondary" onClick={() => navigate("/")}>Go Home</Button>
        </motion.div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center px-6 bg-background">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-sm space-y-6 text-center"
        >
          <div className="flex flex-col items-center gap-3">
            <div className="h-20 w-20 rounded-2xl bg-primary/10 flex items-center justify-center text-4xl">
              {project?.emoji}
            </div>
            <h1 className="text-xl font-bold">Join "{project?.name}"</h1>
            <p className="text-sm text-muted-foreground">
              Please log in or sign up to join this project
            </p>
          </div>
          <Button className="w-full rounded-xl h-12" onClick={() => navigate("/login")}>
            Log In / Sign Up
          </Button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-6 bg-background">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-sm space-y-6 text-center"
      >
        <div className="flex flex-col items-center gap-3">
          <div className="h-20 w-20 rounded-2xl bg-primary/10 flex items-center justify-center text-4xl">
            {project?.emoji}
          </div>
          <h1 className="text-xl font-bold">Join "{project?.name}"</h1>
          <p className="text-sm text-muted-foreground">
            You've been invited to join this shared project
          </p>
        </div>

        <div className="glass-card rounded-2xl p-4 text-left space-y-2">
          <p className="text-xs text-muted-foreground">As a member you can:</p>
          <ul className="text-sm space-y-1.5">
            <li className="flex items-center gap-2"><Check className="h-3.5 w-3.5 text-primary" /> View all project expenses & income</li>
            <li className="flex items-center gap-2"><Check className="h-3.5 w-3.5 text-primary" /> Add your own transactions</li>
            <li className="flex items-center gap-2"><Check className="h-3.5 w-3.5 text-primary" /> See who added each entry</li>
          </ul>
        </div>

        <Button
          className="w-full rounded-xl h-12 text-base font-semibold"
          onClick={handleJoin}
          disabled={joining}
        >
          <UserPlus className="h-5 w-5 mr-2" />
          {joining ? "Joining..." : "Join Project"}
        </Button>

        <Button variant="ghost" className="w-full" onClick={() => navigate("/")}>
          Cancel
        </Button>
      </motion.div>
    </div>
  );
}
