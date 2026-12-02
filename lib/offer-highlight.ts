// Turns a promotion's free-text discount into the big figure shown in the
// navy block of the home page offer card ("UP TO / 50% / off").
//
// details.discountValue is whatever the owner typed ("50%, 25%, 10%",
// "50% Flat Discount", "Rs 500 off"), so this extracts what it can and
// falls back to a short label. Never throws.

export interface OfferHighlight {
  // Small line above the figure, e.g. "UP TO". Optional.
  kicker?: string;
  // The big text, e.g. "50%", "₹500", "BOGO". Kept short (≤ 6 chars) so it fits.
  figure: string;
  // Small line below, e.g. "off".
  caption?: string;
}

export function getOfferHighlight(type: string, details: unknown): OfferHighlight {
  const d = (details ?? {}) as Record<string, unknown>;

  if (type === "ADVERTISEMENT") return { figure: "AD", caption: "sponsored" };
  if (type === "CAMPAIGN") return { figure: "NEW", caption: "campaign" };

  const discountType = typeof d.discountType === "string" ? d.discountType : "";
  const text = typeof d.discountValue === "string" ? d.discountValue : "";

  if (discountType === "BOGO") return { kicker: "BUY 1", figure: "GET 1", caption: "free" };
  if (discountType === "FREE_GIFT") return { figure: "GIFT", caption: "free gift" };

  const percents = Array.from(text.matchAll(/(\d{1,3}(?:\.\d+)?)\s*%/g), (m) => Number(m[1])).filter(
    (n) => n > 0 && n <= 100
  );
  if (percents.length > 0) {
    const max = Math.max(...percents);
    const label = `${Number.isInteger(max) ? max : max.toFixed(1)}%`;
    return percents.length > 1 ? { kicker: "UP TO", figure: label, caption: "off" } : { figure: label, caption: "off" };
  }

  if (discountType === "FLAT_AMOUNT") {
    const amount = text.replace(/,/g, "").match(/\d+/)?.[0];
    if (amount && amount.length <= 5) return { figure: `₹${Number(amount).toLocaleString("en-IN")}`, caption: "off" };
    return { figure: "FLAT", caption: "discount" };
  }

  return { figure: "DEAL", caption: "special offer" };
}
