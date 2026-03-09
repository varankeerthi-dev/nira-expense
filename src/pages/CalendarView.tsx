import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, ChevronLeft, ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";
import {
  format,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  addDays,
  addMonths,
  subMonths,
  isSameMonth,
  isSameDay,
  isToday,
} from "date-fns";
import { useCurrency } from "@/contexts/CurrencyContext";
import { useAuth } from "@/contexts/AuthContext";
import { useRealtimeTransactions } from "@/hooks/use-realtime-transactions";

const categoryIcons: Record<string, string> = {
  food: "🍽️", transport: "🚗", utilities: "⚡", entertainment: "🎬",
  supplies: "📦", software: "🛠️", other: "📋",
  salary: "💰", freelance: "💼", investment: "📈", business: "🚀", gift: "🎁", refund: "🔄",
  "i-owe": "🤝", repayment: "💸",
};

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default function CalendarView() {
  const { user } = useAuth();
  const { formatAmount } = useCurrency();
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());

  const { expenses, incomes, loading } = useRealtimeTransactions(currentMonth);

  // Build per-day totals map
  const dayTotals = useMemo(() => {
    const map: Record<string, { expense: number; income: number }> = {};
    expenses.forEach((t) => {
      const key = t.date; // "YYYY-MM-DD"
      if (!map[key]) map[key] = { expense: 0, income: 0 };
      map[key].expense += t.amount;
    });
    incomes.forEach((t) => {
      const key = t.date;
      if (!map[key]) map[key] = { expense: 0, income: 0 };
      map[key].income += t.amount;
    });
    return map;
  }, [expenses, incomes]);

  // Transactions for selected date
  const selectedDateKey = format(selectedDate, "yyyy-MM-dd");
  const selectedTxns = useMemo(() => {
    return [...expenses, ...incomes]
      .filter((t) => t.date === selectedDateKey)
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }, [expenses, incomes, selectedDateKey]);

  // Build calendar grid
  const calendarDays = useMemo(() => {
    const monthStart = startOfMonth(currentMonth);
    const monthEnd = endOfMonth(monthStart);
    const calStart = startOfWeek(monthStart);
    const calEnd = endOfWeek(monthEnd);
    const days: Date[] = [];
    let day = calStart;
    while (day <= calEnd) {
      days.push(day);
      day = addDays(day, 1);
    }
    return days;
  }, [currentMonth]);

  const compactAmount = (n: number) => {
    if (n >= 100000) return `${(n / 100000).toFixed(0)}L`;
    if (n >= 1000) return `${(n / 1000).toFixed(0)}k`;
    if (n >= 100) return `${Math.round(n)}`;
    return `${n}`;
  };

  return (
    <div className="px-4 pt-10 pb-24 flex flex-col h-[100dvh]">
      {/* Header */}
      <div className="flex items-center gap-3 mb-3 shrink-0">
        <Link to="/transactions" className="h-9 w-9 rounded-full bg-card border border-border flex items-center justify-center">
          <ArrowLeft className="h-4 w-4 text-muted-foreground" />
        </Link>
        <h1 className="text-xl font-bold">Calendar</h1>
        {loading && (
          <div className="h-4 w-4 rounded-full border-2 border-primary border-t-transparent animate-spin ml-auto" />
        )}
      </div>

      {/* Month Navigation */}
      <div className="flex items-center justify-between mb-3 shrink-0">
        <button
          onClick={() => setCurrentMonth((m) => subMonths(m, 1))}
          className="h-8 w-8 rounded-lg bg-secondary flex items-center justify-center"
        >
          <ChevronLeft className="h-4 w-4 text-muted-foreground" />
        </button>
        <span className="text-sm font-bold">{format(currentMonth, "MMMM yyyy")}</span>
        <button
          onClick={() => setCurrentMonth((m) => addMonths(m, 1))}
          className="h-8 w-8 rounded-lg bg-secondary flex items-center justify-center"
        >
          <ChevronRight className="h-4 w-4 text-muted-foreground" />
        </button>
      </div>

      {/* Calendar Grid — Top Half */}
      <div className="shrink-0">
        {/* Weekday headers */}
        <div className="grid grid-cols-7 gap-px mb-1">
          {WEEKDAYS.map((d) => (
            <div key={d} className="text-center text-[10px] font-semibold text-muted-foreground py-0.5">
              {d}
            </div>
          ))}
        </div>

        {/* Date cells */}
        <div className="grid grid-cols-7 gap-px">
          {calendarDays.map((day) => {
            const key = format(day, "yyyy-MM-dd");
            const totals = dayTotals[key];
            const inMonth = isSameMonth(day, currentMonth);
            const selected = isSameDay(day, selectedDate);
            const today = isToday(day);

            return (
              <button
                key={key}
                onClick={() => setSelectedDate(day)}
                className={`flex flex-col items-center justify-start rounded-lg py-1 px-0.5 min-h-[52px] transition-all ${
                  !inMonth ? "opacity-30" : ""
                } ${selected ? "bg-primary/15 ring-1 ring-primary" : "hover:bg-secondary"}`}
              >
                <span
                  className={`text-[11px] font-semibold leading-none ${
                    today ? "bg-primary text-primary-foreground rounded-full w-5 h-5 flex items-center justify-center" : ""
                  } ${selected && !today ? "text-primary" : ""}`}
                >
                  {format(day, "d")}
                </span>
                {totals && inMonth && (
                  <div className="flex flex-col items-center mt-0.5 gap-0">
                    {totals.expense > 0 && (
                      <span className="text-[8px] font-bold leading-tight" style={{ color: "hsl(var(--destructive))" }}>
                        -{compactAmount(totals.expense)}
                      </span>
                    )}
                    {totals.income > 0 && (
                      <span className="text-[8px] font-bold leading-tight" style={{ color: "hsl(var(--success))" }}>
                        +{compactAmount(totals.income)}
                      </span>
                    )}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Divider */}
      <div className="my-2 shrink-0">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-muted-foreground">
            {format(selectedDate, "EEEE, dd-MM-yy")}
          </span>
          <span className="text-xs text-muted-foreground">
            {selectedTxns.length} transaction{selectedTxns.length !== 1 ? "s" : ""}
          </span>
        </div>
        <div className="h-px bg-border mt-1.5" />
      </div>

      {/* Bottom Half — Scrollable transaction list */}
      <div className="flex-1 overflow-y-auto min-h-0 space-y-2 pb-4">
        <AnimatePresence mode="wait">
          {selectedTxns.length === 0 ? (
            <motion.div
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center justify-center py-8"
            >
              <p className="text-muted-foreground text-sm">No transactions on this day</p>
            </motion.div>
          ) : (
            <motion.div
              key={selectedDateKey}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="space-y-2"
            >
              {selectedTxns.map((item, i) => {
                const isExpense = item.type === "expense";
                const icon = categoryIcons[item.category?.toLowerCase() || "other"] || (isExpense ? "📋" : "💰");
                const subText = `${item.project_name || "Personal"} · ${item.category || ""}`;

                return (
                  <motion.div
                    key={item.id}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.04 }}
                    className="glass-card rounded-xl p-3 flex items-center gap-3"
                  >
                    <div className="h-10 w-10 rounded-xl bg-secondary flex items-center justify-center text-lg shrink-0">
                      {icon}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm truncate">{item.title}</p>
                      <p className="text-xs text-muted-foreground truncate">{subText}</p>
                    </div>
                    <div className="flex flex-col items-end gap-0.5 shrink-0">
                      <p
                        className="font-semibold text-sm"
                        style={{
                          color: isExpense ? "hsl(var(--destructive))" : "hsl(var(--success))",
                        }}
                      >
                        {isExpense ? "-" : "+"}{formatAmount(item.amount)}
                      </p>
                      <p className="text-[9px] text-muted-foreground">{item.added_by || "You"}</p>
                    </div>
                  </motion.div>
                );
              })}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
