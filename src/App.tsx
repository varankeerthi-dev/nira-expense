import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate, useSearchParams } from "react-router-dom";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { CurrencyProvider } from "@/contexts/CurrencyContext";
import { useApprovalStatus } from "@/hooks/use-approval";
import { useTransactionNotifications } from "@/hooks/use-transaction-notifications";
import { AppLayout } from "@/components/AppLayout";
import { OnboardingCheck } from "@/components/OnboardingCheck";
import Home from "@/pages/Home";
import Expenses from "@/pages/Expenses";
import Notes from "@/pages/Notes";
import SettingsPage from "@/pages/SettingsPage";
import TransactionHistory from "@/pages/TransactionHistory";
import CalendarView from "@/pages/CalendarView";
import SmsTransactions from "@/pages/SmsTransactions";
import AdminDashboard from "@/pages/AdminDashboard";
import ExportPage from "@/pages/ExportPage";
import FAQPage from "@/pages/FAQPage";
import ProfilePage from "@/pages/ProfilePage";
import NotificationsPage from "@/pages/NotificationsPage";
import ProjectMembers from "@/pages/ProjectMembers";
import JoinProject from "@/pages/JoinProject";
import { RestorePrompt } from "@/components/RestorePrompt";
import PendingApproval from "@/pages/PendingApproval";
import Login from "@/pages/Login";
import NotFound from "./pages/NotFound";
import ResetPassword from "./pages/ResetPassword";
import OAuthCallback from "./pages/OAuthCallback";

const queryClient = new QueryClient();

function ProtectedRoutes() {
  const { user, loading } = useAuth();
  const { isApproved, loading: approvalLoading, trialExpired } = useApprovalStatus();
  const [searchParams] = useSearchParams();
  useTransactionNotifications();
  const isPreview = searchParams.get("preview") === "true" || sessionStorage.getItem("preview_mode") === "true";

  if (searchParams.get("preview") === "true") {
    sessionStorage.setItem("preview_mode", "true");
  }

  if (!isPreview && (loading || approvalLoading)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="h-8 w-8 rounded-full border-2 border-primary border-t-transparent animate-spin" />
      </div>
    );
  }

  if (!isPreview && !user) return <Navigate to="/login" replace />;
  if (!isPreview && (!isApproved || trialExpired)) return <PendingApproval trialExpired={trialExpired} />;

  return (
    <>
      <OnboardingCheck />
      <RestorePrompt />
      <Routes>
        <Route element={<AppLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/expenses" element={<Expenses />} />
          <Route path="/notes" element={<Notes />} />
          <Route path="/transactions" element={<TransactionHistory />} />
          <Route path="/calendar" element={<CalendarView />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/notifications" element={<NotificationsPage />} />
          <Route path="/sms" element={<SmsTransactions />} />
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="/export" element={<ExportPage />} />
          <Route path="/faq" element={<FAQPage />} />
          <Route path="/project/:projectId/members" element={<ProjectMembers />} />
        </Route>
        <Route path="/join/:code" element={<JoinProject />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </>
  );
}

function AppRoutes() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="h-8 w-8 rounded-full border-2 border-primary border-t-transparent animate-spin" />
      </div>
    );
  }

  // Don't redirect away from reset-password even if user has a session (recovery token creates one)
  const isRecoveryFlow = window.location.hash.includes("type=recovery") || window.location.pathname === "/reset-password";

  return (
    <Routes>
      <Route path="/login" element={user && !isRecoveryFlow ? <Navigate to="/" replace /> : <Login />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route path="/oauth-callback" element={<OAuthCallback />} />
      <Route path="/*" element={<ProtectedRoutes />} />
    </Routes>
  );
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <CurrencyProvider>
            <AppRoutes />
          </CurrencyProvider>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
