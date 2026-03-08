import { motion } from "framer-motion";
import { monthlyData, categoryData, formatINR } from "@/lib/mock-data";
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Cell, PieChart, Pie } from "recharts";
import { TrendingDown, TrendingUp, Wallet } from "lucide-react";

export default function Dashboard() {
  return (
    <div className="px-4 pt-12 space-y-6 pb-4">
      <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>

      {/* Stats Row */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: "This Month", value: formatINR(22400), icon: Wallet, trend: null },
          { label: "vs Last Month", value: "-42%", icon: TrendingDown, trend: "down" },
          { label: "Avg/Day", value: formatINR(2800), icon: TrendingUp, trend: "up" },
        ].map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.08 }}
            className="glass-card rounded-2xl p-3 text-center"
          >
            <stat.icon
              className={`h-5 w-5 mx-auto mb-1.5 ${
                stat.trend === "down" ? "expense-amount-positive" : stat.trend === "up" ? "text-accent" : "text-primary"
              }`}
            />
            <p className="text-base font-bold">{stat.value}</p>
            <p className="text-[10px] text-muted-foreground mt-0.5">{stat.label}</p>
          </motion.div>
        ))}
      </div>

      {/* Monthly Chart */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="glass-card rounded-2xl p-4"
      >
        <h3 className="font-semibold text-sm mb-4">Monthly Spending</h3>
        <ResponsiveContainer width="100%" height={180}>
          <BarChart data={monthlyData} barCategoryGap="25%">
            <XAxis
              dataKey="month"
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 11, fill: "hsl(220, 10%, 46%)" }}
            />
            <YAxis hide />
            <Bar dataKey="amount" radius={[8, 8, 0, 0]}>
              {monthlyData.map((_, i) => (
                <Cell
                  key={i}
                  fill={i === monthlyData.length - 1 ? "hsl(162, 63%, 41%)" : "hsl(150, 15%, 90%)"}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </motion.div>

      {/* Category Breakdown */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="glass-card rounded-2xl p-4"
      >
        <h3 className="font-semibold text-sm mb-4">By Category</h3>
        <div className="flex items-center gap-4">
          <div className="w-28 h-28">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryData}
                  cx="50%"
                  cy="50%"
                  innerRadius={30}
                  outerRadius={50}
                  dataKey="value"
                  strokeWidth={2}
                  stroke="hsl(0, 0%, 100%)"
                >
                  {categoryData.map((entry, i) => (
                    <Cell key={i} fill={entry.color} />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex-1 space-y-2">
            {categoryData.map((cat) => (
              <div key={cat.name} className="flex items-center gap-2">
                <div className="h-2.5 w-2.5 rounded-full" style={{ background: cat.color }} />
                <span className="text-xs flex-1">{cat.name}</span>
                <span className="text-xs font-semibold">{cat.value}%</span>
              </div>
            ))}
          </div>
        </div>
      </motion.div>
    </div>
  );
}
