import { motion, AnimatePresence } from "framer-motion";
import { Plus, Bell, ArrowRight, TrendingDown, TrendingUp, Wallet, Settings, Camera, X } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { NiraLogo } from "@/components/NiraLogo";

import { Link, useNavigate } from "react-router-dom";
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Cell, PieChart, Pie } from "recharts";
import { useState, useMemo, useCallback } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useCurrency } from "@/contexts/CurrencyContext";
import { useRealtimeTransactions } from "@/hooks/use-realtime-transactions";
import { useRealtimeProjects } from "@/hooks/use-realtime-projects";
import { format } from "date-fns";
import { ScreenshotExpenseDialog } from "@/components/ScreenshotExpenseDialog";
import { CreateProjectDialog } from "@/components/CreateProjectDialog";

const categoryIcons: Record<string, string> = {
  food: "🍽️", transport: "🚗", utilities: "⚡", entertainment: "🎬",
  supplies: "📦", software: "🛠️", other: "📋",
  salary: "💰", freelance: "💼", investment: "📈", business: "🚀", gift: "🎁", refund: "🔄",
};

export default function Home() {
  const { user } = useAuth();
  const { formatAmount: formatINR } = useCurrency();
  const isPreview = !user;
  const [dashboardView, setDashboardView] = useState<"expense" | "income">("expense");
  const [screenshotOpen, setScreenshotOpen] = useState(false);
  const [createProjectOpen, setCreateProjectOpen] = useState(false);
  const [selectedMonth, setSelectedMonth] = useState<string | null>(null);
  const navigate = useNavigate();

  const currentMonth = useMemo(() => new Date(), []);
  const { expenses: dbExpenses, incomes: dbIncomes, totalExpense: dbTotalExp, totalIncome: dbTotalInc, loading: txnLoading } = useRealtimeTransactions(currentMonth);
  const { transactions: allTransactions } = useRealtimeTransactions(); // all transactions for chart
  const { projects: dbProjects, loading: projLoading } = useRealtimeProjects();

  const expenses = dbExpenses;
  const incomes = dbIncomes;
  const totalExpense = dbTotalExp;
  const totalIncome = dbTotalInc;
  const netBalance = totalIncome - totalExpense;

  const projects = dbProjects;

  // Compute monthly chart data from all transactions
  const { monthlyExpenseData, monthlyIncomeChartData } = useMemo(() => {
    const expByMonth: Record<string, number> = {};
    const incByMonth: Record<string, number> = {};
    allTransactions.forEach((t) => {
      const m = format(new Date(t.date), "MMM");
      if (t.type === "expense") expByMonth[m] = (expByMonth[m] || 0) + t.amount;
      else incByMonth[m] = (incByMonth[m] || 0) + t.amount;
    });
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const last6 = months.filter((m) => expByMonth[m] || incByMonth[m]).slice(-6);
    const fallback = last6.length > 0 ? last6 : [format(new Date(), "MMM")];
    return {
      monthlyExpenseData: fallback.map((m) => ({ month: m, amount: expByMonth[m] || 0 })),
      monthlyIncomeChartData: fallback.map((m) => ({ month: m, amount: incByMonth[m] || 0 })),
    };
  }, [allTransactions]);

  // Compute category/source breakdown
  const categoryColors = ["hsl(162, 63%, 41%)", "hsl(38, 92%, 50%)", "hsl(200, 63%, 45%)", "hsl(262, 63%, 55%)", "hsl(220, 10%, 46%)"];

  // Category breakdown for selected month bar
  const monthCategoryBreakdown = useMemo(() => {
    if (!selectedMonth) return [];
    const totals: Record<string, number> = {};
    const typeFilter = dashboardView;
    allTransactions.forEach((t) => {
      if (t.type !== typeFilter) return;
      const m = format(new Date(t.date), "MMM");
      if (m !== selectedMonth) return;
      const c = t.category || "Other";
      totals[c] = (totals[c] || 0) + t.amount;
    });
    return Object.entries(totals)
      .sort(([, a], [, b]) => b - a)
      .map(([name, amount], i) => ({ name, amount, color: categoryColors[i % categoryColors.length] }));
  }, [selectedMonth, allTransactions, dashboardView]);

  const categoryData = useMemo(() => {
    const totals: Record<string, number> = {};
    expenses.forEach((e) => { const c = e.category || "Other"; totals[c] = (totals[c] || 0) + e.amount; });
    return Object.entries(totals).map(([name, val], i) => ({ name, amount: val, color: categoryColors[i % categoryColors.length] }));
  }, [expenses]);

  const incomeSourceData = useMemo(() => {
    const totals: Record<string, number> = {};
    incomes.forEach((i) => { const c = i.category || "Other"; totals[c] = (totals[c] || 0) + i.amount; });
    return Object.entries(totals).map(([name, val], i) => ({ name, amount: val, color: categoryColors[i % categoryColors.length] }));
  }, [incomes]);

  const displayName = user?.user_metadata?.full_name || user?.user_metadata?.name || "Arjun";
  const greeting = new Date().getHours() < 12 ? "Good morning" : new Date().getHours() < 17 ? "Good afternoon" : "Good evening";

  return (
    <div className="px-4 pt-12 space-y-6 pb-24">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <div style={{ color: "#032c2c" }}><NiraLogo className="text-xl" /></div>
          <p className="text-sm font-medium" style={{ color: "#032c2c" }}>{greeting}, {displayName.split(" ")[0]} 👋</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setScreenshotOpen(true)}
            className="h-10 w-10 rounded-full bg-primary flex items-center justify-center"
          >
            <Camera className="h-5 w-5 text-primary-foreground" />
          </button>
          <button
            onClick={() => navigate("/settings")}
            className="h-10 w-10 rounded-full bg-card border border-border flex items-center justify-center"
          >
            <Settings className="h-5 w-5 text-muted-foreground" />
          </button>
          <button onClick={() => navigate("/notifications")} className="h-10 w-10 rounded-full bg-card border border-border flex items-center justify-center relative">
            <Bell className="h-5 w-5 text-muted-foreground" />
            <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-primary" />
          </button>
        </div>
      </div>

      {/* Balance Card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-2xl bg-primary p-5 text-primary-foreground relative overflow-hidden"
      >
        <div className="absolute top-0 right-0 w-32 h-32 rounded-full bg-primary-foreground/10 -translate-y-8 translate-x-8" />
        <div className="absolute bottom-0 left-0 w-24 h-24 rounded-full bg-primary-foreground/5 translate-y-6 -translate-x-6" />
        <p className="text-sm opacity-80 mb-1">Net Balance This Month</p>
        {txnLoading ? (
          <Skeleton className="h-9 w-40 bg-primary-foreground/20 rounded-lg" />
        ) : (
          <p className="text-3xl font-bold tracking-tight">{formatINR(netBalance)}</p>
        )}
        <div className="flex gap-4 mt-4">
          <div className="flex-1 bg-primary-foreground/15 rounded-xl p-3">
            <p className="text-[10px] uppercase tracking-wider opacity-70">Income</p>
            {txnLoading ? <Skeleton className="h-6 w-20 bg-primary-foreground/20 rounded mt-1" /> : <p className="text-lg font-semibold">{formatINR(totalIncome)}</p>}
          </div>
          <div className="flex-1 bg-primary-foreground/15 rounded-xl p-3">
            <p className="text-[10px] uppercase tracking-wider opacity-70">Spent</p>
            {txnLoading ? <Skeleton className="h-6 w-20 bg-primary-foreground/20 rounded mt-1" /> : <p className="text-lg font-semibold">{formatINR(totalExpense)}</p>}
          </div>
        </div>
      </motion.div>

      {/* Expense Accounts */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold" style={{ color: "#032c2c" }}>Expense Accounts</h2>
          <button onClick={() => setCreateProjectOpen(true)} className="h-8 w-8 rounded-full bg-primary flex items-center justify-center">
            <Plus className="h-4 w-4 text-primary-foreground" />
          </button>
        </div>
        <div className="flex gap-3 overflow-x-auto pb-2 -mx-4 px-4 scrollbar-hide">
          {projLoading ? (
            Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="glass-card rounded-2xl p-4 min-w-[150px] flex-shrink-0 space-y-2">
                <Skeleton className="h-8 w-8 rounded-lg" />
                <Skeleton className="h-4 w-24 rounded" />
                <Skeleton className="h-3 w-16 rounded" />
                <Skeleton className="h-5 w-20 rounded" />
              </div>
            ))
          ) : projects.length > 0 ? (
            projects.map((project, i) => (
              <motion.div
                key={project.id}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.08 }}
                onClick={() => navigate(`/transactions?project=${project.id}`)}
                className="glass-card rounded-2xl p-4 min-w-[150px] flex-shrink-0 cursor-pointer active:scale-95 transition-transform"
              >
                <span className="text-2xl">{project.emoji}</span>
                <p className="font-semibold text-sm mt-2 truncate">{project.name}</p>
                <p className="text-xs text-muted-foreground mt-0.5">{project.member_count <= 1 ? "Your account" : `${project.member_count} members`}</p>
                <p className="text-sm font-bold mt-2" style={{ color: project.color ? `hsl(${project.color})` : undefined }}>
                  {formatINR(project.total_spent || 0)}
                </p>
              </motion.div>
            ))
          ) : (
            <p className="text-sm text-muted-foreground py-4">No accounts yet. Create one to get started!</p>
          )}
        </div>
      </div>

      {/* Recent Expenses */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold" style={{ color: "#032c2c" }}>Recent Expenses</h2>
          <Link to="/transactions" className="text-sm text-primary font-medium flex items-center gap-1">
            See all <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="space-y-2">
          {txnLoading ? (
            Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="glass-card rounded-xl p-3 flex items-center gap-3">
                <Skeleton className="h-10 w-10 rounded-xl" />
                <div className="flex-1 space-y-1.5">
                  <Skeleton className="h-4 w-32 rounded" />
                  <Skeleton className="h-3 w-24 rounded" />
                </div>
                <Skeleton className="h-4 w-16 rounded" />
              </div>
            ))
          ) : expenses.length > 0 ? (
            expenses.slice(0, 4).map((txn, i) => (
              <motion.div
                key={txn.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 + i * 0.05 }}
                className="glass-card rounded-xl p-3 flex items-center gap-3"
              >
                <div className="h-10 w-10 rounded-xl bg-secondary flex items-center justify-center text-lg">
                  {categoryIcons[txn.category?.toLowerCase() || "other"] || "📋"}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm truncate capitalize">{txn.title?.toLowerCase()}</p>
                  <p className="text-xs text-muted-foreground">
                    {txn.project_name || "Personal"} · {format(new Date(txn.date), "dd-MM-yy")}
                  </p>
                </div>
                <div className="flex flex-col items-end gap-0.5">
                  <p className="font-semibold text-sm expense-amount-negative">-{formatINR(txn.amount)}</p>
                  <p className="text-[9px] text-muted-foreground">{txn.added_by || "You"}</p>
                </div>
              </motion.div>
            ))
          ) : (
            <p className="text-sm text-muted-foreground text-center py-4">No expenses this month</p>
          )}
        </div>
      </div>

      {/* Recent Income */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold" style={{ color: "#032c2c" }}>Recent Income</h2>
          <Link to="/transactions" className="text-sm text-primary font-medium flex items-center gap-1">
            See all <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="space-y-2">
          {txnLoading ? (
            Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="glass-card rounded-xl p-3 flex items-center gap-3">
                <Skeleton className="h-10 w-10 rounded-xl" />
                <div className="flex-1 space-y-1.5">
                  <Skeleton className="h-4 w-32 rounded" />
                  <Skeleton className="h-3 w-24 rounded" />
                </div>
                <Skeleton className="h-4 w-16 rounded" />
              </div>
            ))
          ) : incomes.length > 0 ? (
            incomes.slice(0, 4).map((txn, i) => (
              <motion.div
                key={txn.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 + i * 0.05 }}
                className="glass-card rounded-xl p-3 flex items-center gap-3"
              >
                <div className="h-10 w-10 rounded-xl bg-secondary flex items-center justify-center text-lg">
                  {categoryIcons[txn.category?.toLowerCase() || "other"] || "💰"}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm truncate">{txn.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {txn.project_name || "Personal"} · {format(new Date(txn.date), "dd-MM-yy")}
                  </p>
                </div>
                <div className="flex flex-col items-end gap-0.5">
                  <p className="font-semibold text-sm text-primary">+{formatINR(txn.amount)}</p>
                  <p className="text-[9px] text-muted-foreground">{txn.added_by || "You"}</p>
                </div>
              </motion.div>
            ))
          ) : (
            <p className="text-sm text-muted-foreground text-center py-4">No income this month</p>
          )}
        </div>
      </div>

      {/* Dashboard Section */}
      <div className="space-y-4">
        <h2 className="text-lg font-semibold" style={{ color: "#032c2c" }}>Dashboard</h2>

        {/* Dashboard Tab Switcher */}
        <div className="flex items-center gap-1 p-1 rounded-xl bg-secondary">
          <button
            onClick={() => setDashboardView("expense")}
            className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-semibold transition-all ${
              dashboardView === "expense" ? "shadow-sm" : "text-muted-foreground"
            }`}
            style={dashboardView === "expense" ? { backgroundColor: "#032c2c", color: "white" } : {}}
          >
            <TrendingDown className="h-4 w-4" />
            Expenses
          </button>
          <button
            onClick={() => setDashboardView("income")}
            className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-semibold transition-all ${
              dashboardView === "income" ? "shadow-sm" : "text-muted-foreground"
            }`}
            style={dashboardView === "income" ? { backgroundColor: "#032c2c", color: "white" } : {}}
          >
            <TrendingUp className="h-4 w-4" />
            Income
          </button>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-3 gap-3">
          {dashboardView === "expense" ? (
            <>
              {[
                { label: "This Month", value: formatINR(totalExpense), icon: Wallet, trend: null },
                { label: "Transactions", value: String(expenses.length), icon: TrendingDown, trend: "down" },
                { label: "Avg/Txn", value: formatINR(expenses.length > 0 ? totalExpense / expenses.length : 0), icon: TrendingUp, trend: "up" },
              ].map((stat, i) => (
                <motion.div
                  key={stat.label}
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 + i * 0.08 }}
                  className="glass-card rounded-2xl p-3 text-center"
                >
                  <stat.icon
                    className={`h-5 w-5 mx-auto mb-1.5 ${
                      stat.trend === "down" ? "expense-amount-positive" : stat.trend === "up" ? "text-accent" : "text-primary"
                    }`}
                  />
                  <p className="text-base font-bold">{stat.value}</p>
                  <p className="text-[10px] text-muted-foreground mt-0.5">{stat.label}</p>
                </motion.div>
              ))}
            </>
          ) : (
            <>
              {[
                { label: "This Month", value: formatINR(totalIncome), icon: Wallet, trend: null },
                { label: "Transactions", value: String(incomes.length), icon: TrendingUp, trend: "up" },
                { label: "Avg/Txn", value: formatINR(incomes.length > 0 ? totalIncome / incomes.length : 0), icon: TrendingUp, trend: "up" },
              ].map((stat, i) => (
                <motion.div
                  key={stat.label}
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 + i * 0.08 }}
                  className="glass-card rounded-2xl p-3 text-center"
                >
                  <stat.icon
                    className={`h-5 w-5 mx-auto mb-1.5 ${
                      stat.trend === "up" ? "text-primary" : "text-accent"
                    }`}
                  />
                  <p className="text-base font-bold">{stat.value}</p>
                  <p className="text-[10px] text-muted-foreground mt-0.5">{stat.label}</p>
                </motion.div>
              ))}
            </>
          )}
        </div>

        {/* Monthly Chart */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="glass-card rounded-2xl p-4"
        >
          <h3 className="font-semibold text-sm mb-4">
            {dashboardView === "expense" ? "Monthly Spending" : "Monthly Income"}
          </h3>
          <ResponsiveContainer width="100%" height={180}>
             <BarChart
               data={dashboardView === "expense" ? monthlyExpenseData : monthlyIncomeChartData}
               barCategoryGap="25%"
               onClick={(data) => {
                 if (data?.activeLabel) {
                   setSelectedMonth(prev => prev === data.activeLabel ? null : (data.activeLabel as string));
                 }
               }}
             >
              <XAxis
                dataKey="month"
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 11, fill: "hsl(220, 10%, 46%)" }}
              />
              <YAxis hide />
              <Bar dataKey="amount" radius={[8, 8, 0, 0]} className="cursor-pointer">
                {(dashboardView === "expense" ? monthlyExpenseData : monthlyIncomeChartData).map((entry, i, arr) => (
                  <Cell
                    key={i}
                    fill={selectedMonth === entry.month
                      ? dashboardView === "expense" ? "hsl(162, 63%, 30%)" : "hsl(38, 92%, 40%)"
                      : i === arr.length - 1
                        ? dashboardView === "expense" ? "hsl(162, 63%, 41%)" : "hsl(38, 92%, 50%)"
                        : "hsl(150, 15%, 90%)"
                    }
                    stroke={selectedMonth === entry.month ? "hsl(162, 63%, 25%)" : "none"}
                    strokeWidth={selectedMonth === entry.month ? 2 : 0}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>

          {/* Month Category Breakup */}
          <AnimatePresence>
            {selectedMonth && monthCategoryBreakdown.length > 0 && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden"
              >
                <div className="mt-4 pt-4 border-t border-border">
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="text-xs font-semibold text-muted-foreground">
                      {selectedMonth} — {dashboardView === "expense" ? "Category" : "Source"} Breakup
                    </h4>
                    <button onClick={() => setSelectedMonth(null)} className="h-5 w-5 rounded-full bg-muted flex items-center justify-center">
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                  <div className="space-y-2">
                    {monthCategoryBreakdown.map((cat) => {
                      const total = monthCategoryBreakdown.reduce((s, c) => s + c.amount, 0);
                      const pct = total > 0 ? (cat.amount / total) * 100 : 0;
                      return (
                        <div key={cat.name}>
                          <div className="flex items-center justify-between text-xs mb-1">
                            <div className="flex items-center gap-2">
                              <div className="h-2.5 w-2.5 rounded-full" style={{ background: cat.color }} />
                              <span className="capitalize">{categoryIcons[cat.name.toLowerCase()] || "📋"} {cat.name}</span>
                            </div>
                            <span className="font-semibold">{formatINR(cat.amount)}</span>
                          </div>
                          <div className="h-1.5 rounded-full bg-secondary overflow-hidden">
                            <motion.div
                              initial={{ width: 0 }}
                              animate={{ width: `${pct}%` }}
                              className="h-full rounded-full"
                              style={{ background: cat.color }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>

        {/* Category / Source Breakdown */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="glass-card rounded-2xl p-4"
        >
          <h3 className="font-semibold text-sm mb-4" style={{ color: "#032c2c" }}>
            {dashboardView === "expense" ? "By Category" : "By Source"}
          </h3>
          <div className="space-y-3">
            {(dashboardView === "expense" ? categoryData : incomeSourceData).map((cat) => (
              <div key={cat.name} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="h-2.5 w-2.5 rounded-full" style={{ background: cat.color }} />
                  <span className="text-sm font-medium">{cat.name}</span>
                </div>
                <span className="text-sm font-bold">{formatINR(cat.amount)}</span>
              </div>
            ))}
            {(dashboardView === "expense" ? categoryData : incomeSourceData).length === 0 && (
              <p className="text-sm text-muted-foreground py-2 text-center">No data available</p>
            )}
          </div>
        </motion.div>
      </div>
      <ScreenshotExpenseDialog open={screenshotOpen} onOpenChange={setScreenshotOpen} />
      <CreateProjectDialog
        open={createProjectOpen}
        onOpenChange={setCreateProjectOpen}
        onCreated={() => window.location.reload()}
      />
    </div>
  );
}
