import { useState, useMemo } from "react";
import { motion } from "framer-motion";
import {
  ArrowLeft, ChevronLeft, ChevronRight, CalendarIcon,
  Download, Mail, Share2, FileText, FileSpreadsheet, Check
} from "lucide-react";
import { Link } from "react-router-dom";
import { format, addMonths, subMonths } from "date-fns";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

import { useCurrency, CURRENCIES } from "@/contexts/CurrencyContext";
import { toast } from "sonner";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { useAuth } from "@/contexts/AuthContext";
import { useRealtimeTransactions } from "@/hooks/use-realtime-transactions";

// All available fields
const AVAILABLE_FIELDS = [
  { key: "date", label: "Date" },
  { key: "title", label: "Description" },
  { key: "category", label: "Category" },
  { key: "amount", label: "Amount" },
  { key: "payment_method", label: "Payment Method" },
  { key: "notes", label: "Notes" },
  { key: "lent_status", label: "To Whom (Lent)" },
  { key: "project_name", label: "Project" },
  { key: "type", label: "Type" },
] as const;

type FieldKey = typeof AVAILABLE_FIELDS[number]["key"];

function generatePdf(
  month: Date,
  expenses: any[],
  incomes: any[],
  selectedFields: FieldKey[],
  formatAmount: (n: number) => string,
  currencyCode: string,
  locale: string = "en-IN"
) {
  const doc = new jsPDF();
  const monthLabel = format(month, "MMMM yyyy");
  const pageWidth = doc.internal.pageSize.getWidth();

  // Header bar
  doc.setFillColor(22, 163, 74);
  doc.rect(0, 0, pageWidth, 28, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(255, 255, 255);
  doc.text("NIRA", 14, 14);
  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.text(`Expense Report - ${monthLabel}`, 14, 22);
  doc.setFontSize(8);
  doc.text(`Generated: ${format(new Date(), "dd-MM-yy, hh:mm a")} | Currency: ${currencyCode}`, pageWidth - 14, 22, { align: "right" });

  const getHeaders = () => selectedFields.map((f) => AVAILABLE_FIELDS.find((af) => af.key === f)?.label || f);

  const formatPdfAmount = (n: number) => {
    const formatted = new Intl.NumberFormat(locale, {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(n);
    return formatted.replace(/\u202F|\u00A0/g, ' ');
  };

  const getRow = (item: any) =>
    selectedFields.map((f) => {
      if (f === "amount") return formatPdfAmount(item.amount || 0);
      if (f === "date") return item.date ? format(new Date(item.date), "dd-MM-yy") : "";
      if (f === "payment_method") return (item.payment_method || "cash").toUpperCase();
      if (f === "project_name") return item.project_name || "Personal";
      if (f === "type") return (item.type || "").charAt(0).toUpperCase() + (item.type || "").slice(1);
      return item[f] || "-";
    });

  let startY = 36;

  // Expenses table
  if (expenses.length > 0) {
    doc.setFontSize(12);
    doc.setTextColor(40, 40, 40);
    doc.setFont("helvetica", "bold");
    doc.text("Expenses", 14, startY);
    startY += 4;

    autoTable(doc, {
      startY,
      head: [getHeaders()],
      body: expenses.map(getRow),
      theme: "grid",
      headStyles: {
        fillColor: [239, 68, 68],
        textColor: [255, 255, 255],
        fontStyle: "bold",
        fontSize: 8,
        cellPadding: 3,
        halign: "left",
      },
      bodyStyles: {
        fontSize: 8,
        cellPadding: 3,
        textColor: [50, 50, 50],
      },
      alternateRowStyles: { fillColor: [254, 242, 242] },
      columnStyles: selectedFields.reduce((acc, f, i) => {
        if (f === "amount") acc[i] = { halign: "right", fontStyle: "bold" };
        return acc;
      }, {} as Record<number, any>),
      margin: { left: 14, right: 14 },
    });
  }

  const expTableEnd = (doc as any).lastAutoTable?.finalY ?? startY + 4;

  // Income table
  if (incomes.length > 0) {
    doc.setFontSize(12);
    doc.setTextColor(40, 40, 40);
    doc.setFont("helvetica", "bold");
    doc.text("Income", 14, expTableEnd + 10);

    autoTable(doc, {
      startY: expTableEnd + 14,
      head: [getHeaders()],
      body: incomes.map(getRow),
      theme: "grid",
      headStyles: {
        fillColor: [37, 99, 235],
        textColor: [255, 255, 255],
        fontStyle: "bold",
        fontSize: 8,
        cellPadding: 3,
        halign: "left",
      },
      bodyStyles: {
        fontSize: 8,
        cellPadding: 3,
        textColor: [50, 50, 50],
      },
      alternateRowStyles: { fillColor: [239, 246, 255] },
      columnStyles: selectedFields.reduce((acc, f, i) => {
        if (f === "amount") acc[i] = { halign: "right", fontStyle: "bold" };
        return acc;
      }, {} as Record<number, any>),
      margin: { left: 14, right: 14 },
    });
  }

  // Summary box
  const incTableEnd = (doc as any).lastAutoTable?.finalY ?? expTableEnd + 18;
  const totalExp = expenses.reduce((s, e) => s + (e.amount || 0), 0);
  const totalInc = incomes.reduce((s, i) => s + (i.amount || 0), 0);
  const net = totalInc - totalExp;

  const boxY = incTableEnd + 10;
  doc.setFillColor(245, 245, 245);
  doc.roundedRect(14, boxY, pageWidth - 28, 32, 3, 3, "F");

  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(100, 100, 100);
  doc.text("Total Expenses", 22, boxY + 10);
  doc.text("Total Income", pageWidth / 2 - 10, boxY + 10);
  doc.text("Net Balance", pageWidth - 50, boxY + 10);

  doc.setFontSize(11);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(239, 68, 68);
  doc.text(formatPdfAmount(totalExp), 22, boxY + 20);
  doc.setTextColor(37, 99, 235);
  doc.text(formatPdfAmount(totalInc), pageWidth / 2 - 10, boxY + 20);
  doc.setTextColor(net >= 0 ? 22 : 239, net >= 0 ? 163 : 68, net >= 0 ? 74 : 68);
  doc.text(formatPdfAmount(net), pageWidth - 50, boxY + 20);

  // Footer
  const footerY = doc.internal.pageSize.getHeight() - 10;
  doc.setFontSize(7);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(160, 160, 160);
  doc.text("Generated by NIRA - The Best Expense Tracker", pageWidth / 2, footerY, { align: "center" });

  return doc;
}

function generateCsv(
  expenses: any[],
  incomes: any[],
  selectedFields: FieldKey[],
  formatAmount: (n: number) => string,
) {
  const headers = selectedFields.map((f) => AVAILABLE_FIELDS.find((af) => af.key === f)?.label || f);

  const getRow = (item: any, type: string) =>
    selectedFields.map((f) => {
      if (f === "amount") return formatAmount(item.amount || 0);
      if (f === "date") return item.date ? format(new Date(item.date), "yyyy-MM-dd") : "";
      if (f === "type") return type;
      if (f === "payment_method") return item.payment_method || "cash";
      if (f === "project_name") return item.project_name || "Personal";
      const val = item[f] || "";
      return `"${String(val).replace(/"/g, '""')}"`;
    });

  const rows = [
    headers.join(","),
    ...expenses.map((e) => getRow(e, "Expense").join(",")),
    ...incomes.map((i) => getRow(i, "Income").join(",")),
  ];

  return rows.join("\n");
}

export default function ExportPage() {
  const { user } = useAuth();
  const { formatAmount, currency, currencyInfo } = useCurrency();
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const monthLabel = format(currentMonth, "MMMM yyyy");

  const { expenses: dbExpenses, incomes: dbIncomes, loading } = useRealtimeTransactions(currentMonth);

  const filteredExpenses = dbExpenses;
  const filteredIncomes = dbIncomes;

  const totalExp = useMemo(() => filteredExpenses.reduce((s: number, e: any) => s + (e.amount || 0), 0), [filteredExpenses]);
  const totalInc = useMemo(() => filteredIncomes.reduce((s: number, i: any) => s + (i.amount || 0), 0), [filteredIncomes]);

  // Field selection
  const [selectedFields, setSelectedFields] = useState<FieldKey[]>(["date", "title", "category", "amount", "payment_method"]);

  const toggleField = (key: FieldKey) => {
    setSelectedFields((prev) =>
      prev.includes(key) ? prev.filter((f) => f !== key) : [...prev, key]
    );
  };

  const handleDownloadPdf = () => {
    if (selectedFields.length === 0) {
      toast.error("Select at least one field");
      return;
    }
    const doc = generatePdf(currentMonth, filteredExpenses, filteredIncomes, selectedFields, formatAmount, currency, currencyInfo.locale);
    doc.save(`report-${format(currentMonth, "yyyy-MM")}.pdf`);
    toast.success("PDF downloaded!");
  };

  const handleDownloadExcel = () => {
    if (selectedFields.length === 0) {
      toast.error("Select at least one field");
      return;
    }
    const csv = generateCsv(filteredExpenses, filteredIncomes, selectedFields, formatAmount);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `report-${format(currentMonth, "yyyy-MM")}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Excel/CSV downloaded!");
  };

  const handleShareWhatsApp = () => {
    const text = `💰 *Expense Report — ${monthLabel}*\n\nTotal Expenses: ${formatAmount(totalExp)}\nTotal Income: ${formatAmount(totalInc)}\nNet: ${formatAmount(totalInc - totalExp)}\n\nGenerated by Group Tab Pro`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank");
  };

  const handleShareEmail = () => {
    const subject = `Expense Report — ${monthLabel}`;
    const body = `Expense Report — ${monthLabel}\n\nTotal Expenses: ${formatAmount(totalExp)}\nTotal Income: ${formatAmount(totalInc)}\nNet: ${formatAmount(totalInc - totalExp)}\n\nGenerated by Group Tab Pro`;
    window.open(`mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`);
  };

  const handleShareNative = async () => {
    if (navigator.share) {
      const doc = generatePdf(currentMonth, filteredExpenses, filteredIncomes, selectedFields, formatAmount, currency, currencyInfo.locale);
      const blob = doc.output("blob");
      const file = new File([blob], `report-${format(currentMonth, "yyyy-MM")}.pdf`, { type: "application/pdf" });
      try {
        await navigator.share({ title: `Report ${monthLabel}`, files: [file] });
      } catch {
        toast.error("Sharing cancelled");
      }
    } else {
      toast.error("Native share not supported on this device");
    }
  };

  return (
    <div className="px-4 pt-10 pb-24 space-y-5">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Link to="/settings" className="h-9 w-9 rounded-full bg-card border border-border flex items-center justify-center">
          <ArrowLeft className="h-4 w-4 text-muted-foreground" />
        </Link>
        <h1 className="text-xl font-bold">Export Report</h1>
      </div>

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

      {/* Field Selection */}
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-card rounded-2xl p-4 space-y-3"
      >
        <h3 className="text-sm font-semibold">Select Fields to Include</h3>
        <div className="flex flex-wrap gap-2">
          {AVAILABLE_FIELDS.map((field) => {
            const isSelected = selectedFields.includes(field.key);
            return (
              <button
                key={field.key}
                onClick={() => toggleField(field.key)}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${
                  isSelected
                    ? "bg-foreground text-background"
                    : "bg-secondary text-muted-foreground hover:bg-secondary/80"
                }`}
              >
                {isSelected && <Check className="h-3 w-3" />}
                {field.label}
              </button>
            );
          })}
        </div>
      </motion.div>

      {/* Currency Display */}
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.05 }}
        className="glass-card rounded-2xl p-4 flex items-center justify-between"
      >
        <div>
          <h3 className="text-sm font-semibold">Currency Format</h3>
          <p className="text-xs text-muted-foreground">Change in Settings → Currency</p>
        </div>
        <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-secondary">
          <span className="text-base">{currencyInfo.flag}</span>
          <span className="text-sm font-semibold">{currency} ({currencyInfo.symbol})</span>
        </div>
      </motion.div>

      {/* Summary Card */}
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="glass-card rounded-2xl p-5 space-y-3"
      >
        <div className="flex items-center gap-2 mb-1">
          <FileText className="h-5 w-5 text-primary" />
          <h2 className="font-semibold">Report Summary</h2>
        </div>
        <div className="grid grid-cols-3 gap-3 text-center">
          <div>
            <p className="text-xs text-muted-foreground">Expenses</p>
            <p className="text-sm font-bold text-destructive tabular-nums tracking-normal">{formatAmount(totalExp)}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Income</p>
            <p className="text-sm font-bold text-primary tabular-nums tracking-normal">{formatAmount(totalInc)}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Net</p>
            <p className="text-sm font-bold tabular-nums tracking-normal">{formatAmount(totalInc - totalExp)}</p>
          </div>
        </div>
        <p className="text-xs text-muted-foreground">
          {filteredExpenses.length} expenses · {filteredIncomes.length} incomes
        </p>
      </motion.div>

      {/* Export Buttons — Excel & PDF side by side */}
      <div className="grid grid-cols-2 gap-3">
        <motion.button
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          onClick={handleDownloadExcel}
          className="glass-card rounded-xl p-4 flex flex-col items-center gap-2 border-2 border-primary/20 hover:border-primary/50 transition-colors"
        >
          <FileSpreadsheet className="h-8 w-8 text-primary" />
          <span className="text-sm font-bold">Excel</span>
        </motion.button>

        <motion.button
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          onClick={handleDownloadPdf}
          className="glass-card rounded-xl p-4 flex flex-col items-center gap-2 border-2 border-destructive/20 hover:border-destructive/50 transition-colors"
        >
          <FileText className="h-8 w-8 text-destructive" />
          <span className="text-sm font-bold">PDF</span>
        </motion.button>
      </div>

      {/* Share Buttons */}
      <div className="space-y-2.5">
        <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider ml-1">Share</h3>

        <motion.button
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
          onClick={handleShareEmail}
          className="w-full glass-card rounded-xl p-3.5 flex items-center gap-3 hover:bg-secondary/50 transition-colors"
        >
          <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center">
            <Mail className="h-5 w-5 text-primary" />
          </div>
          <div className="flex-1 text-left">
            <p className="text-sm font-semibold">Share via Email</p>
            <p className="text-xs text-muted-foreground">Send summary to any email</p>
          </div>
        </motion.button>

        <motion.button
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          onClick={handleShareWhatsApp}
          className="w-full glass-card rounded-xl p-3.5 flex items-center gap-3 hover:bg-secondary/50 transition-colors"
        >
          <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center">
            <svg className="h-5 w-5 text-primary" viewBox="0 0 24 24" fill="currentColor">
              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
            </svg>
          </div>
          <div className="flex-1 text-left">
            <p className="text-sm font-semibold">Share on WhatsApp</p>
            <p className="text-xs text-muted-foreground">Send summary via WhatsApp</p>
          </div>
        </motion.button>

        {typeof navigator.share === "function" && (
          <motion.button
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35 }}
            onClick={handleShareNative}
            className="w-full glass-card rounded-xl p-3.5 flex items-center gap-3 hover:bg-secondary/50 transition-colors"
          >
            <div className="h-10 w-10 rounded-xl bg-secondary flex items-center justify-center">
              <Share2 className="h-5 w-5 text-foreground" />
            </div>
            <div className="flex-1 text-left">
              <p className="text-sm font-semibold">Share via…</p>
              <p className="text-xs text-muted-foreground">Use device share sheet</p>
            </div>
          </motion.button>
        )}
      </div>
    </div>
  );
}
