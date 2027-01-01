import { describe, expect, it } from "vitest";
import { applyAmountKey } from "@/lib/amount-entry";

describe("amount keypad input", () => {
  it("appends digits and replaces a lone zero", () => {
    expect(applyAmountKey("", "7")).toBe("7");
    expect(applyAmountKey("0", "7")).toBe("7");
    expect(applyAmountKey("12", "3")).toBe("123");
  });

  it("allows one decimal point and starts an empty amount with zero", () => {
    expect(applyAmountKey("", ".")).toBe("0.");
    expect(applyAmountKey("12", ".")).toBe("12.");
    expect(applyAmountKey("12.3", ".")).toBe("12.3");
  });

  it("removes one character with backspace", () => {
    expect(applyAmountKey("123", "backspace")).toBe("12");
    expect(applyAmountKey("", "backspace")).toBe("");
  });

  it("ignores unsupported keypad keys", () => {
    expect(applyAmountKey("12", "-")).toBe("12");
  });
});