import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AppLayout } from "@/components/AppLayout";
import Home from "@/pages/Home";
import Expenses from "@/pages/Expenses";
import Notes from "@/pages/Notes";
import SettingsPage from "@/pages/SettingsPage";
import TransactionHistory from "@/pages/TransactionHistory";
import SmsTransactions from "@/pages/SmsTransactions";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route element={<AppLayout />}>
            <Route path="/" element={<Home />} />
            <Route path="/expenses" element={<Expenses />} />
            <Route path="/notes" element={<Notes />} />
            <Route path="/transactions" element={<TransactionHistory />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/sms" element={<SmsTransactions />} />
          </Route>
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
