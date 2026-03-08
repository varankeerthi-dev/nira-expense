import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { OnboardingDialog } from "./OnboardingDialog";

export function OnboardingCheck() {
  const { user } = useAuth();
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    if (!user) return;

    // Quick check: if localStorage says done, skip DB call
    const done = localStorage.getItem(`onboarding_done_${user.id}`);
    if (done) {
      setChecked(true);
      return;
    }

    // Check DB: if profile has nickname set, onboarding was already completed
    supabase
      .from("profiles")
      .select("nickname")
      .eq("user_id", user.id)
      .single()
      .then(({ data }) => {
        if (data?.nickname && data.nickname.trim() !== "") {
          // Already onboarded — set localStorage so we don't check DB again
          localStorage.setItem(`onboarding_done_${user.id}`, "true");
          setChecked(true);
        } else {
          setShowOnboarding(true);
          setChecked(true);
        }
      });
  }, [user]);

  if (!checked || !showOnboarding) return null;
  return <OnboardingDialog />;
}
