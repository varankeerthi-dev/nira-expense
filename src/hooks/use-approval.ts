import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export function useApprovalStatus() {
  const { user } = useAuth();
  const [isApproved, setIsApproved] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setIsApproved(null);
      setLoading(false);
      return;
    }

    supabase
      .from("profiles")
      .select("is_approved")
      .eq("user_id", user.id)
      .single()
      .then(({ data, error }) => {
        if (error) {
          console.error("Approval check error:", error);
          setIsApproved(false);
        } else {
          setIsApproved(data?.is_approved ?? false);
        }
        setLoading(false);
      });
  }, [user]);

  return { isApproved, loading };
}
