import { ProductAnalysis } from "./openai.js";

const basePrices: Record<string, number> = {
  jacket: 69,
  "track jacket": 79,
  sweatshirt: 49,
  "t-shirt": 29,
  tshirt: 29,
  tee: 29,
  pants: 49,
  accessories: 19,
  accessory: 19
};

const brandMultipliers: Record<string, number> = {
  adidas: 1.15,
  nike: 1.15,
  burberry: 1.6,
  "stone island": 1.8,
  unknown: 1
};

const conditionAdjustments: Record<ProductAnalysis["condition"], number> = {
  excellent: 1.1,
  good: 1,
  fair: 0.85,
  poor: 0.7
};

const minimumPrice = 15;
const defaultBasePrice = 39;

function normalize(value: string) {
  return value.toLowerCase().trim();
}

function resolveBasePrice(category: string) {
  const normalizedCategory = normalize(category);
  const directMatch = basePrices[normalizedCategory];
  if (directMatch) {
    return directMatch;
  }

  const partialMatch = Object.entries(basePrices).find(([key]) => normalizedCategory.includes(key));
  return partialMatch?.[1] ?? defaultBasePrice;
}

function resolveBrandMultiplier(brand: string) {
  return brandMultipliers[normalize(brand)] ?? 1;
}

export function calculatePrice(product: Pick<ProductAnalysis, "category" | "brand" | "condition">) {
  const rawPrice =
    resolveBasePrice(product.category) *
    resolveBrandMultiplier(product.brand) *
    conditionAdjustments[product.condition];

  return Math.max(minimumPrice, Math.round(rawPrice));
}

export const pricingRules = {
  basePrices,
  brandMultipliers,
  conditionAdjustments,
  minimumPrice,
  defaultBasePrice
};
