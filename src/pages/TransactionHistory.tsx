import { motion } from "framer-motion";
import { ArrowLeft, ChevronLeft, ChevronRight, CalendarIcon, TrendingDown, TrendingUp, X, PiggyBank, HandCoins, Wallet, GripVertical } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { DragDropContext, Droppable, Draggable, type DropResult } from "@hello-pangea/dnd";

import { useCurrency } from "@/contexts/CurrencyContext";
import { Link, useSearchParams } from "react-router-dom";
import { useState, useMemo, useEffect } from "react";
import { EditTransactionDialog } from "@/components/EditTransactionDialog";
import type { Transaction } from "@/hooks/use-realtime-transactions";
import { format, addMonths, subMonths } from "date-fns";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";
import { useRealtimeTransactions } from "@/hooks/use-realtime-transactions";
import { useRealtimeProjects } from "@/hooks/use-realtime-projects";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const categoryIcons: Record<string, string> = {
  food: "🍽️", transport: "🚗", utilities: "⚡", entertainment: "🎬",
  supplies: "📦", software: "🛠️", other: "📋", savings: "🐷",
  salary: "💰", freelance: "💼", investment: "📈", business: "🚀", gift: "🎁", refund: "🔄",
  "appa-pappa": "👨‍👦", "ma-amma": "👩‍👦", sister: "👧",
};

