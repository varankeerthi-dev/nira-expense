import { useState } from "react";
import { motion } from "framer-motion";
import { HelpCircle, Search, ChevronRight } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

interface FAQItem {
  question: string;
  answer: string;
  category: "basic" | "intermediate" | "advanced";
}

const faqData: FAQItem[] = [
  // Basic Questions
  {
    category: "basic",
    question: "How do I add an expense?",
    answer: "Go to the Expenses tab, enter the title, amount, select a category and payment method (UPI/Cash/Savings), then tap 'Add Expense'. You can also add optional notes for reference."
  },
  {
    category: "basic",
    question: "How do I add income?",
    answer: "On the Expenses page, switch to 'Income' mode using the toggle at the top. Then enter your income details including title, amount, category (salary, freelance, etc.), and save."
  },
  {
    category: "basic",
    question: "What are the payment methods available?",
    answer: "You can choose from three payment methods: UPI (digital payments), Cash (physical currency), or From Savings (when using saved money). This helps you track where your money comes from."
  },
  {
    category: "basic",
    question: "How do I view my transaction history?",
    answer: "Tap on 'Transactions' in the bottom navigation or access it from the Home page by tapping 'See All' next to recent transactions. You can filter by date, type, and category."
  },
  {
    category: "basic",
    question: "How do I switch between different expense accounts?",
    answer: "On the Expenses page, tap the account dropdown at the top. You'll see your personal account and any shared accounts (projects) you're part of."
  },
  {
    category: "basic",
    question: "Can I edit or delete a transaction?",
    answer: "Yes! Go to Transaction History, find the transaction, swipe left or tap on it to see edit/delete options. Only you can edit/delete your own transactions."
  },
  {
    category: "basic",
    question: "What is the calendar view?",
    answer: "The Calendar view shows your daily expenses on a monthly calendar. Tap any date to see transactions for that day. It helps visualize spending patterns."
  },

  // Intermediate Questions
  {
    category: "intermediate",
    question: "What is the Getcha feature?",
    answer: "Getcha tracks money you've lent to others. When you add an expense with 'Lent' category, it appears in Getcha. Use the slider to mark as: Waiting (pending), Partial (got some back), Received (fully returned), Sponsored (you're covering it), or Never (won't return)."
  },
  {
    category: "intermediate",
    question: "How does partial payment work in Getcha?",
    answer: "When someone returns part of the money, slide to 'Partial'. Enter the amount received and date. The remaining balance is tracked automatically. Multiple partial payments are supported until fully paid."
  },
  {
    category: "intermediate",
    question: "What happens when I mark something as 'Will Never Return'?",
    answer: "The transaction is converted to a regular expense (category: 'other') and removed from Getcha tracking. This is useful when you've accepted the money won't come back."
  },
  {
    category: "intermediate",
    question: "What is the 'I Owe' tab?",
    answer: "I Owe tracks money YOU owe to others. Similar to Getcha but in reverse. Add expenses with 'Borrowed' categories to track debts you need to repay."
  },
  {
    category: "intermediate",
    question: "How do Savings work?",
    answer: "The Savings tab lets you track monthly savings in Cash and Bank separately. It calculates your total savings and shows month-by-month breakdown. Update savings anytime to keep track."
  },
  {
    category: "intermediate",
    question: "How do I create an Expense Account (Project)?",
    answer: "Go to Settings > Expense Accounts > Create New. Add a name, emoji, and optionally invite family members or friends by email. They can add expenses to shared accounts."
  },
  {
    category: "intermediate",
    question: "What is the relationship feature in shared accounts?",
    answer: "When creating a shared account, you can specify your relationship (Friend, Husband, Wife, etc.). This enables quick categories like 'Given to Wife' that auto-track in Getcha."
  },
  {
    category: "intermediate",
    question: "How do I export my data?",
    answer: "Go to Settings > Export Data. You can export transactions as PDF or CSV for the selected date range. Useful for record-keeping or tax purposes."
  },
  {
    category: "intermediate",
    question: "What are the expense categories?",
    answer: "Categories include: Food, Transport, Utilities, Entertainment, Supplies, Software, and Other for expenses. For income: Salary, Freelance, Investment, Business, Gift. Lent categories track loans."
  },
  {
    category: "intermediate",
    question: "How does currency work?",
    answer: "Set your preferred currency in Profile settings. All amounts will be displayed with your chosen currency symbol. Currently supports INR (₹) and USD ($)."
  },

  // Advanced Questions
  {
    category: "advanced",
    question: "How do backups work?",
    answer: "Your data is automatically synced to the cloud when logged in. You can manually trigger a backup from Settings > Backup. Backups include all transactions, savings, and account settings."
  },
  {
    category: "advanced",
    question: "Can I restore from a backup?",
    answer: "Yes, if you log in on a new device, you'll be prompted to restore existing data. This merges cloud data with any local changes, preferring the most recent version."
  },
  {
    category: "advanced",
    question: "How do shared project permissions work?",
    answer: "Project owners have full control. Admins can add/remove members and approve expenses. Members can add expenses but may need approval depending on project settings."
  },
  {
    category: "advanced",
    question: "What's the difference between 'Sponsored' and 'Never' in Getcha?",
    answer: "'Sponsored' means you willingly covered the expense as a gift/treat - it's removed from tracking with positive intent. 'Never' converts it to a regular expense - acknowledging the money is lost."
  },
  {
    category: "advanced",
    question: "How do EMI reminders work?",
    answer: "Add recurring EMIs in Settings > EMIs. Set the amount, due date, and description. You'll get reminders before due dates. Mark as settled when paid."
  },
  {
    category: "advanced",
    question: "Can multiple people add expenses to the same account?",
    answer: "Yes! In shared accounts (Projects), all members can add expenses. The 'allow_member_expenses' setting controls if members can add directly or need approval."
  },
  {
    category: "advanced",
    question: "How is the Home summary calculated?",
    answer: "The Home page shows: Total Income - Total Expenses for the current month. The progress circle shows spending as a percentage of income. Individual category breakdowns show where money goes."
  },
  {
    category: "advanced",
    question: "What data is stored locally vs cloud?",
    answer: "All data syncs to cloud when online. Local storage keeps a cache for offline access. The app works offline and syncs when connection is restored."
  },
];

