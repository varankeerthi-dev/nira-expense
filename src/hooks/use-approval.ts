import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export function useApprovalStatus() {
  const { user } = useAuth();
  const [isApproved, setIsApproved] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);
  const [trialExpired, setTrialExpired] = useState(false);
  const [trialExpiresAt, setTrialExpiresAt] = useState<string | null>(null);

  useEffect(() => {
    if (!user) {
      setIsApproved(null);
      setLoading(false);
      return;
    }

    supabase
      .from("profiles")
      .select("is_approved, trial_expires_at")
      .eq("user_id", user.id)
      .single()
      .then(({ data, error }) => {
        if (error) {
          console.error("Approval check error:", error);
          setIsApproved(false);
        } else {
          const approved = data?.is_approved ?? false;
          const expiresAt = (data as any)?.trial_expires_at as string | null;
          setTrialExpiresAt(expiresAt);

          // If approved and trial has an expiry date, check if expired
          if (approved && expiresAt) {
            const expired = new Date(expiresAt) < new Date();
            setTrialExpired(expired);
            setIsApproved(!expired);
          } else {
            // null trial_expires_at = unlimited (admin extended)
            setIsApproved(approved);
            setTrialExpired(false);
          }
        }
        setLoading(false);
      });
  }, [user]);

  return { isApproved, loading, trialExpired, trialExpiresAt };
}
