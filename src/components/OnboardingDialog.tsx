import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, ChevronRight, Loader2, Plus, X } from "lucide-react";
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

interface EmiEntry {
  amount: string;
  due_date: string;
  description: string;
}

export function OnboardingDialog() {
  const { user } = useAuth();
  const { setCurrency } = useCurrency();
  const [nickname, setNickname] = useState(
    user?.user_metadata?.full_name?.split(" ")[0] || user?.user_metadata?.name?.split(" ")[0] || ""
  );
  const [selectedCurrency, setSelectedCurrency] = useState<CurrencyCode>("INR");
  const [occupation, setOccupation] = useState("");
  const [monthlySalary, setMonthlySalary] = useState("");
  const [emis, setEmis] = useState<EmiEntry[]>([{ amount: "", due_date: "", description: "" }]);
  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [loading, setLoading] = useState(false);
  const [show, setShow] = useState(true);

  if (!show) return null;

  const totalSteps = 5;

  const addEmi = () => {
    setEmis([...emis, { amount: "", due_date: "", description: "" }]);
  };

  const removeEmi = (index: number) => {
    if (emis.length <= 1) return;
    setEmis(emis.filter((_, i) => i !== index));
  };

  const updateEmi = (index: number, field: keyof EmiEntry, value: string) => {
    const updated = [...emis];
    updated[index] = { ...updated[index], [field]: value };
    setEmis(updated);
  };

  const handleFinish = async () => {
    setLoading(true);
    try {
      await supabase
        .from("profiles")
        .update({
          nickname: nickname.trim(),
          display_name: nickname.trim(),
          preferred_currency: selectedCurrency,
        } as any)
        .eq("user_id", user!.id);

      await setCurrency(selectedCurrency);
      localStorage.setItem(`nira_occupation_${user!.id}`, occupation);
      localStorage.setItem(`nira_salary_${user!.id}`, monthlySalary);

      // Save EMIs to database
      const validEmis = emis.filter((e) => e.amount && e.due_date && e.description.trim());
      if (validEmis.length > 0) {
        await supabase.from("user_emis").insert(
          validEmis.map((e) => ({
            user_id: user!.id,
            amount: parseFloat(e.amount),
            due_date: e.due_date,
            description: e.description.trim(),
          }))
        );
      }

      localStorage.setItem(`onboarding_done_${user!.id}`, "true");
      setShow(false);
      toast.success("You're all set! 🎉");
    } catch {
      toast.error("Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  const stepTitles: Record<number, { title: string; desc: string }> = {
    1: { title: "Welcome to NI₹A! 👋", desc: "What do your friends politely call you?" },
    2: { title: "What do you do?", desc: "Pick what describes you best" },
    3: { title: "Monthly income?", desc: "Helps us set budgets — totally optional" },
    4: { title: "Any fixed EMIs?", desc: "Track recurring payments you're grinding on" },
    5: { title: "Pick your currency", desc: "All transactions show in this currency" },
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/60 backdrop-blur-sm px-6">
      <motion.div
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: "spring", duration: 0.5 }}
        className="w-full max-w-sm bg-card rounded-3xl p-6 shadow-2xl border border-border"
      >
        {/* Header */}
        <div className="flex flex-col items-center gap-2 mb-5">
          <div className="h-14 w-14 rounded-2xl bg-primary/10 flex items-center justify-center">
            <Sparkles className="h-7 w-7 text-primary" />
          </div>
          <h2 className="text-xl font-bold tracking-tight">{stepTitles[step].title}</h2>
          <p className="text-sm text-muted-foreground text-center">{stepTitles[step].desc}</p>
        </div>

        {/* Step indicator */}
        <div className="flex gap-1.5 justify-center mb-5">
          {Array.from({ length: totalSteps }, (_, i) => i + 1).map((s) => (
            <div
              key={s}
              className={`h-1.5 rounded-full transition-all ${
                s === step ? "w-8 bg-primary" : s < step ? "w-4 bg-primary/40" : "w-4 bg-muted"
              }`}
            />
          ))}
        </div>

        <AnimatePresence mode="wait">
          {/* Step 1: Name */}
          {step === 1 && (
            <motion.div key="step1" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-4">
              <div>
                <label className="text-xs font-medium text-muted-foreground ml-1 mb-1.5 block">Your Name</label>
                <input
                  type="text"
                  placeholder="e.g. Arjun, Priya, Alex..."
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  maxLength={50}
                  className="w-full py-3 px-4 rounded-xl border border-border bg-background text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 transition-all"
                  autoFocus
                />
              </div>
              <button
                onClick={() => {
                  if (!nickname.trim()) { toast.error("Please enter your name"); return; }
                  setStep(2);
                }}
                className="w-full py-3 rounded-xl bg-primary text-primary-foreground font-semibold text-sm hover:opacity-90 transition-opacity flex items-center justify-center gap-2"
              >
                Next <ChevronRight className="h-4 w-4" />
              </button>
            </motion.div>
          )}

          {/* Step 2: Occupation */}
          {step === 2 && (
            <motion.div key="step2" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-4">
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
              <div className="flex gap-2">
                <button onClick={() => setStep(1)} className="flex-1 py-3 rounded-xl border border-border text-sm font-medium hover:bg-secondary/50 transition-colors">Back</button>
                <button
                  onClick={() => {
                    if (!occupation) { toast.error("Pick one!"); return; }
                    setStep(3);
                  }}
                  className="flex-[2] py-3 rounded-xl bg-primary text-primary-foreground font-semibold text-sm hover:opacity-90 transition-opacity flex items-center justify-center gap-2"
                >
                  Next <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </motion.div>
          )}

          {/* Step 3: Monthly Salary */}
          {step === 3 && (
            <motion.div key="step3" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-4">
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
                    className="w-full py-3 pl-9 pr-4 rounded-xl border border-border bg-background text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 transition-all"
                    autoFocus
                  />
                </div>
                <p className="text-[10px] text-muted-foreground mt-1.5 ml-1">You can skip this — it's just for smarter budgets</p>
              </div>
              <div className="flex gap-2">
                <button onClick={() => setStep(2)} className="flex-1 py-3 rounded-xl border border-border text-sm font-medium hover:bg-secondary/50 transition-colors">Back</button>
                <button
                  onClick={() => setStep(4)}
                  className="flex-[2] py-3 rounded-xl bg-primary text-primary-foreground font-semibold text-sm hover:opacity-90 transition-opacity flex items-center justify-center gap-2"
                >
                  {monthlySalary ? "Next" : "Skip"} <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </motion.div>
          )}

          {/* Step 4: EMIs */}
          {step === 4 && (
            <motion.div key="step4" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-3">
              <div className="max-h-[240px] overflow-y-auto space-y-3 pr-1">
                {emis.map((emi, idx) => (
                  <div key={idx} className="relative border border-border rounded-xl p-3 space-y-2 bg-background">
                    {emis.length > 1 && (
                      <button
                        onClick={() => removeEmi(idx)}
                        className="absolute top-2 right-2 h-5 w-5 rounded-full bg-muted flex items-center justify-center"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    )}
                    <input
                      type="text"
                      placeholder="What for? (e.g. Car loan, Rent)"
                      value={emi.description}
                      onChange={(e) => updateEmi(idx, "description", e.target.value)}
                      className="w-full py-2 px-3 rounded-lg border border-border bg-background text-foreground text-xs placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
                    />
                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-xs font-semibold">₹</span>
                        <input
                          type="number"
                          inputMode="numeric"
                          placeholder="Amount"
                          value={emi.amount}
                          onChange={(e) => updateEmi(idx, "amount", e.target.value)}
                          className="w-full py-2 pl-7 pr-3 rounded-lg border border-border bg-background text-foreground text-xs placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
                        />
                      </div>
                      <input
                        type="date"
                        value={emi.due_date}
                        onChange={(e) => updateEmi(idx, "due_date", e.target.value)}
                        className="flex-1 py-2 px-3 rounded-lg border border-border bg-background text-foreground text-xs focus:outline-none focus:ring-2 focus:ring-primary/30"
                      />
                    </div>
                  </div>
                ))}
              </div>

              <button
                onClick={addEmi}
                className="w-full py-2 rounded-xl border-2 border-dashed border-border text-xs font-medium text-muted-foreground hover:bg-secondary/50 transition-colors flex items-center justify-center gap-1.5"
              >
                <Plus className="h-3.5 w-3.5" /> Another EMI?
              </button>

              <div className="flex gap-2">
                <button onClick={() => setStep(3)} className="flex-1 py-3 rounded-xl border border-border text-sm font-medium hover:bg-secondary/50 transition-colors">Back</button>
                <button
                  onClick={() => setStep(5)}
                  className="flex-[2] py-3 rounded-xl bg-primary text-primary-foreground font-semibold text-sm hover:opacity-90 transition-opacity flex items-center justify-center gap-2"
                >
                  {emis.some((e) => e.amount && e.description) ? "Next" : "Skip"} <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </motion.div>
          )}

          {/* Step 5: Currency */}
          {step === 5 && (
            <motion.div key="step5" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }} className="space-y-4">
              <div className="grid grid-cols-2 gap-2 max-h-[220px] overflow-y-auto pr-1">
                {CURRENCIES.map((c) => (
                  <button
                    key={c.code}
                    onClick={() => setSelectedCurrency(c.code)}
                    className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-left transition-all text-sm ${
                      selectedCurrency === c.code
                        ? "border-primary bg-primary/10 ring-1 ring-primary/30"
                        : "border-border bg-background hover:bg-secondary/50"
                    }`}
                  >
                    <span className="text-lg">{c.flag}</span>
                    <div className="min-w-0">
                      <p className="font-semibold text-xs">{c.code}</p>
                      <p className="text-[10px] text-muted-foreground truncate">{c.symbol}</p>
                    </div>
                  </button>
                ))}
              </div>
              <div className="flex gap-2">
                <button onClick={() => setStep(4)} className="flex-1 py-3 rounded-xl border border-border text-sm font-medium hover:bg-secondary/50 transition-colors">Back</button>
                <button
                  onClick={handleFinish}
                  disabled={loading}
                  className="flex-[2] py-3 rounded-xl bg-primary text-primary-foreground font-bold text-sm hover:opacity-90 transition-opacity flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {loading ? <><Loader2 className="h-4 w-4 animate-spin" /> Setting up...</> : "Let's Go! 🚀"}
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
