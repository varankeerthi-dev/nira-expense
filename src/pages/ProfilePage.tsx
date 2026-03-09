import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { ArrowLeft, User, Briefcase, Wallet, Coins, Loader2, Pencil } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useCurrency, CURRENCIES, type CurrencyCode } from "@/contexts/CurrencyContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const OCCUPATIONS = [
  { label: "Job", emoji: "💼" },
  { label: "Student", emoji: "🎓" },
  { label: "Housewife", emoji: "🏠" },
  { label: "Househusband", emoji: "🏡" },
  { label: "Freelancer", emoji: "💻" },
  { label: "Happy Unemployed", emoji: "😎" },
];

export default function ProfilePage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { currency, setCurrency, currencyInfo } = useCurrency();

  const [nickname, setNickname] = useState("");
  const [occupation, setOccupation] = useState("");
  const [monthlySalary, setMonthlySalary] = useState("");
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) return;
    // Load from profile + localStorage
    supabase
      .from("profiles")
      .select("nickname, display_name, preferred_currency")
      .eq("user_id", user.id)
      .single()
      .then(({ data }) => {
        if (data) {
          setNickname(data.nickname || data.display_name || "");
        }
      });
    setOccupation(localStorage.getItem(`nira_occupation_${user.id}`) || "");
    setMonthlySalary(localStorage.getItem(`nira_salary_${user.id}`) || "");
  }, [user]);

  const handleSave = async () => {
    if (!user) return;
    setSaving(true);
    try {
      await supabase
        .from("profiles")
        .update({
          nickname: nickname.trim(),
          display_name: nickname.trim(),
        } as any)
        .eq("user_id", user.id);

      localStorage.setItem(`nira_occupation_${user.id}`, occupation);
      localStorage.setItem(`nira_salary_${user.id}`, monthlySalary);
      toast.success("Profile updated!");
      setEditing(false);
    } catch {
      toast.error("Failed to save");
    } finally {
      setSaving(false);
    }
  };

  const occupationObj = OCCUPATIONS.find((o) => o.label === occupation);
  const initial = (nickname || user?.email || "U")[0].toUpperCase();

  const formatSalary = (val: string) => {
    if (!val) return "Not set";
    return new Intl.NumberFormat("en-IN", {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(Number(val));
  };

  return (
    <div className="px-4 pt-12 pb-24 space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <button onClick={() => navigate("/settings")} className="h-9 w-9 rounded-xl bg-secondary flex items-center justify-center">
          <ArrowLeft className="h-4 w-4" />
        </button>
        <h1 className="text-2xl font-bold tracking-tight">Profile</h1>
        {!editing && (
          <button onClick={() => setEditing(true)} className="ml-auto h-9 w-9 rounded-xl bg-secondary flex items-center justify-center">
            <Pencil className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Avatar */}
      <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col items-center gap-2">
        <div className="h-20 w-20 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-bold text-3xl">
          {initial}
        </div>
        <p className="text-lg font-semibold">{nickname || "No name set"}</p>
        <p className="text-xs text-muted-foreground">{user?.email}</p>
      </motion.div>

      {/* Details */}
      {!editing ? (
        <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="glass-card rounded-2xl divide-y divide-border overflow-hidden">
          <ProfileRow icon={<User className="h-4 w-4" />} label="Name" value={nickname || "Not set"} />
          <ProfileRow icon={<Briefcase className="h-4 w-4" />} label="Occupation" value={occupationObj ? `${occupationObj.emoji} ${occupationObj.label}` : occupation || "Not set"} />
          <ProfileRow icon={<Wallet className="h-4 w-4" />} label="Monthly Income" value={monthlySalary ? `₹${formatSalary(monthlySalary)}` : "Not set"} />
          <ProfileRow icon={<Coins className="h-4 w-4" />} label="Currency" value={`${currencyInfo.flag} ${currencyInfo.code} — ${currencyInfo.name}`} />
        </motion.div>
      ) : (
        <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
          {/* Name */}
          <div>
            <label className="text-xs font-medium text-muted-foreground ml-1 mb-1.5 block">Your Name</label>
            <input
              type="text"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              maxLength={50}
              className="w-full py-3 px-4 rounded-xl border border-border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 transition-all"
            />
          </div>

          {/* Occupation */}
          <div>
            <label className="text-xs font-medium text-muted-foreground ml-1 mb-1.5 block">Occupation</label>
            <div className="grid grid-cols-2 gap-2">
              {OCCUPATIONS.map((o) => (
                <button
                  key={o.label}
                  onClick={() => setOccupation(o.label)}
                  className={`flex items-center gap-2 p-3 rounded-xl border text-left transition-all text-sm ${
                    occupation === o.label
                      ? "border-primary bg-primary/10 ring-1 ring-primary/30"
                      : "border-border bg-background hover:bg-secondary/50"
                  }`}
                >
                  <span className="text-lg">{o.emoji}</span>
                  <span className="font-medium text-xs">{o.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Salary */}
          <div>
            <label className="text-xs font-medium text-muted-foreground ml-1 mb-1.5 block">Monthly Income (approx)</label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground text-sm font-semibold">₹</span>
              <input
                type="number"
                inputMode="numeric"
                placeholder="e.g. 50000"
                value={monthlySalary}
                onChange={(e) => setMonthlySalary(e.target.value)}
                className="w-full py-3 pl-9 pr-4 rounded-xl border border-border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 transition-all"
              />
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-2 pt-2">
            <button onClick={() => setEditing(false)} className="flex-1 py-3 rounded-xl border border-border text-sm font-medium hover:bg-secondary/50 transition-colors">
              Cancel
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="flex-[2] py-3 rounded-xl bg-primary text-primary-foreground font-semibold text-sm hover:opacity-90 transition-opacity flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {saving ? <><Loader2 className="h-4 w-4 animate-spin" /> Saving...</> : "Save Changes"}
            </button>
          </div>
        </motion.div>
      )}
    </div>
  );
}

function ProfileRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-center gap-3 p-3.5">
      <div className="h-9 w-9 rounded-xl bg-secondary flex items-center justify-center text-foreground">{icon}</div>
      <div className="flex-1 min-w-0">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="text-sm font-medium truncate">{value}</p>
      </div>
    </div>
  );
}
