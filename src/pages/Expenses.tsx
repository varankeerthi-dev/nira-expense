import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Search, Filter } from "lucide-react";
import { recentExpenses, formatINR } from "@/lib/mock-data";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AddExpenseDialog } from "@/components/AddExpenseDialog";
import { Plus } from "lucide-react";

export default function Expenses() {
  const [showAdd, setShowAdd] = useState(false);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");

  const filtered = recentExpenses.filter((e) => {
    if (filter !== "all" && e.projectName?.toLowerCase() !== filter) return false;
    if (search && !e.title.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  return (
    <div className="px-4 pt-12 pb-24 space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold tracking-tight">Expenses</h1>
      </div>

      {/* Search & Filter */}
      <div className="flex gap-2">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search expenses..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 rounded-xl bg-card border-border"
          />
        </div>
        <Select value={filter} onValueChange={setFilter}>
          <SelectTrigger className="w-auto rounded-xl bg-card border-border gap-1.5">
            <Filter className="h-4 w-4" />
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All</SelectItem>
            <SelectItem value="office">Office</SelectItem>
            <SelectItem value="family">Family</SelectItem>
            <SelectItem value="personal">Personal</SelectItem>
            <SelectItem value="part-time">Part-time</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Expense List */}
      <div className="space-y-2">
        <AnimatePresence>
          {filtered.map((expense, i) => (
            <motion.div
              key={expense.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, x: -50 }}
              transition={{ delay: i * 0.03 }}
              className="glass-card rounded-xl p-3.5 flex items-center gap-3"
            >
              <div className="h-11 w-11 rounded-xl bg-secondary flex items-center justify-center text-xl">
                {expense.icon}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-sm">{expense.title}</p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {expense.category} · {expense.paidBy} · {expense.date}
                </p>
              </div>
              <div className="text-right">
                <p className="font-semibold text-sm expense-amount-negative">
                  -{formatINR(expense.amount)}
                </p>
                {expense.projectName && (
                  <span className="text-[10px] bg-secondary text-secondary-foreground px-1.5 py-0.5 rounded-full">
                    {expense.projectName}
                  </span>
                )}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
        {filtered.length === 0 && (
          <div className="text-center py-12 text-muted-foreground">
            <p className="text-sm">No expenses found</p>
          </div>
        )}
      </div>

      {/* Floating Add Button */}
      <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-40">
        <Button
          size="lg"
          className="rounded-full h-14 px-8 text-base font-bold shadow-lg shadow-primary/30 gap-2"
          onClick={() => setShowAdd(true)}
        >
          <Plus className="h-5 w-5" /> Add Expense
        </Button>
      </div>

      <AddExpenseDialog open={showAdd} onOpenChange={setShowAdd} />
    </div>
  );
}
