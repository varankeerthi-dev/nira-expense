import { motion } from "framer-motion";
import { Plus, Bell, ArrowRight, TrendingDown, TrendingUp, Wallet, Settings, Camera } from "lucide-react";
import { NiraLogo } from "@/components/NiraLogo";
import { projects as mockProjects, recentExpenses, recentIncomes, monthlyData, monthlyIncomeData, categoryData, incomeSourceData } from "@/lib/mock-data";
import { Link, useNavigate } from "react-router-dom";
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Cell, PieChart, Pie } from "recharts";
import { useState, useMemo } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useCurrency } from "@/contexts/CurrencyContext";
import { useRealtimeTransactions } from "@/hooks/use-realtime-transactions";
import { useRealtimeProjects } from "@/hooks/use-realtime-projects";
import { format } from "date-fns";
import { ScreenshotExpenseDialog } from "@/components/ScreenshotExpenseDialog";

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
  const navigate = useNavigate();

  const currentMonth = useMemo(() => new Date(), []);
  const { expenses: dbExpenses, incomes: dbIncomes, totalExpense: dbTotalExp, totalIncome: dbTotalInc, loading: txnLoading } = useRealtimeTransactions(currentMonth);
  const { projects: dbProjects, loading: projLoading } = useRealtimeProjects();

  // Use DB data if logged in and data exists, else mock
  const hasRealData = !isPreview && !txnLoading;
  const expenses = hasRealData && dbExpenses.length > 0 ? dbExpenses : null;
  const incomes = hasRealData && dbIncomes.length > 0 ? dbIncomes : null;
  const totalExpense = expenses ? dbTotalExp : 109400;
  const totalIncome = incomes ? dbTotalInc : 185000;
  const netBalance = totalIncome - totalExpense;

  const projects = (!isPreview && !projLoading && dbProjects.length > 0) ? dbProjects : null;

  const displayName = user?.user_metadata?.full_name || user?.user_metadata?.name || "Arjun";
  const greeting = new Date().getHours() < 12 ? "Good morning" : new Date().getHours() < 17 ? "Good afternoon" : "Good evening";

  return (
    <div className="px-4 pt-12 space-y-6 pb-24">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-muted-foreground">{greeting} 👋</p>
          <h1 className="text-2xl font-bold tracking-tight">{displayName.split(" ")[0]}</h1>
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
          <button className="h-10 w-10 rounded-full bg-card border border-border flex items-center justify-center relative">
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
        <p className="text-3xl font-bold tracking-tight">{formatINR(netBalance)}</p>
        <div className="flex gap-4 mt-4">
          <div className="flex-1 bg-primary-foreground/15 rounded-xl p-3">
            <p className="text-[10px] uppercase tracking-wider opacity-70">Income</p>
            <p className="text-lg font-semibold">{formatINR(totalIncome)}</p>
          </div>
          <div className="flex-1 bg-primary-foreground/15 rounded-xl p-3">
            <p className="text-[10px] uppercase tracking-wider opacity-70">Spent</p>
            <p className="text-lg font-semibold">{formatINR(totalExpense)}</p>
          </div>
        </div>
      </motion.div>

      {/* Projects */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold">Projects</h2>
          <button className="h-8 w-8 rounded-full bg-primary flex items-center justify-center">
            <Plus className="h-4 w-4 text-primary-foreground" />
          </button>
        </div>
        <div className="flex gap-3 overflow-x-auto pb-2 -mx-4 px-4 scrollbar-hide">
          {projects ? (
            projects.map((project, i) => (
              <motion.div
                key={project.id}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.08 }}
                onClick={() => navigate(`/project/${project.id}/members`)}
                className="glass-card rounded-2xl p-4 min-w-[150px] flex-shrink-0 cursor-pointer active:scale-95 transition-transform"
              >
                <span className="text-2xl">{project.emoji}</span>
                <p className="font-semibold text-sm mt-2 truncate">{project.name}</p>
                <p className="text-xs text-muted-foreground mt-0.5">{project.member_count} members</p>
                <p className="text-sm font-bold mt-2" style={{ color: project.color ? `hsl(${project.color})` : undefined }}>
                  {formatINR(project.total_spent || 0)}
                </p>
              </motion.div>
            ))
          ) : (
            mockProjects.map((project, i) => (
              <motion.div
                key={project.id}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.08 }}
                onClick={() => navigate(`/project/${project.id}/members`)}
                className="glass-card rounded-2xl p-4 min-w-[150px] flex-shrink-0 cursor-pointer active:scale-95 transition-transform"
              >
                <span className="text-2xl">{project.emoji}</span>
                <p className="font-semibold text-sm mt-2 truncate">{project.name}</p>
                <p className="text-xs text-muted-foreground mt-0.5">{project.members} members</p>
                <p className="text-sm font-bold mt-2" style={{ color: `hsl(${project.color})` }}>
                  {formatINR(project.totalSpent)}
                </p>
              </motion.div>
            ))
          )}
        </div>
      </div>

      {/* Recent Expenses */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold">Recent Expenses</h2>
          <Link to="/transactions" className="text-sm text-primary font-medium flex items-center gap-1">
            See all <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="space-y-2">
          {expenses ? (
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
                  <p className="font-medium text-sm truncate">{txn.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {txn.project_name || "Personal"} · {format(new Date(txn.date), "MMM d")}
                  </p>
                </div>
                <div className="flex flex-col items-end gap-0.5">
                  <p className="font-semibold text-sm expense-amount-negative">-{formatINR(txn.amount)}</p>
                  <p className="text-[9px] text-muted-foreground">{txn.added_by || "You"}</p>
                </div>
              </motion.div>
            ))
          ) : (
            recentExpenses.slice(0, 4).map((expense, i) => (
              <motion.div
                key={expense.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 + i * 0.05 }}
                className="glass-card rounded-xl p-3 flex items-center gap-3"
              >
                <div className="h-10 w-10 rounded-xl bg-secondary flex items-center justify-center text-lg">
                  {expense.icon}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm truncate">{expense.title}</p>
                  <p className="text-xs text-muted-foreground">{expense.projectName} · {expense.date}</p>
                </div>
                <div className="flex flex-col items-end gap-0.5">
                  <p className="font-semibold text-sm expense-amount-negative">-{formatINR(expense.amount)}</p>
                  <p className="text-[9px] text-muted-foreground">{expense.paidBy}</p>
                </div>
              </motion.div>
            ))
          )}
          {expenses && expenses.length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-4">No expenses this month</p>
          )}
        </div>
      </div>

      {/* Recent Income */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold">Recent Income</h2>
          <Link to="/transactions" className="text-sm text-primary font-medium flex items-center gap-1">
            See all <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="space-y-2">
          {incomes ? (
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
                    {txn.project_name || "Personal"} · {format(new Date(txn.date), "MMM d")}
                  </p>
                </div>
                <div className="flex flex-col items-end gap-0.5">
                  <p className="font-semibold text-sm text-primary">+{formatINR(txn.amount)}</p>
                  <p className="text-[9px] text-muted-foreground">{txn.added_by || "You"}</p>
                </div>
              </motion.div>
            ))
          ) : (
            recentIncomes.slice(0, 4).map((income, i) => (
              <motion.div
                key={income.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 + i * 0.05 }}
                className="glass-card rounded-xl p-3 flex items-center gap-3"
              >
                <div className="h-10 w-10 rounded-xl bg-secondary flex items-center justify-center text-lg">
                  {income.icon}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm truncate">{income.title}</p>
                  <p className="text-xs text-muted-foreground">{income.projectName} · {income.date}</p>
                </div>
                <div className="flex flex-col items-end gap-0.5">
                  <p className="font-semibold text-sm text-primary">+{formatINR(income.amount)}</p>
                  <p className="text-[9px] text-muted-foreground">You</p>
                </div>
              </motion.div>
            ))
          )}
          {incomes && incomes.length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-4">No income this month</p>
          )}
        </div>
      </div>

      {/* Dashboard Section */}
      <div className="space-y-4">
        <h2 className="text-lg font-semibold">Dashboard</h2>

        {/* Dashboard Tab Switcher */}
        <div className="flex items-center gap-1 p-1 rounded-xl bg-secondary">
          <button
            onClick={() => setDashboardView("expense")}
            className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-semibold transition-all ${
              dashboardView === "expense"
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground"
            }`}
          >
            <TrendingDown className="h-4 w-4" />
            Expenses
          </button>
          <button
            onClick={() => setDashboardView("income")}
            className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-semibold transition-all ${
              dashboardView === "income"
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground"
            }`}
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
                { label: "Transactions", value: String(expenses?.length ?? recentExpenses.length), icon: TrendingDown, trend: "down" },
                { label: "Avg/Txn", value: formatINR(expenses ? (totalExpense / (expenses.length || 1)) : 2800), icon: TrendingUp, trend: "up" },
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
                { label: "Transactions", value: String(incomes?.length ?? recentIncomes.length), icon: TrendingUp, trend: "up" },
                { label: "Avg/Txn", value: formatINR(incomes ? (totalIncome / (incomes.length || 1)) : 23125), icon: TrendingUp, trend: "up" },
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
            <BarChart data={dashboardView === "expense" ? monthlyData : monthlyIncomeData} barCategoryGap="25%">
              <XAxis
                dataKey="month"
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 11, fill: "hsl(220, 10%, 46%)" }}
              />
              <YAxis hide />
              <Bar dataKey="amount" radius={[8, 8, 0, 0]}>
                {(dashboardView === "expense" ? monthlyData : monthlyIncomeData).map((_, i, arr) => (
                  <Cell
                    key={i}
                    fill={i === arr.length - 1
                      ? dashboardView === "expense" ? "hsl(162, 63%, 41%)" : "hsl(38, 92%, 50%)"
                      : "hsl(150, 15%, 90%)"
                    }
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </motion.div>

        {/* Category / Source Breakdown */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="glass-card rounded-2xl p-4"
        >
          <h3 className="font-semibold text-sm mb-4">
            {dashboardView === "expense" ? "By Category" : "By Source"}
          </h3>
          <div className="flex items-center gap-4">
            <div className="w-28 h-28">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={dashboardView === "expense" ? categoryData : incomeSourceData}
                    cx="50%"
                    cy="50%"
                    innerRadius={30}
                    outerRadius={50}
                    dataKey="value"
                    strokeWidth={2}
                    stroke="hsl(0, 0%, 100%)"
                  >
                    {(dashboardView === "expense" ? categoryData : incomeSourceData).map((entry, i) => (
                      <Cell key={i} fill={entry.color} />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex-1 space-y-2">
              {(dashboardView === "expense" ? categoryData : incomeSourceData).map((cat) => (
                <div key={cat.name} className="flex items-center gap-2">
                  <div className="h-2.5 w-2.5 rounded-full" style={{ background: cat.color }} />
                  <span className="text-xs flex-1">{cat.name}</span>
                  <span className="text-xs font-semibold">{cat.value}%</span>
                </div>
              ))}
            </div>
          </div>
        </motion.div>
      </div>
      <ScreenshotExpenseDialog open={screenshotOpen} onOpenChange={setScreenshotOpen} />
    </div>
  );
}
