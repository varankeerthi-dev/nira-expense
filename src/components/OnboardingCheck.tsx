import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { OnboardingDialog } from "./OnboardingDialog";

export function OnboardingCheck() {
  const { user } = useAuth();
  const [showOnboarding, setShowOnboarding] = useState(false);

  useEffect(() => {
    if (!user) return;
    const done = localStorage.getItem(`onboarding_done_${user.id}`);
    if (!done) {
      setShowOnboarding(true);
    }
  }, [user]);

  if (!showOnboarding) return null;
  return <OnboardingDialog />;
}
