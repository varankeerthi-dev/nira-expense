import { Home, IndianRupee, HandCoins, Plus, MessageSquare } from "lucide-react";
import { NavLink, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";

const leftNav = [
  { to: "/", icon: Home, label: "Home" },
  { to: "/notes", icon: HandCoins, label: "That money?" },
];

const rightNav = [
  { to: "/transactions", icon: IndianRupee, label: "Transactions" },
  { to: "/sms", icon: MessageSquare, label: "SMS" },
];

export function BottomNav() {
  const navigate = useNavigate();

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
              className="absolute -top-px left-2 right-2 h-0.5 rounded-full"
              style={{ backgroundColor: "#032c2c" }}
              transition={{ type: "spring", stiffness: 400, damping: 30 }}
            />
          )}
          <item.icon
            className={`h-5 w-5 transition-colors ${
              isActive ? "" : "text-muted-foreground"
            }`}
            style={isActive ? { color: "#032c2c" } : {}}
          />
          <span
            className={`text-[9px] font-medium transition-colors whitespace-nowrap ${
              isActive ? "" : "text-muted-foreground"
            }`}
            style={isActive ? { color: "#032c2c" } : {}}
          >
            {item.label}
          </span>
        </>
      )}
    </NavLink>
  );

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-card/90 backdrop-blur-xl border-t border-border safe-area-bottom">
      <div className="flex items-end justify-around h-16 max-w-lg mx-auto px-2 pb-1">
        {leftNav.map(renderItem)}
        <div className="flex flex-col items-center -mt-5">
          <button
            onClick={() => navigate("/expenses")}
            className="flex items-center justify-center h-14 w-14 rounded-full text-white shadow-lg shadow-primary/30 active:scale-95 transition-transform"
            style={{ backgroundColor: "#032c2c" }}
          >
            <Plus className="h-7 w-7" strokeWidth={2.5} />
          </button>
        </div>
        {rightNav.map(renderItem)}
      </div>
    </nav>
  );
}
