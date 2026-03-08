import { useEffect, useState } from "react";
import { useLatestBackup, useRestoreBackup } from "@/hooks/use-backup";
import { useAuth } from "@/contexts/AuthContext";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { format } from "date-fns";

const DEVICE_KEY = "grouptab_device_id";

function getDeviceId(): string {
  let id = localStorage.getItem(DEVICE_KEY);
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem(DEVICE_KEY, id);
  }
  return id;
}

export function RestorePrompt() {
  const { user } = useAuth();
  const { data: latestBackup, isLoading } = useLatestBackup();
  const restoreMutation = useRestoreBackup();
  const [showPrompt, setShowPrompt] = useState(false);

  useEffect(() => {
    if (!user || isLoading || !latestBackup) return;

    // Check if this is a "new device" by seeing if we've dismissed before
    const dismissedKey = `restore_dismissed_${user.id}`;
    const dismissed = sessionStorage.getItem(dismissedKey);
    if (dismissed) return;

    // Check if device has any local data already (existing user on this device)
    const hasLocalSession = localStorage.getItem(`restore_seen_${user.id}`);
    if (hasLocalSession) return;

    // New device/browser — show restore prompt
    setShowPrompt(true);
  }, [user, latestBackup, isLoading]);

  const handleRestore = async () => {
    if (!latestBackup || !user) return;
    await restoreMutation.mutateAsync(latestBackup.id);
    localStorage.setItem(`restore_seen_${user.id}`, "true");
    sessionStorage.setItem(`restore_dismissed_${user.id}`, "true");
    setShowPrompt(false);
  };

  const handleSkip = () => {
    if (user) {
      localStorage.setItem(`restore_seen_${user.id}`, "true");
      sessionStorage.setItem(`restore_dismissed_${user.id}`, "true");
    }
    setShowPrompt(false);
  };

  if (!showPrompt || !latestBackup) return null;

  return (
    <AlertDialog open={showPrompt} onOpenChange={setShowPrompt}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Restore Your Data?</AlertDialogTitle>
          <AlertDialogDescription>
            We found a backup from{" "}
            <strong>{format(new Date(latestBackup.created_at), "PPP 'at' p")}</strong>.
            Would you like to restore your transactions, notes, and projects?
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel onClick={handleSkip}>Start Fresh</AlertDialogCancel>
          <AlertDialogAction
            onClick={handleRestore}
            disabled={restoreMutation.isPending}
          >
            {restoreMutation.isPending ? "Restoring..." : "Restore Data"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
