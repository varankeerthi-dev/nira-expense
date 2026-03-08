import { Home, Receipt, StickyNote, Settings, Plus } from "lucide-react";
import { NavLink } from "react-router-dom";
import { motion } from "framer-motion";
import { useState } from "react";
import { AddExpenseDialog } from "./AddExpenseDialog";

const leftNav = [
  { to: "/", icon: Home, label: "Home" },
  { to: "/expenses", icon: Receipt, label: "Expenses" },
];

const rightNav = [
  { to: "/notes", icon: StickyNote, label: "Notes" },
  { to: "/settings", icon: Settings, label: "Settings" },
];

export function BottomNav() {
  const [showAdd, setShowAdd] = useState(false);

  const renderItem = (item: { to: string; icon: React.ElementType; label: string }) => (
    <NavLink
      key={item.to}
      to={item.to}
      end={item.to === "/"}
      className="relative flex flex-col items-center gap-0.5 py-1 px-3"
    >
      {({ isActive }) => (
        <>
          {isActive && (
            <motion.div
              layoutId="nav-indicator"
              className="absolute -top-px left-2 right-2 h-0.5 rounded-full bg-primary"
              transition={{ type: "spring", stiffness: 400, damping: 30 }}
            />
          )}
          <item.icon
            className={`h-5 w-5 transition-colors ${
              isActive ? "text-primary" : "text-muted-foreground"
            }`}
          />
          <span
            className={`text-[10px] font-medium transition-colors ${
              isActive ? "text-primary" : "text-muted-foreground"
            }`}
          >
            {item.label}
          </span>
        </>
      )}
    </NavLink>
  );

  return (
    <>
      <nav className="fixed bottom-0 left-0 right-0 z-50 bg-card/90 backdrop-blur-xl border-t border-border safe-area-bottom">
        <div className="flex items-end justify-around h-16 max-w-lg mx-auto px-2 pb-1">
          {leftNav.map(renderItem)}
          <div className="flex flex-col items-center -mt-5">
            <button
              onClick={() => setShowAdd(true)}
              className="flex items-center justify-center h-14 w-14 rounded-full bg-primary text-primary-foreground shadow-lg shadow-primary/30 active:scale-95 transition-transform"
            >
              <Plus className="h-7 w-7" strokeWidth={2.5} />
            </button>
          </div>
          {rightNav.map(renderItem)}
        </div>
      </nav>
      <AddExpenseDialog open={showAdd} onOpenChange={setShowAdd} />
    </>
  );
}
