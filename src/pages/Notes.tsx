import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { StickyNote, HandCoins, Wallet, PiggyBank } from "lucide-react";
import { GetchaTab } from "@/components/GetchaTab";
import { IOweTab } from "@/components/IOweTab";
import { SavingsTab } from "@/components/SavingsTab";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { format } from "date-fns";

const categoryIcons: Record<string, string> = {
  food: "🍽️", transport: "🚗", utilities: "⚡", entertainment: "🎬",
  supplies: "📦", software: "🛠️", other: "📋",
  salary: "💰", freelance: "💼", investment: "📈", business: "🚀", gift: "🎁",
};

const tabs = [
  { key: "getcha" as const, label: "Getcha", icon: HandCoins },
  { key: "iowe" as const, label: "I Owe", icon: Wallet },
  { key: "savings" as const, label: "Savings", icon: PiggyBank },
  { key: "notes" as const, label: "Notes", icon: StickyNote },
];

export default function Notes() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<"notes" | "getcha" | "iowe" | "savings">("getcha");
  const [expenseNotes, setExpenseNotes] = useState<any[]>([]);

  useEffect(() => {
    if (!user) return;
    supabase
      .from("transactions")
      .select("id, title, category, notes, date")
      .not("notes", "is", null)
      .neq("notes", "")
      .order("date", { ascending: false })
      .limit(50)
      .then(({ data }) => {
        if (data) setExpenseNotes(data.map((t) => ({
          id: t.id,
          expenseTitle: t.title,
          category: t.category || "Other",
          note: t.notes,
          date: format(new Date(t.date), "dd-MM-yy"),
          icon: categoryIcons[(t.category || "other").toLowerCase()] || "📋",
        })));
      });
  }, [user]);

  const titleMap = {
    getcha: "Getcha 💸",
    iowe: "I Owe Them 🤝",
    savings: "Savings 💰",
    notes: "Notes 📝",
  };

  return (
    <div className="px-4 pt-12 space-y-5 pb-24">
      <h1 className="text-2xl font-bold tracking-tight">{titleMap[activeTab]}</h1>

      {/* Tab Switcher */}
      <div className="flex items-center gap-1 p-1 rounded-xl bg-secondary">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold transition-all ${
                activeTab === tab.key
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {activeTab === "notes" && (
        <>
          <p className="text-sm text-muted-foreground">Notes from your expense entries</p>
          <div className="space-y-2.5">
            {expenseNotes.map((note, i) => (
              <motion.div
                key={note.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                className="glass-card rounded-xl p-4 space-y-2"
              >
                <div className="flex items-center gap-2.5">
                  <div className="h-9 w-9 rounded-lg bg-secondary flex items-center justify-center text-lg">
                    {note.icon}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm">{note.expenseTitle}</p>
                    <p className="text-[10px] text-muted-foreground">{note.category} · {note.date}</p>
                  </div>
                  <StickyNote className="h-4 w-4 text-muted-foreground" />
                </div>
                <p className="text-sm text-foreground/80 pl-[46px]">{note.note}</p>
              </motion.div>
            ))}
          </div>

          {expenseNotes.length === 0 && (
            <div className="text-center py-16 text-muted-foreground">
              <StickyNote className="h-10 w-10 mx-auto mb-3 opacity-40" />
              <p className="text-sm">No notes yet</p>
              <p className="text-xs mt-1">Add notes when creating expenses</p>
            </div>
          )}
        </>
      )}

      {activeTab === "getcha" && (
        <>
          <GetchaTab />
          <p className="text-center text-[10px] text-muted-foreground pt-2 pb-1">Get that money you are owed 💪</p>
        </>
      )}
      {activeTab === "iowe" && <IOweTab />}
      {activeTab === "savings" && <SavingsTab />}
    </div>
  );
}
