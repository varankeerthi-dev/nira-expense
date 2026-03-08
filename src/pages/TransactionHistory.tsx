import { motion } from "framer-motion";
import { ArrowLeft, TrendingDown, TrendingUp } from "lucide-react";
import { recentExpenses, recentIncomes, formatINR } from "@/lib/mock-data";
import { Link } from "react-router-dom";
import { useState } from "react";

export default function TransactionHistory() {
  const [tab, setTab] = useState<"expense" | "income">("expense");
  const expenses = recentExpenses;
  const incomes = recentIncomes;

  const groupBy = <T extends { date: string }>(items: T[]) =>
    items.reduce<Record<string, T[]>>((acc, item) => {
      (acc[item.date] = acc[item.date] || []).push(item);
      return acc;
    }, {});

  const grouped = tab === "expense" ? groupBy(expenses) : groupBy(incomes);

  return (
    <div className="px-4 pt-10 pb-24 space-y-4">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Link to="/" className="h-9 w-9 rounded-full bg-card border border-border flex items-center justify-center">
          <ArrowLeft className="h-4 w-4 text-muted-foreground" />
        </Link>
        <h1 className="text-xl font-bold">Transactions</h1>
      </div>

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

      {/* Grouped Transactions */}
      {Object.entries(grouped).map(([date, txns]) => (
        <div key={date}>
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">{date}</p>
          <div className="space-y-2">
            {txns.map((item, i) => (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.03 }}
                className="glass-card rounded-xl p-3 flex items-center gap-3"
              >
                <div className="h-10 w-10 rounded-xl bg-secondary flex items-center justify-center text-lg">
                  {item.icon}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm truncate">{item.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {item.projectName} · {"category" in item ? (item as any).category : (item as any).source}
                  </p>
                </div>
                <p className={`font-semibold text-sm ${tab === "expense" ? "expense-amount-negative" : "text-primary"}`}>
                  {tab === "expense" ? "-" : "+"}{formatINR(item.amount)}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
