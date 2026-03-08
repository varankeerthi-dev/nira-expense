import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Users, ShieldCheck, Activity, UserPlus, Check, X } from "lucide-react";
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
}

export default function AdminDashboard() {
  const isNative = useIsNative();
  const { isAdmin, loading: adminLoading } = useIsAdmin();
  const [profiles, setProfiles] = useState<ProfileRow[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchProfiles = () => {
    supabase
      .from("profiles")
      .select("user_id, display_name, email, avatar_url, created_at, is_approved")
      .order("created_at", { ascending: false })
      .then(({ data }) => {
        setProfiles(data ?? []);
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
  const approvedCount = profiles.filter((p) => p.is_approved).length;
  const pendingCount = profiles.filter((p) => !p.is_approved).length;

  const stats = [
    { label: "Total Users", value: profiles.length, icon: Users, color: "text-primary" },
    { label: "Approved", value: approvedCount, icon: ShieldCheck, color: "text-green-500" },
    { label: "Pending", value: pendingCount, icon: Activity, color: "text-amber-500" },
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
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {profiles.map((p) => (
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
                      {p.is_approved ? (
                        <Badge variant="default" className="bg-green-500/15 text-green-600 border-0 text-xs">
                          Approved
                        </Badge>
                      ) : (
                        <Badge variant="secondary" className="bg-amber-500/15 text-amber-600 border-0 text-xs">
                          Pending
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      {p.is_approved ? (
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-8 text-destructive hover:text-destructive"
                          onClick={() => handleApproval(p.user_id, false)}
                        >
                          <X className="h-4 w-4 mr-1" />
                          Revoke
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-8 text-green-600 hover:text-green-600"
                          onClick={() => handleApproval(p.user_id, true)}
                        >
                          <Check className="h-4 w-4 mr-1" />
                          Approve
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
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
