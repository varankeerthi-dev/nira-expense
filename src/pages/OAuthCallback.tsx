import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { isNativePlatform } from "@/hooks/use-platform";

/**
 * Lightweight OAuth callback handler.
 * After the OAuth provider redirects back, this page:
 * 1. Extracts the auth code/tokens from the URL
 * 2. Exchanges them for a session via Supabase
 * 3. Navigates to home
 *
 * For native apps, the deep-link listener in AuthContext handles re-entry,
 * but this page serves as the web fallback.
 */
export default function OAuthCallback() {
  const navigate = useNavigate();

  useEffect(() => {
    const handleCallback = async () => {
      try {
        // Supabase client auto-detects hash fragments (#access_token=...)
        // and query params (?code=...) from the current URL.
        const { data, error } = await supabase.auth.getSession();

        if (error) {
          console.error("OAuth callback error:", error);
        }

        if (data?.session) {
          navigate("/", { replace: true });
          return;
        }

        // If no session yet, try exchanging code from URL params
        const params = new URLSearchParams(window.location.search);
        const code = params.get("code");

        if (code) {
          const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
          if (exchangeError) {
            console.error("Code exchange error:", exchangeError);
          }
        }

        // After exchange attempt, redirect home (auth state listener will handle the rest)
        navigate("/", { replace: true });
      } catch (err) {
        console.error("OAuth callback failed:", err);
        navigate("/login", { replace: true });
      }
    };

    handleCallback();
  }, [navigate]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="h-8 w-8 rounded-full border-2 border-primary border-t-transparent animate-spin" />
    </div>
  );
}
