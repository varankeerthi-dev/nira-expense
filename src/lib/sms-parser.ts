export interface ParsedTransaction {
  type: "expense" | "income";
  amount: number;
  merchant: string;
  date: string;
  rawText: string;
  account?: string;
  balance?: string;
}

/**
 * Parses Indian bank transaction SMS messages and extracts transaction details.
 * Supports common formats from SBI, HDFC, ICICI, Axis, Kotak, etc.
 */
export function parseSMS(text: string): ParsedTransaction | null {
  if (!text || text.trim().length === 0) return null;

  const cleaned = text.replace(/\s+/g, " ").trim();

  // Detect debit/expense patterns
  const debitPatterns = [
    /(?:debited|spent|paid|purchase|withdrawn|debit)\b/i,
    /(?:txn|transaction)\s.*?(?:dr|debit)/i,
  ];

  // Detect credit/income patterns
  const creditPatterns = [
    /(?:credited|received|credit|deposited|refund)\b/i,
    /(?:txn|transaction)\s.*?(?:cr|credit)/i,
  ];

  const isDebit = debitPatterns.some((p) => p.test(cleaned));
  const isCredit = creditPatterns.some((p) => p.test(cleaned));

  if (!isDebit && !isCredit) return null;

  // Extract amount - handles Rs, INR, Rs., ₹ formats
  const amountPatterns = [
    /(?:Rs\.?|INR|₹)\s*([\d,]+(?:\.\d{1,2})?)/i,
    /(?:amount|amt)\s*(?:of\s*)?(?:Rs\.?|INR|₹)?\s*([\d,]+(?:\.\d{1,2})?)/i,
    /([\d,]+(?:\.\d{1,2})?)\s*(?:has been|was|is)/i,
  ];

  let amount = 0;
  for (const pattern of amountPatterns) {
    const match = cleaned.match(pattern);
    if (match) {
      amount = parseFloat(match[1].replace(/,/g, ""));
      break;
    }
  }

  if (amount === 0) return null;

  // Extract merchant/description
  const merchantPatterns = [
    /(?:at|to|from|towards|for)\s+([A-Za-z0-9\s&.-]+?)(?:\s+on|\s+dated|\s+ref|\.|$)/i,
    /(?:Info|Desc|Description):\s*([A-Za-z0-9\s&.-]+?)(?:\s+Ref|\.|$)/i,
  ];

  let merchant = "Unknown";
  for (const pattern of merchantPatterns) {
    const match = cleaned.match(pattern);
    if (match) {
      merchant = match[1].trim().substring(0, 40);
      break;
    }
  }

  // Extract date
  const datePatterns = [
    /(\d{1,2}[-\/]\d{1,2}[-\/]\d{2,4})/,
    /(\d{1,2}\s(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s?\d{2,4})/i,
    /(?:on|dated)\s+(\d{1,2}[-\/]\d{1,2}[-\/]\d{2,4})/i,
  ];

  let date = new Date().toLocaleDateString("en-IN");
  for (const pattern of datePatterns) {
    const match = cleaned.match(pattern);
    if (match) {
      date = match[1];
      break;
    }
  }

  // Extract account info
  const accountMatch = cleaned.match(
    /(?:a\/c|acct?|account)\s*(?:no\.?\s*)?(?:ending\s*)?(?:xx|XX|x{2,})?(\d{3,4})/i
  );
  const account = accountMatch ? `xx${accountMatch[1]}` : undefined;

  // Extract balance
  const balanceMatch = cleaned.match(
    /(?:bal|balance|avl\s*bal)\s*(?:is\s*)?(?:Rs\.?|INR|₹)\s*([\d,]+(?:\.\d{1,2})?)/i
  );
  const balance = balanceMatch ? `₹${balanceMatch[1]}` : undefined;

  return {
    type: isDebit ? "expense" : "income",
    amount,
    merchant,
    date,
    rawText: text,
    account,
    balance,
  };
}

/**
 * Parse multiple SMS messages (newline-separated)
 */
export function parseMultipleSMS(text: string): ParsedTransaction[] {
  // Split by double newline or common SMS separators
  const messages = text
    .split(/\n{2,}|(?=(?:Dear|Your|Acct|A\/c|Rs\.|INR|₹))/i)
    .filter((m) => m.trim().length > 10);

  return messages.map(parseSMS).filter(Boolean) as ParsedTransaction[];
}
