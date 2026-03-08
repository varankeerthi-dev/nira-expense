import { motion } from "framer-motion";
import { ArrowLeft, ChevronLeft, ChevronRight, CalendarIcon, TrendingDown, TrendingUp, X } from "lucide-react";
import { recentExpenses, recentIncomes } from "@/lib/mock-data";
import { useCurrency } from "@/contexts/CurrencyContext";
import { Link, useSearchParams } from "react-router-dom";
import { useState, useMemo } from "react";
import { format, addMonths, subMonths } from "date-fns";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";
import { useRealtimeTransactions } from "@/hooks/use-realtime-transactions";
import { useRealtimeProjects } from "@/hooks/use-realtime-projects";

const categoryIcons: Record<string, string> = {
  food: "🍽️", transport: "🚗", utilities: "⚡", entertainment: "🎬",
  supplies: "📦", software: "🛠️", other: "📋",
  salary: "💰", freelance: "💼", investment: "📈", business: "🚀", gift: "🎁", refund: "🔄",
};

export default function TransactionHistory() {
  const { user } = useAuth();
  const { formatAmount: formatINR } = useCurrency();
  const isPreview = !user;
  const [tab, setTab] = useState<"expense" | "income">("expense");
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const monthLabel = format(currentMonth, "MMMM yyyy");
  const [searchParams, setSearchParams] = useSearchParams();
  const projectFilter = searchParams.get("project");

  const { expenses: dbExpenses, incomes: dbIncomes, loading } = useRealtimeTransactions(currentMonth);
  const { projects: dbProjects } = useRealtimeProjects();

  const filteredProject = dbProjects.find((p) => p.id === projectFilter);

  // Apply project filter
  const filteredDbExpenses = useMemo(() => 
    projectFilter ? dbExpenses.filter((t) => t.project_id === projectFilter) : dbExpenses, 
    [dbExpenses, projectFilter]
  );
  const filteredDbIncomes = useMemo(() => 
    projectFilter ? dbIncomes.filter((t) => t.project_id === projectFilter) : dbIncomes, 
    [dbIncomes, projectFilter]
  );

  // Group real DB transactions by date
  const groupDbTxns = useMemo(() => {
    const items = tab === "expense" ? filteredDbExpenses : filteredDbIncomes;
    const grouped: Record<string, typeof items> = {};
    items.forEach((t) => {
      const dateKey = format(new Date(t.date), "MMM d, yyyy");
      (grouped[dateKey] = grouped[dateKey] || []).push(t);
    });
    return grouped;
  }, [filteredDbExpenses, filteredDbIncomes, tab]);

  // Mock data grouping
  const groupMock = <T extends { date: string }>(items: T[]) =>
    items.reduce<Record<string, T[]>>((acc, item) => {
      (acc[item.date] = acc[item.date] || []).push(item);
      return acc;
    }, {});

  const mockGrouped = tab === "expense" ? groupMock(recentExpenses) : groupMock(recentIncomes);

  const useReal = !isPreview && !loading;
  // Show real data view if user is logged in (even if filtered results are empty)
  const hasAnyRealData = useReal && (dbExpenses.length > 0 || dbIncomes.length > 0 || !!projectFilter);
  const grouped = hasAnyRealData ? groupDbTxns : mockGrouped;

  return (
    <div className="px-4 pt-10 pb-24 space-y-4">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Link to="/" className="h-9 w-9 rounded-full bg-card border border-border flex items-center justify-center">
          <ArrowLeft className="h-4 w-4 text-muted-foreground" />
        </Link>
        <h1 className="text-xl font-bold">Transactions</h1>
        <div className="ml-auto flex items-center gap-2">
          {loading && !isPreview && (
            <div className="h-4 w-4 rounded-full border-2 border-primary border-t-transparent animate-spin" />
          )}
          <Link to="/calendar" className="h-9 w-9 rounded-full bg-card border border-border flex items-center justify-center">
            <CalendarIcon className="h-4 w-4 text-muted-foreground" />
          </Link>
        </div>
      </div>

      {/* Project Filter Badge */}
      {filteredProject && (
        <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-primary/10 border border-primary/20">
          <span className="text-base">{filteredProject.emoji}</span>
          <span className="font-medium text-sm flex-1">{filteredProject.name}</span>
          <button
            onClick={() => setSearchParams({})}
            className="h-5 w-5 rounded-full bg-muted flex items-center justify-center"
          >
            <X className="h-3 w-3" />
          </button>
        </div>
      )}

      {/* Tab Switcher */}
      <div className="flex items-center gap-1 p-1 rounded-xl bg-secondary">
        <button
          onClick={() => setTab("expense")}
          className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-semibold transition-all ${
            tab === "expense" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground"
          }`}
        >
          <TrendingDown className="h-4 w-4" />
          Expenses
        </button>
        <button
          onClick={() => setTab("income")}
          className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-semibold transition-all ${
            tab === "income" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground"
          }`}
        >
          <TrendingUp className="h-4 w-4" />
          Income
        </button>
      </div>

      {/* Month Filter */}
      <div className="flex items-center justify-between glass-card rounded-xl px-3 py-2.5">
        <button
          onClick={() => setCurrentMonth((m) => subMonths(m, 1))}
          className="h-8 w-8 rounded-lg bg-secondary flex items-center justify-center"
        >
          <ChevronLeft className="h-4 w-4 text-muted-foreground" />
        </button>

        <Popover>
          <PopoverTrigger asChild>
            <button className="flex items-center gap-2 px-3 py-1.5 rounded-lg hover:bg-secondary transition-colors">
              <CalendarIcon className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm font-semibold">{monthLabel}</span>
            </button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="center">
            <Calendar
              mode="single"
              selected={currentMonth}
              onSelect={(date) => date && setCurrentMonth(date)}
              initialFocus
              className={cn("p-3 pointer-events-auto")}
            />
          </PopoverContent>
        </Popover>

        <button
          onClick={() => setCurrentMonth((m) => addMonths(m, 1))}
          className="h-8 w-8 rounded-lg bg-secondary flex items-center justify-center"
        >
          <ChevronRight className="h-4 w-4 text-muted-foreground" />
        </button>
      </div>

      {/* Grouped Transactions */}
      {Object.entries(grouped).map(([date, txns]) => (
        <div key={date}>
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">{date}</p>
          <div className="space-y-2">
            {txns.map((item: any, i: number) => {
              const isReal = hasAnyRealData;
              const icon = isReal
                ? (categoryIcons[item.category?.toLowerCase() || "other"] || (tab === "expense" ? "📋" : "💰"))
                : item.icon;
              const projectName = isReal ? (item.project_name || "Personal") : item.projectName;
              const subText = isReal
                ? `${projectName} · ${item.category || item.source || ""}`
                : `${projectName} · ${item.category || item.source}`;
              const addedBy = isReal ? (item.added_by || "You") : (item.paidBy || "You");

              return (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.03 }}
                  className="glass-card rounded-xl p-3 flex items-center gap-3"
                >
                  <div className="h-10 w-10 rounded-xl bg-secondary flex items-center justify-center text-lg">
                    {icon}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm truncate">{item.title}</p>
                    <p className="text-xs text-muted-foreground">{subText}</p>
                  </div>
                  <div className="flex flex-col items-end gap-0.5">
                    <p className={`font-semibold text-sm ${tab === "expense" ? "expense-amount-negative" : "text-primary"}`}>
                      {tab === "expense" ? "-" : "+"}{formatINR(item.amount)}
                    </p>
                    <p className="text-[9px] text-muted-foreground">{addedBy}</p>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      ))}

      {hasAnyRealData && Object.keys(grouped).length === 0 && (
        <div className="text-center py-12">
          <p className="text-muted-foreground text-sm">
            No {tab === "expense" ? "expenses" : "income"} for {monthLabel}
          </p>
        </div>
      )}
    </div>
  );
}
