import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowLeft, UserPlus, Copy, Check, Crown, ShieldCheck,
  User as UserIcon, MoreVertical, Trash2, ArrowUpCircle, Share2
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "sonner";

interface Member {
  id: string;
  user_id: string;
  role: "owner" | "admin" | "member";
  created_at: string;
  profile?: { display_name: string | null; email: string | null; avatar_url: string | null };
}

interface ProjectInfo {
  id: string;
  name: string;
  emoji: string;
  user_id: string;
}

export default function ProjectMembers() {
  const { projectId } = useParams<{ projectId: string }>();
  const { user } = useAuth();
  const [project, setProject] = useState<ProjectInfo | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [inviteCode, setInviteCode] = useState("");
  const [copied, setCopied] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [loading, setLoading] = useState(true);
  const [myRole, setMyRole] = useState<"owner" | "admin" | "member" | null>(null);

  useEffect(() => {
    if (!projectId || !user) return;

    // Fetch project
    supabase
      .from("user_projects")
      .select("id, name, emoji, user_id")
      .eq("id", projectId)
      .single()
      .then(({ data }) => setProject(data));

    // Fetch members with profiles
    fetchMembers();

    // Fetch or create invite code
    supabase
      .from("project_invites")
      .select("invite_code")
      .eq("project_id", projectId)
      .is("accepted_at", null)
      .gt("expires_at", new Date().toISOString())
      .limit(1)
      .single()
      .then(({ data }) => {
        if (data) {
          setInviteCode(data.invite_code);
        }
      });
  }, [projectId, user]);

  const fetchMembers = async () => {
    if (!projectId || !user) return;
    const { data } = await supabase
      .from("project_members")
      .select("id, user_id, role, created_at")
      .eq("project_id", projectId)
      .order("created_at");

    if (data) {
      // Fetch profiles for all member user_ids
      const userIds = data.map((m) => m.user_id);
      const { data: profiles } = await supabase
        .from("profiles")
        .select("user_id, display_name, email, avatar_url")
        .in("user_id", userIds);

      const profileMap = new Map(profiles?.map((p) => [p.user_id, p]) || []);
      const enriched = data.map((m) => ({
        ...m,
        role: m.role as "owner" | "admin" | "member",
        profile: profileMap.get(m.user_id) || null,
      }));
      setMembers(enriched as Member[]);
      const me = enriched.find((m) => m.user_id === user.id);
      setMyRole((me?.role as "owner" | "admin" | "member") || null);
    }
    setLoading(false);
  };

  const handleCreateInvite = async () => {
    if (!projectId || !user) return;
    const { data, error } = await supabase
      .from("project_invites")
      .insert({
        project_id: projectId,
        invited_by: user.id,
        invited_email: inviteEmail || null,
      })
      .select("invite_code")
      .single();

    if (error) {
      toast.error("Failed to create invite");
      return;
    }
    setInviteCode(data.invite_code);
    setInviteEmail("");
    toast.success("Invite created!");
  };

  const handleCopyLink = () => {
    const link = `${window.location.origin}/join/${inviteCode}`;
    navigator.clipboard.writeText(link);
    setCopied(true);
    toast.success("Invite link copied!");
    setTimeout(() => setCopied(false), 2000);
  };

  const handleWhatsAppShare = () => {
    const link = `${window.location.origin}/join/${inviteCode}`;
    const text = `Join my project "${project?.name || ""}": ${link}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank");
  };

  const handlePromoteToAdmin = async (memberId: string) => {
    const { error } = await supabase
      .from("project_members")
      .update({ role: "admin" })
      .eq("id", memberId);

    if (error) {
      toast.error("Failed to promote user");
      return;
    }
    toast.success("User promoted to admin");
    fetchMembers();
  };

  const handleDemoteToMember = async (memberId: string) => {
    const { error } = await supabase
      .from("project_members")
      .update({ role: "member" })
      .eq("id", memberId);

    if (error) {
      toast.error("Failed to change role");
      return;
    }
    toast.success("User set to member");
    fetchMembers();
  };

  const handleRemoveMember = async (memberId: string) => {
    const { error } = await supabase
      .from("project_members")
      .delete()
      .eq("id", memberId);

    if (error) {
      toast.error("Only the project owner can remove members");
      return;
    }
    toast.success("Member removed");
    fetchMembers();
  };

  const canManage = myRole === "owner" || myRole === "admin";
  const isOwner = myRole === "owner";

  const roleIcon = (role: string) => {
    if (role === "owner") return <Crown className="h-3 w-3" />;
    if (role === "admin") return <ShieldCheck className="h-3 w-3" />;
    return <UserIcon className="h-3 w-3" />;
  };

  const roleBadgeClass = (role: string) => {
    if (role === "owner") return "bg-amber-500/15 text-amber-600 border-0";
    if (role === "admin") return "bg-blue-500/15 text-blue-600 border-0";
    return "bg-secondary text-muted-foreground border-0";
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="h-8 w-8 rounded-full border-2 border-primary border-t-transparent animate-spin" />
      </div>
    );
  }

  return (
    <div className="px-4 pt-10 pb-24 space-y-5">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Link to="/" className="h-9 w-9 rounded-full bg-card border border-border flex items-center justify-center">
          <ArrowLeft className="h-4 w-4 text-muted-foreground" />
        </Link>
        <div className="flex-1 min-w-0">
          <h1 className="text-xl font-bold truncate">
            {project?.emoji} {project?.name}
          </h1>
          <p className="text-xs text-muted-foreground">{members.length} members</p>
        </div>
      </div>

      {/* Invite Section */}
      {canManage && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-card rounded-2xl p-4 space-y-3"
        >
          <div className="flex items-center gap-2">
            <UserPlus className="h-4 w-4 text-primary" />
            <h3 className="text-sm font-semibold">Invite Members</h3>
          </div>

          {inviteCode ? (
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Input
                  readOnly
                  value={`${window.location.origin}/join/${inviteCode}`}
                  className="rounded-xl text-xs h-9 bg-secondary"
                />
                <Button
                  size="sm"
                  variant="secondary"
                  className="rounded-xl h-9 shrink-0"
                  onClick={handleCopyLink}
                >
                  {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                </Button>
              </div>
              <Button
                size="sm"
                className="rounded-xl w-full bg-[#25D366] hover:bg-[#1da851] text-white"
                onClick={handleWhatsAppShare}
              >
                <Share2 className="h-4 w-4 mr-1.5" />
                Share via WhatsApp
              </Button>
              <p className="text-[10px] text-muted-foreground">
                Share this link — anyone with it can join the project
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              <Input
                placeholder="Email (optional)"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                className="rounded-xl text-sm h-9"
              />
              <Button
                size="sm"
                className="rounded-xl w-full"
                onClick={handleCreateInvite}
              >
                <UserPlus className="h-4 w-4 mr-1.5" />
                Generate Invite Link
              </Button>
            </div>
          )}
        </motion.div>
      )}

      {/* Members List */}
      <div className="space-y-2">
        <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider ml-1">
          Members
        </h3>
        <div className="glass-card rounded-2xl overflow-hidden divide-y divide-border">
          {members.map((m, i) => (
            <motion.div
              key={m.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04 }}
              className="flex items-center gap-3 p-3"
            >
              {m.profile?.avatar_url ? (
                <img src={m.profile.avatar_url} alt="" className="h-9 w-9 rounded-full object-cover" />
              ) : (
                <div className="h-9 w-9 rounded-full bg-primary flex items-center justify-center text-primary-foreground text-xs font-bold">
                  {(m.profile?.display_name || m.profile?.email || "?")[0].toUpperCase()}
                </div>
              )}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">
                  {m.profile?.display_name || "Unknown"}
                  {m.user_id === user?.id && (
                    <span className="text-xs text-muted-foreground ml-1">(you)</span>
                  )}
                </p>
                <p className="text-xs text-muted-foreground truncate">{m.profile?.email}</p>
              </div>
              <Badge variant="secondary" className={`text-[10px] gap-1 ${roleBadgeClass(m.role)}`}>
                {roleIcon(m.role)}
                {m.role}
              </Badge>

              {/* Actions dropdown */}
              {canManage && m.user_id !== user?.id && m.role !== "owner" && (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                      <MoreVertical className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    {m.role === "member" && (
                      <DropdownMenuItem onClick={() => handlePromoteToAdmin(m.id)}>
                        <ArrowUpCircle className="h-4 w-4 mr-2" />
                        Promote to Admin
                      </DropdownMenuItem>
                    )}
                    {m.role === "admin" && (
                      <DropdownMenuItem onClick={() => handleDemoteToMember(m.id)}>
                        <UserIcon className="h-4 w-4 mr-2" />
                        Set as Member
                      </DropdownMenuItem>
                    )}
                    {isOwner && (
                      <DropdownMenuItem
                        className="text-destructive"
                        onClick={() => handleRemoveMember(m.id)}
                      >
                        <Trash2 className="h-4 w-4 mr-2" />
                        Remove
                      </DropdownMenuItem>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
            </motion.div>
          ))}
        </div>
      </div>

      {/* Permissions Info */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.3 }}
        className="glass-card rounded-2xl p-4 space-y-2"
      >
        <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Permissions</h3>
        <div className="space-y-1.5 text-xs text-muted-foreground">
          <p className="flex items-center gap-2"><Crown className="h-3 w-3 text-amber-500" /> <strong>Owner</strong> — Full control, can delete project & remove members</p>
          <p className="flex items-center gap-2"><ShieldCheck className="h-3 w-3 text-blue-500" /> <strong>Admin</strong> — Can invite, promote members. Cannot delete project/transactions</p>
          <p className="flex items-center gap-2"><UserIcon className="h-3 w-3" /> <strong>Member</strong> — Can add & view expenses/income</p>
        </div>
      </motion.div>
    </div>
  );
}
