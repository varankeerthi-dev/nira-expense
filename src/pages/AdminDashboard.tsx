import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Users, ShieldCheck, Activity, UserPlus, Check, X, CalendarPlus } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useIsAdmin } from "@/hooks/use-admin";
import { useIsNative } from "@/hooks/use-platform";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";

interface ProfileRow {
  user_id: string;
  display_name: string | null;
  email: string | null;
  avatar_url: string | null;
  created_at: string;
  is_approved: boolean;
  trial_expires_at: string | null;
}

function getTrialStatus(p: ProfileRow): { label: string; color: string } {
  if (!p.is_approved) return { label: "Revoked", color: "bg-destructive/15 text-destructive" };
  if (!p.trial_expires_at) return { label: "Unlimited", color: "bg-green-500/15 text-green-600" };
  const expires = new Date(p.trial_expires_at);
  if (expires < new Date()) return { label: "Expired", color: "bg-destructive/15 text-destructive" };
  const daysLeft = Math.ceil((expires.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
  if (daysLeft <= 7) return { label: `${daysLeft}d left`, color: "bg-amber-500/15 text-amber-600" };
  return { label: `${daysLeft}d left`, color: "bg-green-500/15 text-green-600" };
}

export default function AdminDashboard() {
  const isNative = useIsNative();
  const { isAdmin, loading: adminLoading } = useIsAdmin();
  const [profiles, setProfiles] = useState<ProfileRow[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchProfiles = () => {
    supabase
      .from("profiles")
      .select("user_id, display_name, email, avatar_url, created_at, is_approved, trial_expires_at")
      .order("created_at", { ascending: false })
      .then(({ data }) => {
        setProfiles((data as unknown as ProfileRow[]) ?? []);
        setLoading(false);
      });
  };

  useEffect(() => {
    if (!isAdmin || isNative) return;
    fetchProfiles();
  }, [isAdmin]);

  const handleApproval = async (userId: string, approve: boolean) => {
    const { error } = await supabase
      .from("profiles")
      .update({ is_approved: approve })
      .eq("user_id", userId);

    if (error) {
      toast.error("Failed to update user status");
      return;
    }
    toast.success(approve ? "User approved" : "User access revoked");
    fetchProfiles();
  };

  const handleExtendTrial = async (userId: string, months: number) => {
    const newExpiry = months === 0 ? null : new Date(Date.now() + months * 30 * 24 * 60 * 60 * 1000).toISOString();
    const { error } = await supabase
      .from("profiles")
      .update({ trial_expires_at: newExpiry, is_approved: true } as any)
      .eq("user_id", userId);

    if (error) {
      toast.error("Failed to extend trial");
      return;
    }
    toast.success(months === 0 ? "Unlimited access granted" : `Trial extended by ${months} months`);
    fetchProfiles();
  };

  if (isNative) return <Navigate to="/" replace />;

  if (adminLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="h-8 w-8 rounded-full border-2 border-primary border-t-transparent animate-spin" />
      </div>
    );
  }

  if (!isAdmin) return <Navigate to="/" replace />;

  const today = new Date().toISOString().slice(0, 10);
  const newToday = profiles.filter((p) => p.created_at.slice(0, 10) === today).length;
  const activeCount = profiles.filter((p) => {
    if (!p.is_approved) return false;
    if (!p.trial_expires_at) return true;
    return new Date(p.trial_expires_at) >= new Date();
  }).length;
  const expiredCount = profiles.filter((p) => {
    if (!p.is_approved) return true;
    if (p.trial_expires_at && new Date(p.trial_expires_at) < new Date()) return true;
    return false;
  }).length;

  const stats = [
    { label: "Total Users", value: profiles.length, icon: Users, color: "text-primary" },
    { label: "Active", value: activeCount, icon: ShieldCheck, color: "text-green-500" },
    { label: "Expired/Revoked", value: expiredCount, icon: Activity, color: "text-amber-500" },
    { label: "New Today", value: newToday, icon: UserPlus, color: "text-blue-500" },
  ];

  return (
    <div className="px-4 pt-12 pb-4 space-y-6 max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold tracking-tight">Admin Dashboard</h1>

      <div className="grid grid-cols-2 gap-3">
        {stats.map((s, i) => (
          <motion.div
            key={s.label}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.06 }}
          >
            <Card className="glass-card border-0">
              <CardHeader className="pb-2 pt-4 px-4">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    {s.label}
                  </CardTitle>
                  <s.icon className={`h-4 w-4 ${s.color}`} />
                </div>
              </CardHeader>
              <CardContent className="px-4 pb-4">
                <p className="text-2xl font-bold">{s.value}</p>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
      >
        <Card className="glass-card border-0">
          <CardHeader>
            <CardTitle className="text-base">Registered Users</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>User</TableHead>
                  <TableHead>Trial</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {profiles.map((p) => {
                  const trial = getTrialStatus(p);
                  return (
                    <TableRow key={p.user_id}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          {p.avatar_url ? (
                            <img
                              src={p.avatar_url}
                              alt=""
                              className="h-7 w-7 rounded-full object-cover"
                            />
                          ) : (
                            <div className="h-7 w-7 rounded-full bg-primary flex items-center justify-center text-primary-foreground text-xs font-bold">
                              {(p.display_name || p.email || "?")[0].toUpperCase()}
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="text-sm font-medium truncate max-w-[120px]">
                              {p.display_name || "—"}
                            </p>
                            <p className="text-xs text-muted-foreground truncate max-w-[140px]">
                              {p.email || "—"}
                            </p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary" className={`${trial.color} border-0 text-xs`}>
                          {trial.label}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-7 text-xs px-2"
                            title="Extend 3 months"
                            onClick={() => handleExtendTrial(p.user_id, 3)}
                          >
                            <CalendarPlus className="h-3.5 w-3.5 mr-1" />
                            +3m
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-7 text-xs px-2"
                            title="Grant unlimited access"
                            onClick={() => handleExtendTrial(p.user_id, 0)}
                          >
                            <Check className="h-3.5 w-3.5 mr-1" />
                            ∞
                          </Button>
                          {p.is_approved && (
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-7 text-xs px-2 text-destructive hover:text-destructive"
                              onClick={() => handleApproval(p.user_id, false)}
                            >
                              <X className="h-3.5 w-3.5 mr-1" />
                              Revoke
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
                {profiles.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={3} className="text-center text-muted-foreground py-8">
                      No users yet
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
