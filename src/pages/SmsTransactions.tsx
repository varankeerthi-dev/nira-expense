import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  MessageSquare,
  ClipboardPaste,
  Smartphone,
  AlertCircle,
  Plus,
  X,
  ArrowDownCircle,
  ArrowUpCircle,
} from "lucide-react";
import { parseSMS, parseMultipleSMS, type ParsedTransaction } from "@/lib/sms-parser";
import { isNativeAndroid } from "@/lib/capacitor-sms";
import { useCurrency } from "@/contexts/CurrencyContext";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";

export default function SmsTransactions() {
  const { formatAmount: formatINR } = useCurrency();
  const [smsText, setSmsText] = useState("");
  const [parsedTransactions, setParsedTransactions] = useState<ParsedTransaction[]>([]);
  const isAndroid = isNativeAndroid();
  const navigate = useNavigate();

  const handleParse = () => {
    if (!smsText.trim()) {
      toast.error("Please paste SMS messages first");
      return;
    }
    const results = parseMultipleSMS(smsText);
    if (results.length === 0) {
      const single = parseSMS(smsText);
      if (single) {
        setParsedTransactions([single]);
      } else {
        toast.error("Could not detect any transactions. Try pasting a bank SMS.");
      }
    } else {
      setParsedTransactions(results);
      toast.success(`Found ${results.length} transaction(s)`);
    }
  };

  const handleReadSMS = async () => {
    try {
      const { readSMSMessages } = await import("@/lib/capacitor-sms");
      const messages = await readSMSMessages();
      const results = messages.map(parseSMS).filter(Boolean) as ParsedTransaction[];
      setParsedTransactions(results);
      toast.success(`Found ${results.length} transaction(s) from SMS`);
    } catch {
      toast.error("Could not read SMS. Please paste messages manually.");
    }
  };

  const handleAdd = (index: number, tx: ParsedTransaction) => {
    // Navigate to expenses page with pre-filled data
    navigate("/expenses", {
      state: {
        prefill: {
          tab: tx.type === "expense" ? "expense" : "income",
          amount: tx.amount,
          date: tx.date,
          title: tx.merchant !== "Unknown" ? tx.merchant : "",
        },
      },
    });
    // Remove from list
    setParsedTransactions((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSkip = (index: number) => {
    setParsedTransactions((prev) => prev.filter((_, i) => i !== index));
  };

  return (
    <div className="px-4 pt-12 space-y-5 pb-24">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">SMS Transactions</h1>
        <p className="text-sm text-muted-foreground mt-1">
          {isAndroid
            ? "Read bank SMS or paste them to extract transactions"
            : "Paste your bank SMS to extract transactions"}
        </p>
      </div>

      {/* Android: Auto-read button */}
      {isAndroid && (
        <motion.button
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          onClick={handleReadSMS}
          className="w-full flex items-center gap-3 p-4 rounded-2xl bg-primary text-primary-foreground"
        >
          <Smartphone className="h-6 w-6" />
          <div className="text-left">
            <p className="font-semibold">Read SMS Automatically</p>
            <p className="text-xs opacity-80">Scan bank messages from your inbox</p>
          </div>
        </motion.button>
      )}

      {/* Paste area */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="glass-card rounded-2xl p-4 space-y-3"
      >
        <div className="flex items-center gap-2">
          <ClipboardPaste className="h-4 w-4 text-muted-foreground" />
          <span className="text-sm font-semibold">Paste SMS Messages</span>
        </div>
        <textarea
          value={smsText}
          onChange={(e) => setSmsText(e.target.value)}
          placeholder={`Paste your bank SMS here...\n\nExample:\nYour a/c XX1234 is debited by Rs.2,500.00 on 08-Mar-26 at Amazon. Avl bal Rs.45,000.00`}
          className="w-full h-28 rounded-xl bg-secondary/50 border border-border p-3 text-sm resize-none placeholder:text-muted-foreground/60 focus:outline-none focus:ring-2 focus:ring-primary/30"
        />
        <button
          onClick={handleParse}
          className="w-full py-2.5 rounded-xl bg-primary text-primary-foreground font-semibold text-sm active:scale-[0.98] transition-transform"
        >
          <MessageSquare className="h-4 w-4 inline mr-2" />
          Parse Transactions
        </button>
      </motion.div>

      {/* Parsed transactions - compact list */}
      {parsedTransactions.length > 0 && (
        <div className="space-y-2">
          <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
            {parsedTransactions.length} Transaction{parsedTransactions.length > 1 ? "s" : ""} Found
          </h2>
          <AnimatePresence mode="popLayout">
            {parsedTransactions.map((tx, i) => (
              <motion.div
                key={`${i}-${tx.amount}-${tx.merchant}`}
                layout
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, x: -200, transition: { duration: 0.2 } }}
                transition={{ delay: i * 0.03 }}
                className="glass-card rounded-xl p-3"
              >
                <div className="flex items-center gap-3">
                  {/* Type icon */}
                  <div
                    className={`h-8 w-8 rounded-lg flex items-center justify-center shrink-0 ${
                      tx.type === "expense" ? "bg-destructive/10" : "bg-primary/10"
                    }`}
                  >
                    {tx.type === "expense" ? (
                      <ArrowDownCircle className="h-4 w-4 text-destructive" />
                    ) : (
                      <ArrowUpCircle className="h-4 w-4 text-primary" />
                    )}
                  </div>

                  {/* Date & merchant */}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{tx.merchant}</p>
                    <p className="text-[11px] text-muted-foreground">{tx.date}</p>
                  </div>

                  {/* Amount */}
                  <p
                    className={`font-bold text-sm shrink-0 ${
                      tx.type === "expense" ? "expense-amount-negative" : "text-primary"
                    }`}
                  >
                    {tx.type === "expense" ? "-" : "+"}
                    {formatINR(tx.amount)}
                  </p>
                </div>

                {/* Action buttons */}
                <div className="flex gap-2 mt-2.5">
                  <button
                    onClick={() => handleAdd(i, tx)}
                    className="flex-1 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-semibold flex items-center justify-center gap-1.5 active:scale-[0.97] transition-transform"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add as {tx.type === "expense" ? "Expense" : "Income"}
                  </button>
                  <button
                    onClick={() => handleSkip(i)}
                    className="py-2 px-4 rounded-lg bg-secondary text-muted-foreground text-xs font-semibold flex items-center justify-center gap-1 active:scale-[0.97] transition-transform"
                  >
                    <X className="h-3.5 w-3.5" />
                    Skip
                  </button>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}

      {/* Info banner - only when no results */}
      {parsedTransactions.length === 0 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="flex gap-3 p-4 rounded-2xl bg-accent/10 border border-accent/20"
        >
          <AlertCircle className="h-5 w-5 text-accent shrink-0 mt-0.5" />
          <div className="text-xs text-muted-foreground space-y-1">
            <p className="font-semibold text-foreground">Supported banks</p>
            <p>
              Works with SBI, HDFC, ICICI, Axis, Kotak, and most Indian banks.
              Paste the full SMS text for best results.
            </p>
            {!isAndroid && (
              <p className="text-primary font-medium mt-2">
                💡 On Android, this app can auto-read your SMS!
              </p>
            )}
          </div>
        </motion.div>
      )}
    </div>
  );
}
