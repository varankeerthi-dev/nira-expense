import { motion } from "framer-motion";
import {
  User, Shield, Download, FileText, Bell, HelpCircle,
  ChevronRight, LogOut, Share2, Lock, ShieldCheck, CloudUpload, RotateCcw, Loader2, Coins, Users, Trash2, Upload, HardDrive
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { useIsAdmin } from "@/hooks/use-admin";
import { useIsNative } from "@/hooks/use-platform";
import { useNavigate } from "react-router-dom";
import { useCreateBackup, useLatestBackup, useBackups, useRestoreBackup, useLocalBackup } from "@/hooks/use-backup";
import { useCurrency, CURRENCIES, type CurrencyCode } from "@/contexts/CurrencyContext";
import { useRealtimeProjects } from "@/hooks/use-realtime-projects";
import { format } from "date-fns";
import { useState, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export default function SettingsPage() {
  const { user, signOut } = useAuth();
  const { isAdmin } = useIsAdmin();
  const isNative = useIsNative();
  const navigate = useNavigate();
  const createBackup = useCreateBackup();
  const { data: latestBackup } = useLatestBackup();
  const { data: allBackups } = useBackups();
  const restoreBackup = useRestoreBackup();
  const { downloadBackup, importBackup } = useLocalBackup();
  const [showRestoreDialog, setShowRestoreDialog] = useState(false);
  const [showCurrencyPicker, setShowCurrencyPicker] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [importing, setImporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { currency, setCurrency, currencyInfo } = useCurrency();
  const { projects } = useRealtimeProjects();

  const settingsSections = [
    {
      title: "Account",
      items: [
        { icon: User, label: "Profile", desc: "Manage your account", action: () => navigate("/profile") },
        { icon: Coins, label: "Currency", desc: `${currencyInfo.flag} ${currencyInfo.code} — ${currencyInfo.name}`, action: () => setShowCurrencyPicker(true) },
        { icon: Shield, label: "Privacy & Security", desc: "Password, 2FA", action: () => toast.info("Privacy & Security coming soon!") },
        { icon: Bell, label: "Notifications", desc: "Push & email alerts", action: () => navigate("/notifications") },
      ],
    },
    {
      title: "Data",
      items: [
        {
          icon: CloudUpload,
          label: "Backup Now",
          desc: latestBackup
            ? `Last backup: ${format(new Date(latestBackup.created_at), "dd-MM-yy, h:mm a")}`
            : "Create a cloud backup of all your data",
          action: () => createBackup.mutate("manual"),
          loading: createBackup.isPending,
        },
        {
          icon: RotateCcw,
          label: "Restore from Cloud Backup",
          desc: allBackups?.length ? `${allBackups.length} backup(s) available` : "No backups yet",
          action: () => allBackups?.length && setShowRestoreDialog(true),
        },
        {
          icon: HardDrive,
          label: "Download Local Backup",
          desc: "Save data as a file to your device",
          action: async () => {
            setDownloading(true);
            try { await downloadBackup(); } catch (e: any) { toast.error(e.message); }
            finally { setDownloading(false); }
          },
          loading: downloading,
        },
        {
          icon: Upload,
          label: "Import from Local Backup",
          desc: "Restore from a downloaded backup file",
          action: () => fileInputRef.current?.click(),
          loading: importing,
        },
        { icon: FileText, label: "Export as PDF", desc: "Download expense reports", action: () => navigate("/export") },
      ],
    },
    {
      title: "Groups & Expense Accounts",
      items: [
        ...projects.map((p) => ({
          icon: Users,
          label: `${p.emoji} ${p.name}`,
          desc: "Members, invite link, roles",
          action: () => navigate(`/project/${p.id}/members`),
        })),
        ...(projects.length === 0
          ? [{ icon: Users, label: "No projects yet", desc: "Create a project first", action: () => navigate("/") }]
          : []),
        // Admin dashboard link — web only, admin only
        ...(!isNative && isAdmin
          ? [{ icon: ShieldCheck, label: "Admin Dashboard", desc: "Manage users & approvals", action: () => navigate("/admin") }]
          : []),
      ],
    },
    {
      title: "Support",
      items: [
        { icon: HelpCircle, label: "Help & FAQ", desc: "Get help", action: () => navigate("/faq") },
      ],
    },
  ];

  const displayName = user?.user_metadata?.full_name || user?.user_metadata?.name || "User";
  const email = user?.email || "";
  const initial = (displayName || email || "U")[0].toUpperCase();

  return (
    <div className="px-4 pt-12 space-y-6 pb-4">
      {/* Hidden file input for local backup import */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".json"
        className="hidden"
        onChange={async (e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          setImporting(true);
          try { await importBackup(file); } catch (err: any) { toast.error(err.message); }
          finally { setImporting(false); e.target.value = ""; }
        }}
      />
      <h1 className="text-2xl font-bold tracking-tight">Settings</h1>

      {/* User Card */}
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-card rounded-2xl p-4 flex items-center gap-3"
      >
        <div className="h-12 w-12 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-bold text-lg">
          {initial}
        </div>
        <div className="flex-1">
          <p className="font-semibold">{displayName}</p>
          <p className="text-xs text-muted-foreground">{email}</p>
        </div>
        <ChevronRight className="h-4 w-4 text-muted-foreground" />
      </motion.div>

      {settingsSections.map((section, si) => (
        <motion.div
          key={section.title}
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: si * 0.08 }}
        >
          <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 ml-1">
            {section.title}
          </h3>
          <div className="glass-card rounded-2xl overflow-hidden divide-y divide-border">
            {section.items.map((item: any) => (
              <button
                key={item.label}
                onClick={item.action}
                className="w-full flex items-center gap-3 p-3.5 hover:bg-secondary/50 transition-colors text-left"
              >
                <div className="h-9 w-9 rounded-xl bg-secondary flex items-center justify-center">
                  <item.icon className="h-4 w-4 text-foreground" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium">{item.label}</p>
                  <p className="text-xs text-muted-foreground">{item.desc}</p>
                </div>
                <ChevronRight className="h-4 w-4 text-muted-foreground flex-shrink-0" />
              </button>
            ))}
          </div>
        </motion.div>
      ))}

      {/* Logout */}
      <motion.button
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.4 }}
        onClick={signOut}
        className="w-full glass-card rounded-2xl p-3.5 flex items-center justify-center gap-2 text-destructive font-medium text-sm"
      >
        <LogOut className="h-4 w-4" />
        Sign Out
      </motion.button>

      {/* Delete Account */}
      <motion.button
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.5 }}
        onClick={() => setShowDeleteDialog(true)}
        className="w-full rounded-2xl p-3.5 flex items-center justify-center gap-2 text-destructive font-medium text-sm opacity-70 hover:opacity-100 transition-opacity"
      >
        <Trash2 className="h-4 w-4" />
        Delete Account
      </motion.button>

      {/* Restore Dialog */}
      <AlertDialog open={showRestoreDialog} onOpenChange={setShowRestoreDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Restore from Backup</AlertDialogTitle>
            <AlertDialogDescription>
              {latestBackup && (
                <>
                  Restore from backup created on{" "}
                  <strong>{format(new Date(latestBackup.created_at), "PPP 'at' p")}</strong>?
                  This will merge data with your current records.
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => latestBackup && restoreBackup.mutate(latestBackup.id)}
              disabled={restoreBackup.isPending}
            >
              {restoreBackup.isPending ? "Restoring..." : "Restore"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Currency Picker Dialog */}
      <AlertDialog open={showCurrencyPicker} onOpenChange={setShowCurrencyPicker}>
        <AlertDialogContent className="max-w-sm">
          <AlertDialogHeader>
            <AlertDialogTitle>Choose Currency</AlertDialogTitle>
            <AlertDialogDescription>
              All transactions and reports will display in this currency.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="grid grid-cols-2 gap-2 max-h-[320px] overflow-y-auto pr-1 py-2">
            {CURRENCIES.map((c) => (
              <button
                key={c.code}
                onClick={async () => {
                  await setCurrency(c.code);
                  setShowCurrencyPicker(false);
                }}
                className={`flex items-center gap-2.5 p-3 rounded-xl border text-left transition-all text-sm ${
                  currency === c.code
                    ? "border-primary bg-primary/10 ring-1 ring-primary/30"
                    : "border-border bg-background hover:bg-secondary/50"
                }`}
              >
                <span className="text-lg">{c.flag}</span>
                <div className="min-w-0">
                  <p className="font-semibold text-xs">{c.code}</p>
                  <p className="text-[10px] text-muted-foreground truncate">{c.name}</p>
                </div>
              </button>
            ))}
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel>Close</AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      {/* Delete Account Dialog */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-destructive">Delete Account</AlertDialogTitle>
            <AlertDialogDescription>
              Your account and all data will be permanently deleted after{" "}
              <strong>30 days</strong>. You can cancel this during the 30-day period by logging back in.
              This action cannot be undone after that.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={deleting}
              onClick={async () => {
                setDeleting(true);
                try {
                  const { error } = await supabase
                    .from("account_deletion_requests" as any)
                    .insert({ user_id: user?.id } as any);
                  if (error) throw error;
                  toast.success("Account scheduled for deletion in 30 days. Log back in to cancel.");
                  await signOut();
                } catch (e: any) {
                  toast.error(e.message || "Failed to request deletion");
                } finally {
                  setDeleting(false);
                }
              }}
            >
              {deleting ? "Processing..." : "Delete My Account"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