const categoryLabels = {
  basic: { label: "Getting Started", emoji: "🌱", color: "text-emerald-500" },
  intermediate: { label: "Features & Tips", emoji: "⚡", color: "text-amber-500" },
  advanced: { label: "Pro Features", emoji: "🚀", color: "text-purple-500" },
};

export default function FAQPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<"all" | "basic" | "intermediate" | "advanced">("all");

  const filteredFAQ = faqData.filter((item) => {
    const matchesSearch =
      item.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.answer.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = activeCategory === "all" || item.category === activeCategory;
    return matchesSearch && matchesCategory;
  });

  const groupedFAQ = {
    basic: filteredFAQ.filter((f) => f.category === "basic"),
    intermediate: filteredFAQ.filter((f) => f.category === "intermediate"),
    advanced: filteredFAQ.filter((f) => f.category === "advanced"),
  };

  return (
    <div className="px-4 pt-12 pb-24 space-y-5">
      <div className="flex items-center gap-3">
        <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center">
          <HelpCircle className="h-5 w-5 text-primary" />
        </div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Help & FAQ</h1>
          <p className="text-xs text-muted-foreground">Find answers to common questions</p>
        </div>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search questions..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-10"
        />
      </div>

      {/* Category Filter */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {(["all", "basic", "intermediate", "advanced"] as const).map((cat) => (
          <button
            key={cat}
            onClick={() => setActiveCategory(cat)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all ${
              activeCategory === cat
                ? "bg-primary text-primary-foreground"
                : "bg-secondary text-muted-foreground"
            }`}
          >
            {cat === "all" ? "All" : `${categoryLabels[cat].emoji} ${categoryLabels[cat].label}`}
          </button>
        ))}
      </div>

      {/* FAQ Sections */}
      <div className="space-y-6">
        {(["basic", "intermediate", "advanced"] as const).map((category) => {
          const items = groupedFAQ[category];
          if (items.length === 0) return null;

          const categoryInfo = categoryLabels[category];

          return (
            <motion.div
              key={category}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-2"
            >
              <div className="flex items-center gap-2 mb-3">
                <span className="text-lg">{categoryInfo.emoji}</span>
                <h2 className={`text-sm font-semibold ${categoryInfo.color}`}>
                  {categoryInfo.label}
                </h2>
                <span className="text-[10px] text-muted-foreground bg-secondary px-2 py-0.5 rounded-full">
                  {items.length} questions
                </span>
              </div>

              <Accordion type="single" collapsible className="space-y-2">
                {items.map((item, index) => (
                  <AccordionItem
                    key={index}
                    value={`${category}-${index}`}
                    className="glass-card rounded-xl px-4 border-0"
                  >
                    <AccordionTrigger className="text-sm font-medium text-left py-3 hover:no-underline">
                      <div className="flex items-start gap-2">
                        <ChevronRight className="h-4 w-4 shrink-0 mt-0.5 text-muted-foreground" />
                        <span>{item.question}</span>
                      </div>
                    </AccordionTrigger>
                    <AccordionContent className="text-sm text-muted-foreground pl-6 pb-4">
                      {item.answer}
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </motion.div>
          );
        })}
      </div>

      {filteredFAQ.length === 0 && (
        <div className="text-center py-12 text-muted-foreground">
          <HelpCircle className="h-10 w-10 mx-auto mb-3 opacity-40" />
          <p className="text-sm">No questions found</p>
          <p className="text-xs mt-1">Try a different search term</p>
        </div>
      )}

      {/* Quick Stats */}
      <div className="glass-card rounded-xl p-4 mt-6">
        <p className="text-xs text-muted-foreground mb-2">Documentation Coverage</p>
        <div className="grid grid-cols-3 gap-3">
          <div className="text-center">
            <p className="text-lg font-bold text-emerald-500">{faqData.filter((f) => f.category === "basic").length}</p>
            <p className="text-[10px] text-muted-foreground">Basic</p>
          </div>
          <div className="text-center">
            <p className="text-lg font-bold text-amber-500">{faqData.filter((f) => f.category === "intermediate").length}</p>
            <p className="text-[10px] text-muted-foreground">Intermediate</p>
          </div>
          <div className="text-center">
            <p className="text-lg font-bold text-purple-500">{faqData.filter((f) => f.category === "advanced").length}</p>
            <p className="text-[10px] text-muted-foreground">Advanced</p>
          </div>
        </div>
      </div>
    </div>
  );
}