export default function TransactionHistory() {
  const { user } = useAuth();
  const { formatAmount: formatINR } = useCurrency();
  const isPreview = !user;
  const [tab, setTab] = useState<"expense" | "income">("expense");
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedAccountId, setSelectedAccountId] = useState<string | null>(null);
  const monthLabel = format(currentMonth, "MMMM yyyy");
  const [searchParams, setSearchParams] = useSearchParams();
  const projectFilter = searchParams.get("project");

  const { expenses: dbExpenses, incomes: dbIncomes, loading, refetch, moveTransactionLocally } = useRealtimeTransactions(currentMonth);
  const { projects: dbProjects } = useRealtimeProjects();
  const [editTransaction, setEditTransaction] = useState<Transaction | null>(null);

  // Summary data
  const [savingsTotal, setSavingsTotal] = useState(0);
  const [youOweTotal, setYouOweTotal] = useState(0);
  const [iOweTotal, setIOweTotal] = useState(0);

  useEffect(() => {
    if (!user) return;
    const y = currentMonth.getFullYear();
    const m = currentMonth.getMonth();
    const startDate = new Date(y, m, 1).toISOString().slice(0, 10);
    const endDate = new Date(y, m + 1, 0).toISOString().slice(0, 10);

    supabase
      .from("transactions")
      .select("amount")
      .eq("user_id", user.id)
      .eq("category", "savings")
      .gte("date", startDate)
      .lte("date", endDate)
      .then(({ data }) => {
        if (data) setSavingsTotal(data.reduce((s, r) => s + Number(r.amount), 0));
      });

    supabase
      .from("transactions")
      .select("amount, category, lent_status")
      .gte("date", startDate)
      .lte("date", endDate)
      .like("category", "lent-%")
      .eq("lent_status", "waiting")
      .then(({ data }) => {
        if (data) setYouOweTotal(data.reduce((s, r) => s + Number(r.amount), 0));
      });

    supabase
      .from("user_emis")
      .select("amount")
      .eq("is_settled", false)
      .then(({ data }) => {
        if (data) setIOweTotal(data.reduce((s, r) => s + Number(r.amount), 0));
      });
  }, [user, currentMonth]);

  const filteredProject = dbProjects.find((p) => p.id === projectFilter);

  useEffect(() => {
    if (projectFilter) setSelectedAccountId(projectFilter);
  }, [projectFilter]);

  const filteredDbExpenses = useMemo(() => 
    projectFilter ? dbExpenses.filter((t) => t.project_id === projectFilter) : dbExpenses, 
    [dbExpenses, projectFilter]
  );
  const filteredDbIncomes = useMemo(() => 
    projectFilter ? dbIncomes.filter((t) => t.project_id === projectFilter) : dbIncomes, 
    [dbIncomes, projectFilter]
  );

  const totalExpenses = useMemo(() => filteredDbExpenses.reduce((s, t) => s + t.amount, 0), [filteredDbExpenses]);
  const totalIncome = useMemo(() => filteredDbIncomes.reduce((s, t) => s + t.amount, 0), [filteredDbIncomes]);

  const groupedDates = useMemo(() => {
    const items = tab === "expense" ? filteredDbExpenses : filteredDbIncomes;
    const grouped: Record<string, typeof items> = {};
    const dateOrder: string[] = [];
    items.forEach((t) => {
      const dateKey = format(new Date(t.date), "dd-MM-yy");
      if (!grouped[dateKey]) {
        grouped[dateKey] = [];
        dateOrder.push(dateKey);
      }
      grouped[dateKey].push(t);
    });
    return { grouped, dateOrder };
  }, [filteredDbExpenses, filteredDbIncomes, tab]);

  const dateKeyToIso = (dateKey: string) => {
    const [dd, mm, yy] = dateKey.split("-");
    return `20${yy}-${mm}-${dd}`;
  };

  const getCreatedAtForDrop = (
    transactionId: string,
    sourceDateKey: string,
    destinationDateKey: string,
    destinationIndex: number
  ) => {
    const sourceItems = groupedDates.grouped[sourceDateKey] || [];
    const destinationItems = groupedDates.grouped[destinationDateKey] || [];
    const movingItem = sourceItems.find((t) => t.id === transactionId);

    if (!movingItem) return null;

    const effectiveDestinationItems =
      sourceDateKey === destinationDateKey
        ? destinationItems.filter((t) => t.id !== transactionId)
        : destinationItems;

    const prevItem = effectiveDestinationItems[destinationIndex - 1];
    const nextItem = effectiveDestinationItems[destinationIndex];

    const safeIso = (ms: number) =>
      Number.isFinite(ms) ? new Date(ms).toISOString() : new Date().toISOString();

    if (prevItem && nextItem) {
      const prevMs = new Date(prevItem.created_at).getTime();
      const nextMs = new Date(nextItem.created_at).getTime();

      if (Number.isFinite(prevMs) && Number.isFinite(nextMs) && prevMs > nextMs) {
        const middle = Math.floor((prevMs + nextMs) / 2);
        if (middle > nextMs && middle < prevMs) return new Date(middle).toISOString();
      }

      return safeIso(new Date(prevItem.created_at).getTime() - 1000);
    }

    if (!prevItem && nextItem) {
      return safeIso(new Date(nextItem.created_at).getTime() + 1000);
    }

    if (prevItem && !nextItem) {
      return safeIso(new Date(prevItem.created_at).getTime() - 1000);
    }

    return new Date().toISOString();
  };

  // Handle drag end — move transaction to new position/date and persist
  const handleDragEnd = async (result: DropResult) => {
    const { draggableId, source, destination } = result;
    if (!destination || !user) return;

    const sourceDate = source.droppableId;
    const destDate = destination.droppableId;

    if (sourceDate === destDate && source.index === destination.index) return;

    const newDate = dateKeyToIso(destDate);
    const createdAtForPosition = getCreatedAtForDrop(
      draggableId,
      sourceDate,
      destDate,
      destination.index
    );

    moveTransactionLocally({
      transactionId: draggableId,
      sourceDateKey: sourceDate,
      destinationDateKey: destDate,
      sourceIndex: source.index,
      destinationIndex: destination.index,
      type: tab,
    });

    try {
      const payload: { date?: string; created_at?: string } = {
        date: newDate,
      };

      if (createdAtForPosition) {
        payload.created_at = createdAtForPosition;
      }

      const { error } = await supabase
        .from("transactions")
        .update(payload)
        .eq("id", draggableId)
        .select("id")
        .single();

      if (error) throw error;

      toast.success(`Moved to ${destDate}`);
      refetch();
    } catch (err: any) {
      moveTransactionLocally({
        transactionId: draggableId,
        sourceDateKey: destDate,
        destinationDateKey: sourceDate,
        sourceIndex: destination.index,
        destinationIndex: source.index,
        type: tab,
      });
      toast.error(err.message || "Failed to move transaction");
    }
  };

  const summaryCards = [
    { label: "Expense", value: totalExpenses, color: "text-red-500", bg: "bg-red-500/10", icon: TrendingDown },
    { label: "Income", value: totalIncome, color: "text-green-600", bg: "bg-green-500/10", icon: TrendingUp },
    { label: "Savings", value: savingsTotal, color: "text-primary", bg: "bg-primary/10", icon: PiggyBank },
    { label: "You Owe", value: youOweTotal, color: "text-amber-600", bg: "bg-amber-500/10", icon: HandCoins },
    { label: "I Owe", value: iOweTotal, color: "text-orange-600", bg: "bg-orange-500/10", icon: Wallet },
  ];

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

      {/* Expense Account Filter */}
      <div className="flex gap-1.5 overflow-x-auto pb-1 -mx-1 px-1 no-scrollbar">
        <button
          onClick={() => { setSelectedAccountId(null); setSearchParams({}); }}
          className={`flex-shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold border transition-all ${
            !selectedAccountId && !projectFilter
              ? "bg-primary text-primary-foreground border-primary"
              : "bg-card border-border text-muted-foreground hover:border-primary/40"
          }`}
        >
          All
        </button>
        {dbProjects.map((p) => (
          <button
            key={p.id}
            onClick={() => {
              const newId = (selectedAccountId === p.id && !projectFilter) ? null : p.id;
              setSelectedAccountId(newId);
              if (newId) {
                setSearchParams({ project: newId });
              } else {
                setSearchParams({});
              }
            }}
            className={`flex-shrink-0 flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold border transition-all ${
              (selectedAccountId === p.id || projectFilter === p.id)
                ? "bg-primary text-primary-foreground border-primary"
                : "bg-card border-border text-muted-foreground hover:border-primary/40"
            }`}
          >
            <span>{p.emoji}</span>
            <span className="truncate max-w-[80px]">{p.name}</span>
          </button>
        ))}
      </div>

      {/* 5 Summary Cards */}
      <div className="flex gap-1.5 overflow-x-auto pb-1 -mx-1 px-1 no-scrollbar">
        {summaryCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className={`flex-shrink-0 flex flex-col items-center gap-1 px-2.5 py-2 rounded-xl border border-border ${card.bg} min-w-[72px]`}
            >
              <Icon className={`h-3.5 w-3.5 ${card.color}`} />
              <span className="text-[9px] font-semibold text-muted-foreground leading-none">{card.label}</span>
              <span className={`text-[11px] font-bold leading-none ${card.color} tabular-nums tracking-normal`}>
                {formatINR(card.value)}
              </span>
            </div>
          );
        })}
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

      {/* Grouped Transactions with Drag & Drop */}
      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, gi) => (
            <div key={gi}>
              <Skeleton className="h-3 w-20 rounded mb-2" />
              <div className="space-y-2">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="glass-card rounded-xl p-3 flex items-center gap-3">
                    <Skeleton className="h-10 w-10 rounded-xl" />
                    <div className="flex-1 space-y-1.5">
                      <Skeleton className="h-4 w-32 rounded" />
                      <Skeleton className="h-3 w-24 rounded" />
                    </div>
                    <Skeleton className="h-4 w-16 rounded" />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <DragDropContext onDragEnd={handleDragEnd}>
          {groupedDates.dateOrder.map((date) => {
            const txns = groupedDates.grouped[date];
            const groupTotal = txns.reduce((s, t) => s + t.amount, 0);

            return (
              <Droppable droppableId={date} key={date}>
                {(provided, snapshot) => (
                  <div
                    ref={provided.innerRef}
                    {...provided.droppableProps}
                    className={`mb-4 rounded-xl transition-colors ${snapshot.isDraggingOver ? "bg-primary/5 ring-1 ring-primary/20" : ""}`}
                  >
                    <div className="flex items-center justify-between mb-2 px-1">
                      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">{date}</p>
                      <p className={`text-xs font-bold ${tab === "expense" ? "text-red-500" : "text-primary"}`}>
                        {tab === "expense" ? "-" : "+"}{formatINR(groupTotal)}
                      </p>
                    </div>
                    <div className="space-y-2">
                      {txns.map((item: any, i: number) => {
                        const icon = categoryIcons[item.category?.toLowerCase() || "other"] || (tab === "expense" ? "📋" : "💰");
                        const projectName = item.project_name || "Personal";
                        const subText = `${projectName} · ${item.category || item.source || ""}`;
                        const addedBy = item.added_by || "You";

                        return (
                          <Draggable key={item.id} draggableId={item.id} index={i}>
                            {(provided, snapshot) => (
                              <div
                                ref={provided.innerRef}
                                {...provided.draggableProps}
                                className={`glass-card rounded-xl p-3 flex items-center gap-2 cursor-pointer active:scale-[0.98] transition-all ${
                                  snapshot.isDragging ? "shadow-lg ring-2 ring-primary/30 scale-[1.02]" : ""
                                }`}
                                onClick={() => setEditTransaction(item)}
                              >
                                <div
                                  {...provided.dragHandleProps}
                                  className="flex items-center justify-center w-5 h-10 text-muted-foreground/40 hover:text-muted-foreground touch-none"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <GripVertical className="h-4 w-4" />
                                </div>
                                <div className="h-10 w-10 rounded-xl bg-secondary flex items-center justify-center text-lg flex-shrink-0">
                                  {icon}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <p className="font-medium text-sm truncate capitalize">{item.title?.toLowerCase()}</p>
                                  <p className="text-xs text-muted-foreground">{subText}</p>
                                </div>
                                <div className="flex flex-col items-end gap-0.5">
                                  <p className={`font-semibold text-sm ${tab === "expense" ? "expense-amount-negative" : "text-primary"}`}>
                                    {tab === "expense" ? "-" : "+"}{formatINR(item.amount)}
                                  </p>
                                  <p className="text-[9px] text-muted-foreground">{addedBy}</p>
                                </div>
                              </div>
                            )}
                          </Draggable>
                        );
                      })}
                    </div>
                    {provided.placeholder}
                  </div>
                )}
              </Droppable>
            );
          })}

          {groupedDates.dateOrder.length === 0 && (
            <div className="text-center py-12">
              <p className="text-muted-foreground text-sm">
                No {tab === "expense" ? "expenses" : "income"} for {monthLabel}
              </p>
            </div>
          )}
        </DragDropContext>
      )}
      <EditTransactionDialog
        transaction={editTransaction}
        open={!!editTransaction}
        onOpenChange={(open) => { if (!open) setEditTransaction(null); }}
        onUpdated={refetch}
      />
    </div>
  );
}
