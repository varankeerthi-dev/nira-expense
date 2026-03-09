import { motion } from "framer-motion";
import { Wallet, Mail, Eye, EyeOff, ArrowLeft, Loader2 } from "lucide-react";
import { lovable } from "@/integrations/lovable";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useState } from "react";
import { z } from "zod";
import { Link } from "react-router-dom";
import { isNativePlatform } from "@/hooks/use-platform";

const passwordSchema = z
  .string()
  .min(8, "At least 8 characters")
  .regex(/[A-Z]/, "At least one uppercase letter")
  .regex(/[a-z]/, "At least one lowercase letter")
  .regex(/[0-9]/, "At least one number")
  .regex(/[^A-Za-z0-9]/, "At least one special character");

const emailSchema = z.string().trim().email("Invalid email address").max(255);

type View = "main" | "login" | "signup" | "forgot";

export default function Login() {
  const [view, setView] = useState<View>("main");
  const [oauthLoading, setOauthLoading] = useState<"google" | "apple" | null>(null);
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Detect if running in a native (Capacitor) app or outside Lovable preview domains
  const isStandaloneApp = () => {
    if (Capacitor.isNativePlatform()) return true;
    const hostname = window.location.hostname;
    return (
      !hostname.includes("lovable.app") &&
      !hostname.includes("lovableproject.com") &&
      !hostname.includes("localhost")
    );
  };

  const handleOAuthSignIn = async (provider: "google" | "apple") => {
    setOauthLoading(provider);
    try {
      if (isStandaloneApp()) {
        // Bypass auth-bridge for standalone APK
        const { data, error } = await supabase.auth.signInWithOAuth({
          provider,
          options: {
            redirectTo: window.location.origin,
            skipBrowserRedirect: true,
          },
        });

        if (error) {
          toast.error("Sign in failed. Please try again.");
          console.error("Auth error:", error);
          return;
        }

        // Redirect manually to OAuth provider
        if (data?.url) {
          window.location.href = data.url;
        }
      } else {
        // Use Lovable auth-bridge for web preview
        const { error } = await lovable.auth.signInWithOAuth(provider, {
          redirect_uri: window.location.origin,
        });
        if (error) {
          toast.error("Sign in failed. Please try again.");
          console.error("Auth error:", error);
        }
      }
    } catch (err) {
      toast.error("Something went wrong.");
      console.error(err);
    } finally {
      setOauthLoading(null);
    }
  };

  const validate = (forSignup: boolean) => {
    const errs: Record<string, string> = {};
    const emailResult = emailSchema.safeParse(email);
    if (!emailResult.success) errs.email = emailResult.error.issues[0].message;

    if (forSignup) {
      const pwResult = passwordSchema.safeParse(password);
      if (!pwResult.success) errs.password = pwResult.error.issues[0].message;
      if (password !== confirmPassword) errs.confirmPassword = "Passwords don't match";
      if (!displayName.trim()) errs.displayName = "Name is required";
    } else {
      if (!password) errs.password = "Password is required";
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleEmailLogin = async () => {
    if (!validate(false)) return;
    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (error) {
        toast.error(error.message === "Invalid login credentials" ? "Wrong email or password" : error.message);
      }
    } catch {
      toast.error("Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  const handleEmailSignup = async () => {
    if (!validate(true)) return;
    setLoading(true);
    try {
      const { error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: { full_name: displayName.trim() },
        },
      });
      if (error) {
        toast.error(error.message);
      } else {
        toast.success("Account created! You're now signed in.");
      }
    } catch {
      toast.error("Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    const emailResult = emailSchema.safeParse(email);
    if (!emailResult.success) {
      setErrors({ email: emailResult.error.issues[0].message });
      return;
    }
    setErrors({});
    setLoading(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (error) {
        toast.error(error.message);
      } else {
        toast.success("Check your email for a password reset link!");
        setView("login");
      }
    } catch {
      toast.error("Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setEmail("");
    setPassword("");
    setConfirmPassword("");
    setDisplayName("");
    setErrors({});
    setShowPassword(false);
  };

  const goTo = (v: View) => {
    resetForm();
    setView(v);
  };

  const passwordStrength = () => {
    let score = 0;
    if (password.length >= 8) score++;
    if (/[A-Z]/.test(password)) score++;
    if (/[a-z]/.test(password)) score++;
    if (/[0-9]/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password)) score++;
    return score;
  };

  const strengthLabel = ["", "Weak", "Fair", "Good", "Strong", "Excellent"];
  const strengthColor = ["", "bg-destructive", "bg-orange-400", "bg-yellow-400", "bg-emerald-400", "bg-emerald-500"];

  const inputClass = (field: string) =>
    `w-full py-3 px-4 rounded-xl border ${errors[field] ? "border-destructive" : "border-border"} bg-card text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 transition-all`;

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-6 bg-background">
      <motion.div
        key={view}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-sm space-y-6 text-center"
      >
        {/* Logo — always shown */}
        <div className="flex flex-col items-center gap-3">
          <div className="h-16 w-16 rounded-2xl bg-primary flex items-center justify-center">
            <Wallet className="h-8 w-8 text-primary-foreground" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight">Group Tab Pro</h1>
          {view === "main" && (
            <p className="text-sm text-muted-foreground">
              Track expenses, income & projects — all in one place
            </p>
          )}
        </div>

        {/* ─── MAIN VIEW ─── */}
        {view === "main" && (
          <div className="space-y-3">
            <button
              onClick={() => handleOAuthSignIn("google")}
              disabled={!!oauthLoading}
              className="w-full flex items-center justify-center gap-3 py-3 px-4 rounded-xl border border-border bg-card text-foreground font-semibold text-sm hover:bg-secondary transition-colors disabled:opacity-50"
            >
              <svg className="h-5 w-5" viewBox="0 0 24 24">
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4" />
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
              </svg>
              {oauthLoading === "google" ? "Signing in..." : "Continue with Google"}
            </button>

            <button
              onClick={() => handleOAuthSignIn("apple")}
              disabled={!!oauthLoading}
              className="w-full flex items-center justify-center gap-3 py-3 px-4 rounded-xl border border-border bg-foreground text-background font-semibold text-sm hover:opacity-90 transition-opacity disabled:opacity-50"
            >
              <svg className="h-5 w-5" viewBox="0 0 24 24" fill="currentColor">
                <path d="M17.05 20.28c-.98.95-2.05.88-3.08.4-1.09-.5-2.08-.48-3.24 0-1.44.62-2.2.44-3.06-.4C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z" />
              </svg>
              {oauthLoading === "apple" ? "Signing in..." : "Continue with Apple"}
            </button>

            {/* Divider */}
            <div className="flex items-center gap-3 py-1">
              <div className="flex-1 h-px bg-border" />
              <span className="text-xs text-muted-foreground">or</span>
              <div className="flex-1 h-px bg-border" />
            </div>

            <button
              onClick={() => goTo("login")}
              className="w-full flex items-center justify-center gap-3 py-3 px-4 rounded-xl border border-border bg-card text-foreground font-semibold text-sm hover:bg-secondary transition-colors"
            >
              <Mail className="h-5 w-5" />
              Continue with Email
            </button>
          </div>
        )}

        {/* ─── LOGIN VIEW ─── */}
        {view === "login" && (
          <div className="space-y-4 text-left">
            <button onClick={() => goTo("main")} className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors">
              <ArrowLeft className="h-4 w-4" /> Back
            </button>
            <h2 className="text-lg font-semibold text-center">Sign in with email</h2>

            <div className="space-y-3">
              <div>
                <input type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass("email")} />
                {errors.email && <p className="text-xs text-destructive mt-1 ml-1">{errors.email}</p>}
              </div>
              <div className="relative">
                <input type={showPassword ? "text" : "password"} placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} className={inputClass("password")} />
                <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
                {errors.password && <p className="text-xs text-destructive mt-1 ml-1">{errors.password}</p>}
              </div>
            </div>

            <button onClick={() => goTo("forgot")} className="text-xs text-primary hover:underline">
              Forgot password?
            </button>

            <button onClick={handleEmailLogin} disabled={loading} className="w-full py-3 rounded-xl bg-primary text-primary-foreground font-semibold text-sm hover:opacity-90 transition-opacity disabled:opacity-50 flex items-center justify-center gap-2">
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {loading ? "Signing in..." : "Sign In"}
            </button>

            <p className="text-sm text-center text-muted-foreground">
              Don't have an account?{" "}
              <button onClick={() => goTo("signup")} className="text-primary font-medium hover:underline">Sign up</button>
            </p>
          </div>
        )}

        {/* ─── SIGNUP VIEW ─── */}
        {view === "signup" && (
          <div className="space-y-4 text-left">
            <button onClick={() => goTo("main")} className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors">
              <ArrowLeft className="h-4 w-4" /> Back
            </button>
            <h2 className="text-lg font-semibold text-center">Create your account</h2>

            <div className="space-y-3">
              <div>
                <input type="text" placeholder="Full Name" value={displayName} onChange={(e) => setDisplayName(e.target.value)} className={inputClass("displayName")} maxLength={100} />
                {errors.displayName && <p className="text-xs text-destructive mt-1 ml-1">{errors.displayName}</p>}
              </div>
              <div>
                <input type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass("email")} />
                {errors.email && <p className="text-xs text-destructive mt-1 ml-1">{errors.email}</p>}
              </div>
              <div className="relative">
                <input type={showPassword ? "text" : "password"} placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} className={inputClass("password")} />
                <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
                {errors.password && <p className="text-xs text-destructive mt-1 ml-1">{errors.password}</p>}
              </div>

              {/* Password strength meter */}
              {password && (
                <div className="space-y-1.5">
                  <div className="flex gap-1">
                    {[1, 2, 3, 4, 5].map((i) => (
                      <div key={i} className={`h-1 flex-1 rounded-full transition-colors ${i <= passwordStrength() ? strengthColor[passwordStrength()] : "bg-muted"}`} />
                    ))}
                  </div>
                  <p className="text-[11px] text-muted-foreground">{strengthLabel[passwordStrength()]}</p>
                  <ul className="text-[11px] text-muted-foreground space-y-0.5 ml-1">
                    <li className={password.length >= 8 ? "text-emerald-500" : ""}>• At least 8 characters</li>
                    <li className={/[A-Z]/.test(password) ? "text-emerald-500" : ""}>• One uppercase letter</li>
                    <li className={/[a-z]/.test(password) ? "text-emerald-500" : ""}>• One lowercase letter</li>
                    <li className={/[0-9]/.test(password) ? "text-emerald-500" : ""}>• One number</li>
                    <li className={/[^A-Za-z0-9]/.test(password) ? "text-emerald-500" : ""}>• One special character</li>
                  </ul>
                </div>
              )}

              <div>
                <input type="password" placeholder="Confirm Password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className={inputClass("confirmPassword")} />
                {errors.confirmPassword && <p className="text-xs text-destructive mt-1 ml-1">{errors.confirmPassword}</p>}
              </div>
            </div>

            <button onClick={handleEmailSignup} disabled={loading} className="w-full py-3 rounded-xl bg-primary text-primary-foreground font-semibold text-sm hover:opacity-90 transition-opacity disabled:opacity-50 flex items-center justify-center gap-2">
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {loading ? "Creating account..." : "Create Account"}
            </button>

            <p className="text-sm text-center text-muted-foreground">
              Already have an account?{" "}
              <button onClick={() => goTo("login")} className="text-primary font-medium hover:underline">Sign in</button>
            </p>
          </div>
        )}

        {/* ─── FORGOT PASSWORD VIEW ─── */}
        {view === "forgot" && (
          <div className="space-y-4 text-left">
            <button onClick={() => goTo("login")} className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors">
              <ArrowLeft className="h-4 w-4" /> Back
            </button>
            <h2 className="text-lg font-semibold text-center">Reset your password</h2>
            <p className="text-sm text-muted-foreground text-center">Enter your email and we'll send you a reset link.</p>

            <div>
              <input type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass("email")} />
              {errors.email && <p className="text-xs text-destructive mt-1 ml-1">{errors.email}</p>}
            </div>

            <button onClick={handleForgotPassword} disabled={loading} className="w-full py-3 rounded-xl bg-primary text-primary-foreground font-semibold text-sm hover:opacity-90 transition-opacity disabled:opacity-50 flex items-center justify-center gap-2">
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {loading ? "Sending..." : "Send Reset Link"}
            </button>
          </div>
        )}

        <p className="text-[11px] text-muted-foreground">
          By continuing, you agree to our terms of service
        </p>
      </motion.div>
    </div>
  );
}
