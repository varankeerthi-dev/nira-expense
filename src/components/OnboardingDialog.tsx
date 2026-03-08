import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, ChevronRight, Loader2 } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useCurrency, CURRENCIES, type CurrencyCode } from "@/contexts/CurrencyContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export function OnboardingDialog() {
  const { user } = useAuth();
  const { setCurrency } = useCurrency();
  const [nickname, setNickname] = useState(
    user?.user_metadata?.full_name?.split(" ")[0] || user?.user_metadata?.name?.split(" ")[0] || ""
  );
  const [selectedCurrency, setSelectedCurrency] = useState<CurrencyCode>("INR");
  const [step, setStep] = useState<1 | 2>(1);
  const [loading, setLoading] = useState(false);
  const [show, setShow] = useState(true);

  if (!show) return null;

  const handleFinish = async () => {
    if (!nickname.trim()) {
      toast.error("Please enter your name");
      return;
    }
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
      localStorage.setItem(`onboarding_done_${user!.id}`, "true");
      setShow(false);
      toast.success("You're all set! 🎉");
    } catch {
      toast.error("Something went wrong");
    } finally {
      setLoading(false);
    }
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
        <div className="flex flex-col items-center gap-2 mb-6">
          <div className="h-14 w-14 rounded-2xl bg-primary/10 flex items-center justify-center">
            <Sparkles className="h-7 w-7 text-primary" />
          </div>
          <h2 className="text-xl font-bold tracking-tight">
            {step === 1 ? "Welcome aboard! 👋" : "Pick your currency"}
          </h2>
          <p className="text-sm text-muted-foreground text-center">
            {step === 1
              ? "What do your friends politely call you?"
              : "All your transactions will show in this currency"}
          </p>
        </div>

        {/* Step indicator */}
        <div className="flex gap-2 justify-center mb-6">
          {[1, 2].map((s) => (
            <div
              key={s}
              className={`h-1.5 rounded-full transition-all ${
                s === step ? "w-8 bg-primary" : "w-4 bg-muted"
              }`}
            />
          ))}
        </div>

        <AnimatePresence mode="wait">
          {step === 1 ? (
            <motion.div
              key="step1"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-5"
            >
              <div>
                <label className="text-xs font-medium text-muted-foreground ml-1 mb-1.5 block">
                  Your Name
                </label>
                <input
                  type="text"
                  placeholder="e.g. Arjun, Priya, Alex..."
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  maxLength={50}
                  className="w-full py-3.5 px-4 rounded-xl border border-border bg-background text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 transition-all"
                  autoFocus
                />
              </div>

              <button
                onClick={() => {
                  if (!nickname.trim()) {
                    toast.error("Please enter your name");
                    return;
                  }
                  setStep(2);
                }}
                className="w-full py-3.5 rounded-xl bg-primary text-primary-foreground font-semibold text-sm hover:opacity-90 transition-opacity flex items-center justify-center gap-2"
              >
                Next <ChevronRight className="h-4 w-4" />
              </button>
            </motion.div>
          ) : (
            <motion.div
              key="step2"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="space-y-4"
            >
              <div className="grid grid-cols-2 gap-2 max-h-[280px] overflow-y-auto pr-1">
                {CURRENCIES.map((c) => (
                  <button
                    key={c.code}
                    onClick={() => setSelectedCurrency(c.code)}
                    className={`flex items-center gap-2.5 p-3 rounded-xl border text-left transition-all text-sm ${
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

              <button
                onClick={handleFinish}
                disabled={loading}
                className="w-full py-3.5 rounded-xl bg-primary text-primary-foreground font-bold text-sm hover:opacity-90 transition-opacity flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> Setting up...
                  </>
                ) : (
                  "Let's Go! 🚀"
                )}
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
