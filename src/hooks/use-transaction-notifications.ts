import { useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

export function useTransactionNotifications() {
  const { user } = useAuth();
  const permissionRef = useRef<NotificationPermission>("default");

  // Request browser notification permission on mount
  useEffect(() => {
    if ("Notification" in window) {
      if (Notification.permission === "default") {
        Notification.requestPermission().then((p) => {
          permissionRef.current = p;
        });
      } else {
        permissionRef.current = Notification.permission;
      }
    }
  }, []);

  useEffect(() => {
    if (!user) return;

    const channel = supabase
      .channel("txn-notifications")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "transactions" },
        async (payload) => {
          const newTxn = payload.new as {
            id: string;
            title: string;
            amount: number;
            type: string;
            user_id: string;
            project_id: string | null;
          };

          // Don't notify for own transactions
          if (newTxn.user_id === user.id) return;
          // Only notify for project transactions
          if (!newTxn.project_id) return;

          // Get who added it
          const { data: profile } = await supabase
            .from("profiles")
            .select("display_name, email")
            .eq("user_id", newTxn.user_id)
            .single();

          const addedBy = profile?.display_name || profile?.email?.split("@")[0] || "Someone";
          let amount = new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: "INR",
            maximumFractionDigits: 0,
          }).format(newTxn.amount);
          
          amount = amount.replace(/₨|Rs\.?|INR/gi, "₹");

          const message = `${addedBy} added ${newTxn.type === "income" ? "income" : "expense"}: ${newTxn.title} (${amount})`;

          // In-app toast
          toast(message, {
            icon: newTxn.type === "income" ? "💰" : "💸",
            duration: 5000,
          });

          // Browser push notification
          if ("Notification" in window && Notification.permission === "granted") {
            try {
              new Notification("New Transaction", {
                body: message,
                icon: "/favicon.ico",
                tag: `txn-${newTxn.id}`,
              });
            } catch {
              // Silent fail for environments that don't support it
            }
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user]);
}
