export interface Project {
  id: string;
  name: string;
  emoji: string;
  totalSpent: number;
  members: number;
  color: string;
}

export interface Expense {
  id: string;
  title: string;
  amount: number;
  category: string;
  projectId: string | null;
  projectName: string | null;
  date: string;
  paidBy: string;
  icon: string;
}

export interface Income {
  id: string;
  title: string;
  amount: number;
  source: string;
  projectId: string | null;
  projectName: string | null;
  date: string;
  icon: string;
}

export const projects: Project[] = [
  { id: "1", name: "Office Expenses", emoji: "🏢", totalSpent: 45200, members: 8, color: "162 63% 41%" },
  { id: "2", name: "Family", emoji: "👨‍👩‍👧‍👦", totalSpent: 32800, members: 4, color: "38 92% 50%" },
  { id: "3", name: "Part-time Gig", emoji: "💼", totalSpent: 12500, members: 2, color: "262 63% 55%" },
  { id: "4", name: "Personal", emoji: "🧑", totalSpent: 18900, members: 1, color: "200 63% 45%" },
];

export const recentExpenses: Expense[] = [
  { id: "1", title: "Team Lunch", amount: 2400, category: "Food", projectId: "1", projectName: "Office", date: "Today", paidBy: "You", icon: "🍽️" },
  { id: "2", title: "Electricity Bill", amount: 3200, category: "Utilities", projectId: "2", projectName: "Family", date: "Today", paidBy: "You", icon: "⚡" },
  { id: "3", title: "Uber Ride", amount: 450, category: "Transport", projectId: null, projectName: "Personal", date: "Yesterday", paidBy: "You", icon: "🚗" },
  { id: "4", title: "Office Supplies", amount: 1800, category: "Supplies", projectId: "1", projectName: "Office", date: "Yesterday", paidBy: "Rahul", icon: "📦" },
  { id: "5", title: "Groceries", amount: 2100, category: "Food", projectId: "2", projectName: "Family", date: "Mar 6", paidBy: "You", icon: "🛒" },
  { id: "6", title: "Netflix", amount: 649, category: "Entertainment", projectId: null, projectName: "Personal", date: "Mar 5", paidBy: "You", icon: "🎬" },
  { id: "7", title: "Freelance Tools", amount: 999, category: "Software", projectId: "3", projectName: "Part-time", date: "Mar 5", paidBy: "You", icon: "🛠️" },
];

export const recentIncomes: Income[] = [
  { id: "i1", title: "Monthly Salary", amount: 120000, source: "Salary", projectId: "1", projectName: "Office", date: "Mar 1", icon: "💰" },
  { id: "i2", title: "Freelance Payment", amount: 35000, source: "Freelance", projectId: "3", projectName: "Part-time", date: "Mar 3", icon: "💼" },
  { id: "i3", title: "Investment Returns", amount: 15000, source: "Investment", projectId: null, projectName: "Personal", date: "Mar 5", icon: "📈" },
  { id: "i4", title: "Side Project Revenue", amount: 8500, source: "Business", projectId: "3", projectName: "Part-time", date: "Mar 7", icon: "🚀" },
  { id: "i5", title: "Gift from Parents", amount: 6500, source: "Gift", projectId: "2", projectName: "Family", date: "Mar 4", icon: "🎁" },
];

export const monthlyData = [
  { month: "Oct", amount: 28000 },
  { month: "Nov", amount: 34000 },
  { month: "Dec", amount: 41000 },
  { month: "Jan", amount: 36000 },
  { month: "Feb", amount: 38500 },
  { month: "Mar", amount: 22400 },
];

export const monthlyIncomeData = [
  { month: "Oct", amount: 155000 },
  { month: "Nov", amount: 162000 },
  { month: "Dec", amount: 148000 },
  { month: "Jan", amount: 170000 },
  { month: "Feb", amount: 175000 },
  { month: "Mar", amount: 185000 },
];

export const incomeSourceData = [
  { name: "Salary", value: 65, color: "hsl(162, 63%, 41%)" },
  { name: "Freelance", value: 19, color: "hsl(38, 92%, 50%)" },
  { name: "Investment", value: 8, color: "hsl(200, 63%, 45%)" },
  { name: "Business", value: 5, color: "hsl(262, 63%, 55%)" },
  { name: "Other", value: 3, color: "hsl(220, 10%, 46%)" },
];

export const categoryData = [
  { name: "Food", value: 35, color: "hsl(162, 63%, 41%)" },
  { name: "Transport", value: 20, color: "hsl(38, 92%, 50%)" },
  { name: "Utilities", value: 25, color: "hsl(200, 63%, 45%)" },
  { name: "Entertainment", value: 10, color: "hsl(262, 63%, 55%)" },
  { name: "Other", value: 10, color: "hsl(220, 10%, 46%)" },
];

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}
