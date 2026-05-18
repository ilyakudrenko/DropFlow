import fs from "node:fs/promises";
import path from "node:path";
import { z } from "zod";

export const collectionSchema = z.enum([
  "Latest Drop",
  "Adidas",
  "Nike",
  "Jackets",
  "Sweatshirts",
  "T-Shirts",
  "Pants",
  "Accessories",
  "Archive",
  "Unknown"
]);

export const conditionSchema = z.enum(["excellent", "good", "fair", "poor"]);

export const productAnalysisSchema = z.object({
  title: z.string().min(1),
  brand: z.string().min(1),
  category: z.string().min(1),
  color: z.string().min(1),
  style: z.string().min(1),
  condition: conditionSchema,
  description: z.string().min(1),
  seo_title: z.string().min(1),
  seo_meta: z.string().min(1),
  tags: z.array(z.string().min(1)).default([]),
  collection: collectionSchema,
  confidence: z.number().min(0).max(1),
  needs_review: z.boolean(),
  notes: z.string().default("")
});

export type ProductAnalysis = z.infer<typeof productAnalysisSchema>;

export async function loadProductAnalysisPrompt() {
  return fs.readFile(path.join(process.cwd(), "prompts", "product-analysis.md"), "utf8");
}

export function extractJson(content: string, providerName: string) {
  const trimmed = content.trim();
  if (trimmed.startsWith("{") && trimmed.endsWith("}")) {
    return trimmed;
  }

  const match = trimmed.match(/\{[\s\S]*\}/);
  if (!match) {
    throw new Error(`${providerName} response did not contain a JSON object`);
  }

  return match[0];
}

export function parseProductAnalysis(content: string, providerName: string): ProductAnalysis {
  const parsed = JSON.parse(extractJson(content, providerName));
  const analysis = productAnalysisSchema.parse(parsed);

  return {
    ...analysis,
    brand: analysis.brand.trim() || "unknown",
    tags: analysis.tags.map((tag) => tag.toLowerCase().trim()).filter(Boolean)
  };
}

export function dataUrlToBase64(dataUrl: string) {
  const [, base64] = dataUrl.split(",", 2);
  if (!base64) {
    throw new Error("Invalid image data URL");
  }

  return base64;
}
