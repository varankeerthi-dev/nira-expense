import { useState } from "react";
import { motion } from "framer-motion";
import { StickyNote, HandCoins, Wallet } from "lucide-react";
import { GetchaTab } from "@/components/GetchaTab";
import { IOweTab } from "@/components/IOweTab";

// Notes entered in expense entries show up here
const expenseNotes = [
  { id: "1", expenseTitle: "Team Lunch", category: "Food", note: "Client meeting lunch at Taj", date: "Today", icon: "🍽️" },
  { id: "2", expenseTitle: "Electricity Bill", category: "Utilities", note: "March billing cycle, paid via BBPS", date: "Today", icon: "⚡" },
  { id: "3", expenseTitle: "Uber Ride", category: "Transport", note: "Airport pickup for Rahul", date: "Yesterday", icon: "🚗" },
  { id: "5", expenseTitle: "Groceries", category: "Food", note: "Weekly groceries from BigBasket", date: "Mar 6", icon: "🛒" },
  { id: "7", expenseTitle: "Freelance Tools", category: "Software", note: "Annual Figma subscription renewal", date: "Mar 5", icon: "🛠️" },
];

const tabs = [
  { key: "notes" as const, label: "Notes", icon: StickyNote },
  { key: "getcha" as const, label: "Getcha", icon: HandCoins },
  { key: "iowe" as const, label: "I Owe", icon: Wallet },
];

export default function Notes() {
  const [activeTab, setActiveTab] = useState<"notes" | "getcha" | "iowe">("notes");

  const titleMap = {
    notes: "Notes",
    getcha: "Getcha 💸",
    iowe: "I Owe Them 🤝",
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

      {activeTab === "getcha" && <GetchaTab />}
      {activeTab === "iowe" && <IOweTab />}
    </div>
  );
}
