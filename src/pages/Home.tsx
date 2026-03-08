import { motion } from "framer-motion";
import { Plus, Bell, ArrowRight } from "lucide-react";
import { projects, recentExpenses, formatINR } from "@/lib/mock-data";
import { Link } from "react-router-dom";

export default function Home() {
  const totalBalance = 109400;

  return (
    <div className="px-4 pt-12 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-muted-foreground">Good morning 👋</p>
          <h1 className="text-2xl font-bold tracking-tight">Arjun</h1>
        </div>
        <button className="h-10 w-10 rounded-full bg-card border border-border flex items-center justify-center relative">
          <Bell className="h-5 w-5 text-muted-foreground" />
          <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-primary" />
        </button>
      </div>

      {/* Balance Card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-2xl bg-primary p-5 text-primary-foreground relative overflow-hidden"
      >
        <div className="absolute top-0 right-0 w-32 h-32 rounded-full bg-primary-foreground/10 -translate-y-8 translate-x-8" />
        <div className="absolute bottom-0 left-0 w-24 h-24 rounded-full bg-primary-foreground/5 translate-y-6 -translate-x-6" />
        <p className="text-sm opacity-80 mb-1">Total This Month</p>
        <p className="text-3xl font-bold tracking-tight">{formatINR(totalBalance)}</p>
        <div className="flex gap-4 mt-4">
          <div className="flex-1 bg-primary-foreground/15 rounded-xl p-3">
            <p className="text-[10px] uppercase tracking-wider opacity-70">Income</p>
            <p className="text-lg font-semibold">{formatINR(185000)}</p>
          </div>
          <div className="flex-1 bg-primary-foreground/15 rounded-xl p-3">
            <p className="text-[10px] uppercase tracking-wider opacity-70">Spent</p>
            <p className="text-lg font-semibold">{formatINR(totalBalance)}</p>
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
          {projects.map((project, i) => (
            <motion.div
              key={project.id}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.08 }}
              className="glass-card rounded-2xl p-4 min-w-[150px] flex-shrink-0"
            >
              <span className="text-2xl">{project.emoji}</span>
              <p className="font-semibold text-sm mt-2 truncate">{project.name}</p>
              <p className="text-xs text-muted-foreground mt-0.5">{project.members} members</p>
              <p className="text-sm font-bold mt-2" style={{ color: `hsl(${project.color})` }}>
                {formatINR(project.totalSpent)}
              </p>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Recent Expenses */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold">Recent Expenses</h2>
          <Link to="/expenses" className="text-sm text-primary font-medium flex items-center gap-1">
            See all <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="space-y-2">
          {recentExpenses.slice(0, 5).map((expense, i) => (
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
                <p className="text-xs text-muted-foreground">
                  {expense.projectName} · {expense.date}
                </p>
              </div>
              <p className="font-semibold text-sm expense-amount-negative">
                -{formatINR(expense.amount)}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}
