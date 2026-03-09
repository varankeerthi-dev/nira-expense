import { motion } from "framer-motion";
import { Clock, LogOut, AlertTriangle } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

interface PendingApprovalProps {
  trialExpired?: boolean;
}

export default function PendingApproval({ trialExpired = false }: PendingApprovalProps) {
  const { signOut, user } = useAuth();

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-6 bg-background">
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-sm space-y-6 text-center"
      >
        <div className="flex flex-col items-center gap-4">
          <div className={`h-20 w-20 rounded-full flex items-center justify-center ${
            trialExpired ? "bg-destructive/15" : "bg-amber-500/15"
          }`}>
            {trialExpired ? (
              <AlertTriangle className="h-10 w-10 text-destructive" />
            ) : (
              <Clock className="h-10 w-10 text-amber-500" />
            )}
          </div>
          <h1 className="text-2xl font-bold tracking-tight">
            {trialExpired ? "Trial Expired" : "Pending Approval"}
          </h1>
          <p className="text-sm text-muted-foreground leading-relaxed">
            {trialExpired ? (
              <>
                Your 3-month free trial for <span className="font-medium text-foreground">{user?.email}</span> has
                expired. Please contact the admin to extend your access.
              </>
            ) : (
              <>
                Your account <span className="font-medium text-foreground">{user?.email}</span> is
                waiting for admin approval. You'll get access once approved.
              </>
            )}
          </p>
        </div>

        <div className="glass-card rounded-2xl p-4 text-left space-y-2">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
            What happens next?
          </p>
          <ul className="text-sm text-muted-foreground space-y-1.5">
            {trialExpired ? (
              <>
                <li className="flex items-start gap-2">
                  <span className="text-primary mt-0.5">•</span>
                  Contact the admin to extend your account access
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary mt-0.5">•</span>
                  Once extended, refresh the page to continue using the app
                </li>
              </>
            ) : (
              <>
                <li className="flex items-start gap-2">
                  <span className="text-primary mt-0.5">•</span>
                  The admin will review your request
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary mt-0.5">•</span>
                  Once approved, refresh the page to access the app
                </li>
              </>
            )}
          </ul>
        </div>

        <button
          onClick={() => window.location.reload()}
          className="w-full py-3 px-4 rounded-xl bg-primary text-primary-foreground font-semibold text-sm hover:opacity-90 transition-opacity"
        >
          Refresh & Check Again
        </button>

        <button
          onClick={signOut}
          className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl border border-border text-destructive font-medium text-sm hover:bg-secondary/50 transition-colors"
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </button>
      </motion.div>
    </div>
  );
}
