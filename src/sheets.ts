import { google } from "googleapis";
import { createGoogleAuth } from "./googleAuth.js";
import { config } from "./config.js";
import { ProductAnalysis } from "./openai.js";

export const SHEET_HEADERS = [
  "Item ID",
  "Photo URLs",
  "Title",
  "Brand",
  "Category",
  "Color",
  "Style",
  "Condition",
  "Price",
  "Description",
  "SEO Title",
  "SEO Meta",
  "Tags",
  "Collection",
  "Status",
  "Confidence",
  "Needs Review",
  "Notes",
  "Created At"
] as const;

export type SheetRow = Record<(typeof SHEET_HEADERS)[number], string>;

export type AppendProductRowInput = {
  itemId: string;
  photoUrls: string[];
  analysis: ProductAnalysis;
  price: number;
  status?: string;
  notes?: string;
};

export function createSheetsClient() {
  return google.sheets({ version: "v4", auth: createGoogleAuth() });
}

function sheetRange(range = "A:S") {
  return `${config.googleSheetName}!${range}`;
}

export async function ensureHeaders() {
  const sheets = createSheetsClient();
  const response = await sheets.spreadsheets.values.get({
    spreadsheetId: config.googleSheetId,
    range: sheetRange("A1:S1")
  });

  const existingHeaders = response.data.values?.[0] ?? [];
  const headersMissing = SHEET_HEADERS.some((header, index) => existingHeaders[index] !== header);

  if (headersMissing) {
    await sheets.spreadsheets.values.update({
      spreadsheetId: config.googleSheetId,
      range: sheetRange("A1:S1"),
      valueInputOption: "RAW",
      requestBody: {
        values: [[...SHEET_HEADERS]]
      }
    });
  }
}

export async function getRows(): Promise<SheetRow[]> {
  await ensureHeaders();

  const sheets = createSheetsClient();
  const response = await sheets.spreadsheets.values.get({
    spreadsheetId: config.googleSheetId,
    range: sheetRange("A:S")
  });

  const values = response.data.values ?? [];
  const bodyRows = values.slice(1);

  return bodyRows.map((row) => {
    const record = {} as SheetRow;
    SHEET_HEADERS.forEach((header, index) => {
      record[header] = String(row[index] ?? "");
    });
    return record;
  });
}

export async function getExistingItemIds() {
  const rows = await getRows();
  return new Set(rows.map((row) => row["Item ID"]).filter(Boolean));
}

export async function appendProductRow(input: AppendProductRowInput) {
  await ensureHeaders();

  const sheets = createSheetsClient();
  const values = [
    input.itemId,
    input.photoUrls.join("\n"),
    input.analysis.title,
    input.analysis.brand,
    input.analysis.category,
    input.analysis.color,
    input.analysis.style,
    input.analysis.condition,
    input.price,
    input.analysis.description,
    input.analysis.seo_title,
    input.analysis.seo_meta,
    input.analysis.tags.join(", "),
    input.analysis.collection,
    input.status ?? "Needs Review",
    input.analysis.confidence,
    String(input.analysis.needs_review),
    [input.analysis.notes, input.notes].filter(Boolean).join(" | "),
    new Date().toISOString()
  ];

  await sheets.spreadsheets.values.append({
    spreadsheetId: config.googleSheetId,
    range: sheetRange("A:S"),
    valueInputOption: "RAW",
    insertDataOption: "INSERT_ROWS",
    requestBody: { values: [values] }
  });
}

export async function appendFailedProductRow(input: {
  itemId: string;
  photoUrls: string[];
  error: unknown;
}) {
  const errorMessage = input.error instanceof Error ? input.error.message : String(input.error);

  await appendProductRow({
    itemId: input.itemId,
    photoUrls: input.photoUrls,
    price: 0,
    status: "Needs Review",
    notes: `Analysis failed: ${errorMessage}`,
    analysis: {
      title: "Needs manual review",
      brand: "unknown",
      category: "Unknown",
      color: "unknown",
      style: "unknown",
      condition: "good",
      description: "Analysis failed. Review photos manually.",
      seo_title: "Needs manual review",
      seo_meta: "Analysis failed. Review manually.",
      tags: ["needs review"],
      collection: "Unknown",
      confidence: 0,
      needs_review: true,
      notes: ""
    }
  });
}
