import { motion } from "framer-motion";
import {
  User, Shield, Download, FileText, Bell, HelpCircle,
  ChevronRight, LogOut, Share2, Lock
} from "lucide-react";

const settingsSections = [
  {
    title: "Account",
    items: [
      { icon: User, label: "Profile", desc: "Manage your account" },
      { icon: Shield, label: "Privacy & Security", desc: "Password, 2FA" },
      { icon: Bell, label: "Notifications", desc: "Push & email alerts" },
    ],
  },
  {
    title: "Data",
    items: [
      { icon: Download, label: "Backup to Google Drive", desc: "Auto-sync your data" },
      { icon: FileText, label: "Export as PDF", desc: "Download expense reports" },
    ],
  },
  {
    title: "Groups",
    items: [
      { icon: Share2, label: "Invite Members", desc: "Share invite link or code" },
      { icon: Lock, label: "Admin Settings", desc: "Manage project roles" },
    ],
  },
  {
    title: "Support",
    items: [
      { icon: HelpCircle, label: "Help & FAQ", desc: "Get help" },
    ],
  },
];

export default function SettingsPage() {
  return (
    <div className="px-4 pt-12 space-y-6 pb-4">
      <h1 className="text-2xl font-bold tracking-tight">Settings</h1>

      {/* User Card */}
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-card rounded-2xl p-4 flex items-center gap-3"
      >
        <div className="h-12 w-12 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-bold text-lg">
          A
        </div>
        <div className="flex-1">
          <p className="font-semibold">Arjun Sharma</p>
          <p className="text-xs text-muted-foreground">arjun@gmail.com</p>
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
            {section.items.map((item) => (
              <button
                key={item.label}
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
        className="w-full glass-card rounded-2xl p-3.5 flex items-center justify-center gap-2 text-destructive font-medium text-sm"
      >
        <LogOut className="h-4 w-4" />
        Sign Out
      </motion.button>
    </div>
  );
}
