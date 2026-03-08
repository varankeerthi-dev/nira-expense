import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { ArrowLeft, Bell, BellRing, Mail, Smartphone, MessageSquare, Volume2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";

interface NotifPrefs {
  pushEnabled: boolean;
  inAppToasts: boolean;
  transactionAlerts: boolean;
  projectUpdates: boolean;
  soundEnabled: boolean;
}

const DEFAULT_PREFS: NotifPrefs = {
  pushEnabled: true,
  inAppToasts: true,
  transactionAlerts: true,
  projectUpdates: true,
  soundEnabled: false,
};

export default function NotificationsPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [prefs, setPrefs] = useState<NotifPrefs>(DEFAULT_PREFS);

  const storageKey = user ? `nira_notif_prefs_${user.id}` : null;

  useEffect(() => {
    if (!storageKey) return;
    const saved = localStorage.getItem(storageKey);
    if (saved) {
      try { setPrefs({ ...DEFAULT_PREFS, ...JSON.parse(saved) }); } catch {}
    }
  }, [storageKey]);

  const toggle = (key: keyof NotifPrefs) => {
    setPrefs((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      if (storageKey) localStorage.setItem(storageKey, JSON.stringify(next));

      // Handle push permission
      if (key === "pushEnabled" && !prev.pushEnabled && "Notification" in window) {
        Notification.requestPermission().then((p) => {
          if (p === "denied") {
            toast.error("Browser notifications are blocked. Enable them in your browser settings.");
            setPrefs((cur) => {
              const reverted = { ...cur, pushEnabled: false };
              if (storageKey) localStorage.setItem(storageKey, JSON.stringify(reverted));
              return reverted;
            });
          }
        });
      }

      return next;
    });
    toast.success("Preference updated");
  };

  const ITEMS: { key: keyof NotifPrefs; icon: typeof Bell; label: string; desc: string }[] = [
    { key: "pushEnabled", icon: Smartphone, label: "Push Notifications", desc: "Browser/device push alerts" },
    { key: "inAppToasts", icon: BellRing, label: "In-App Toasts", desc: "Pop-up alerts inside the app" },
    { key: "transactionAlerts", icon: MessageSquare, label: "Transaction Alerts", desc: "When someone adds an expense to your project" },
    { key: "projectUpdates", icon: Mail, label: "Project Updates", desc: "New members join, invites accepted" },
    { key: "soundEnabled", icon: Volume2, label: "Notification Sound", desc: "Play a sound with alerts" },
  ];

  return (
    <div className="px-4 pt-12 pb-24 space-y-6">
      <div className="flex items-center gap-3">
        <button onClick={() => navigate("/settings")} className="h-9 w-9 rounded-xl bg-secondary flex items-center justify-center">
          <ArrowLeft className="h-4 w-4" />
        </button>
        <h1 className="text-2xl font-bold tracking-tight">Notifications</h1>
      </div>

      <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} className="glass-card rounded-2xl overflow-hidden divide-y divide-border">
        {ITEMS.map((item, i) => (
          <motion.div
            key={item.key}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
            className="flex items-center gap-3 p-3.5"
          >
            <div className="h-9 w-9 rounded-xl bg-secondary flex items-center justify-center">
              <item.icon className="h-4 w-4 text-foreground" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium">{item.label}</p>
              <p className="text-xs text-muted-foreground">{item.desc}</p>
            </div>
            <Switch checked={prefs[item.key]} onCheckedChange={() => toggle(item.key)} />
          </motion.div>
        ))}
      </motion.div>

      <p className="text-xs text-muted-foreground text-center px-4">
        Push notifications require browser permission. You can change this anytime in your browser settings.
      </p>
    </div>
  );
}
