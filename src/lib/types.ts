export const ASSET_CATEGORIES = ["KR_STOCK", "US_STOCK", "CASH", "PENSION", "REAL_ESTATE"] as const;
export type AssetCategory = (typeof ASSET_CATEGORIES)[number];

export const CATEGORY_LABEL: Record<AssetCategory, string> = {
  KR_STOCK: "국내 주식/ETF",
  US_STOCK: "해외 주식/ETF",
  CASH: "예금·현금",
  PENSION: "연금",
  REAL_ESTATE: "부동산",
};

export function isStock(category: AssetCategory): boolean {
  return category === "KR_STOCK" || category === "US_STOCK";
}

export type Account = {
  id: string;
  name: string;
  institution: string | null;
  created_at: string;
};

export type Asset = {
  id: string;
  account_id: string | null;
  name: string;
  category: AssetCategory;
  ticker: string | null;
  market: "KRX" | "US" | null;
  currency: "KRW" | "USD";
  valuation_mode: "AUTO" | "MANUAL";
  is_archived: boolean;
  created_at: string;
};
