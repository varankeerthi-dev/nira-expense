import { motion } from "framer-motion";
import { Wallet } from "lucide-react";
import { lovable } from "@/integrations/lovable";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useState } from "react";

export default function Login() {
  const [loading, setLoading] = useState(false);

  const handleGoogleSignIn = async () => {
    setLoading(true);
    try {
      // Use popup to bypass iframe cookie restrictions in Lovable preview
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          skipBrowserRedirect: true,
          redirectTo: window.location.origin,
        },
      });

      if (error) {
        toast.error("Sign in failed. Please try again.");
        console.error("Auth error:", error);
        return;
      }

      if (data?.url) {
        const popup = window.open(data.url, "oauth", "width=500,height=600");

        if (!popup) {
          // Fallback to lovable auth if popup blocked
          await lovable.auth.signInWithOAuth("google", {
            redirect_uri: window.location.origin,
          });
          return;
        }

        const messageHandler = (event: MessageEvent) => {
          if (event.origin === window.location.origin && event.data?.type === "oauth-complete") {
            popup?.close();
            window.removeEventListener("message", messageHandler);
            window.location.reload();
          }
        };
        window.addEventListener("message", messageHandler);

        // Also poll for session in case postMessage doesn't fire
        const interval = setInterval(async () => {
          const { data: sessionData } = await supabase.auth.getSession();
          if (sessionData?.session) {
            clearInterval(interval);
            popup?.close();
            window.removeEventListener("message", messageHandler);
            window.location.reload();
          }
        }, 1000);

        // Clean up after 2 minutes
        setTimeout(() => {
          clearInterval(interval);
          window.removeEventListener("message", messageHandler);
        }, 120000);
      }
    } catch (err) {
      toast.error("Something went wrong.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-6 bg-background">
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-sm space-y-8 text-center"
      >
        {/* Logo */}
        <div className="flex flex-col items-center gap-3">
          <div className="h-16 w-16 rounded-2xl bg-primary flex items-center justify-center">
            <Wallet className="h-8 w-8 text-primary-foreground" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight">Group Tab Pro</h1>
          <p className="text-sm text-muted-foreground">
            Track expenses, income & projects — all in one place
          </p>
        </div>

        {/* Google Sign In */}
        <button
          onClick={handleGoogleSignIn}
          disabled={loading}
          className="w-full flex items-center justify-center gap-3 py-3 px-4 rounded-xl border border-border bg-card text-foreground font-semibold text-sm hover:bg-secondary transition-colors disabled:opacity-50"
        >
          <svg className="h-5 w-5" viewBox="0 0 24 24">
            <path
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"
              fill="#4285F4"
            />
            <path
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              fill="#34A853"
            />
            <path
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              fill="#FBBC05"
            />
            <path
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              fill="#EA4335"
            />
          </svg>
          {loading ? "Signing in..." : "Continue with Google"}
        </button>

        <p className="text-[11px] text-muted-foreground">
          By continuing, you agree to our terms of service
        </p>
      </motion.div>
    </div>
  );
}
