export function applyAmountKey(current: string, key: string): string {
  if (key === "backspace") return current.slice(0, -1);

  if (key === ".") {
    if (current.includes(".")) return current;
    return current ? `${current}.` : "0.";
  }

  if (!/^\d$/.test(key)) return current;
  if (current === "0") return key === "0" ? current : key;

  return `${current}${key}`;
}