import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export const CURRENCIES = [
  { code: "INR", symbol: "₹", name: "Indian Rupee", flag: "🇮🇳", locale: "en-IN" },
  { code: "USD", symbol: "$", name: "US Dollar", flag: "🇺🇸", locale: "en-US" },
  { code: "EUR", symbol: "€", name: "Euro", flag: "🇪🇺", locale: "de-DE" },
  { code: "GBP", symbol: "£", name: "British Pound", flag: "🇬🇧", locale: "en-GB" },
  { code: "JPY", symbol: "¥", name: "Japanese Yen", flag: "🇯🇵", locale: "ja-JP" },
  { code: "AUD", symbol: "A$", name: "Australian Dollar", flag: "🇦🇺", locale: "en-AU" },
  { code: "CAD", symbol: "C$", name: "Canadian Dollar", flag: "🇨🇦", locale: "en-CA" },
  { code: "CHF", symbol: "Fr", name: "Swiss Franc", flag: "🇨🇭", locale: "de-CH" },
  { code: "CNY", symbol: "¥", name: "Chinese Yuan", flag: "🇨🇳", locale: "zh-CN" },
  { code: "KRW", symbol: "₩", name: "South Korean Won", flag: "🇰🇷", locale: "ko-KR" },
  { code: "SGD", symbol: "S$", name: "Singapore Dollar", flag: "🇸🇬", locale: "en-SG" },
  { code: "AED", symbol: "د.إ", name: "UAE Dirham", flag: "🇦🇪", locale: "ar-AE" },
  { code: "SAR", symbol: "﷼", name: "Saudi Riyal", flag: "🇸🇦", locale: "ar-SA" },
  { code: "BRL", symbol: "R$", name: "Brazilian Real", flag: "🇧🇷", locale: "pt-BR" },
  { code: "MXN", symbol: "MX$", name: "Mexican Peso", flag: "🇲🇽", locale: "es-MX" },
  { code: "ZAR", symbol: "R", name: "South African Rand", flag: "🇿🇦", locale: "en-ZA" },
  { code: "THB", symbol: "฿", name: "Thai Baht", flag: "🇹🇭", locale: "th-TH" },
  { code: "RUB", symbol: "₽", name: "Russian Ruble", flag: "🇷🇺", locale: "ru-RU" },
  { code: "NGN", symbol: "₦", name: "Nigerian Naira", flag: "🇳🇬", locale: "en-NG" },
  { code: "PKR", symbol: "₨", name: "Pakistani Rupee", flag: "🇵🇰", locale: "en-PK" },
] as const;

export type CurrencyCode = typeof CURRENCIES[number]["code"];

interface CurrencyContextType {
  currency: CurrencyCode;
  setCurrency: (code: CurrencyCode) => Promise<void>;
  formatAmount: (amount: number) => string;
  currencyInfo: typeof CURRENCIES[number];
  loading: boolean;
}

const CurrencyContext = createContext<CurrencyContextType>({
  currency: "INR",
  setCurrency: async () => {},
  formatAmount: (n) => `₹${n}`,
  currencyInfo: CURRENCIES[0],
  loading: true,
});

export function CurrencyProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [currency, setCurrencyState] = useState<CurrencyCode>("INR");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }
    supabase
      .from("profiles")
      .select("preferred_currency")
      .eq("user_id", user.id)
      .single()
      .then(({ data }) => {
        if (data?.preferred_currency) {
          setCurrencyState(data.preferred_currency as CurrencyCode);
        }
        setLoading(false);
      });
  }, [user]);

  const setCurrency = async (code: CurrencyCode) => {
    setCurrencyState(code);
    if (user) {
      await supabase
        .from("profiles")
        .update({ preferred_currency: code } as any)
        .eq("user_id", user.id);
    }
  };

  const currencyInfo = CURRENCIES.find((c) => c.code === currency) || CURRENCIES[0];

  const formatAmount = (amount: number) => {
    let formatted = new Intl.NumberFormat(currencyInfo.locale, {
      style: "currency",
      currency: currencyInfo.code,
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
    
    // Force the correct Indian Rupee symbol instead of older variants
    if (currencyInfo.code === "INR") {
      formatted = formatted.replace(/₨|Rs\.?|INR/gi, "₹");
    }
    
    return formatted;
  };

  return (
    <CurrencyContext.Provider value={{ currency, setCurrency, formatAmount, currencyInfo, loading }}>
      {children}
    </CurrencyContext.Provider>
  );
}

export const useCurrency = () => useContext(CurrencyContext);
