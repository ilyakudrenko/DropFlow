import { createObjectCsvWriter } from "csv-writer";
import { getRows, SheetRow } from "./sheets.js";

type ShopifyCsvRow = {
  Handle: string;
  Title: string;
  "Body (HTML)": string;
  Vendor: string;
  "Product Category": string;
  Type: string;
  Tags: string;
  Published: string;
  "Option1 Name": string;
  "Option1 Value": string;
  "Variant Price": string;
  "Variant Inventory Qty": string;
  "Image Src": string;
  "SEO Title": string;
  "SEO Description": string;
  Status: string;
};

function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 90);
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function firstPhotoUrl(row: SheetRow) {
  return row["Photo URLs"].split(/\r?\n/).find(Boolean) ?? "";
}

function toShopifyRow(row: SheetRow): ShopifyCsvRow {
  const handleBase = slugify(row.Title || "product");
  const itemSlug = slugify(row["Item ID"]);
  const brand = row.Brand && row.Brand.toLowerCase() !== "unknown" ? row.Brand : "LE Vintage";

  return {
    Handle: [handleBase, itemSlug].filter(Boolean).join("-"),
    Title: row.Title,
    "Body (HTML)": `<p>${escapeHtml(row.Description)}</p>`,
    Vendor: brand,
    "Product Category": row.Category,
    Type: row.Category,
    Tags: row.Tags,
    Published: "FALSE",
    "Option1 Name": "Title",
    "Option1 Value": "Default Title",
    "Variant Price": row.Price,
    "Variant Inventory Qty": "1",
    "Image Src": firstPhotoUrl(row),
    "SEO Title": row["SEO Title"],
    "SEO Description": row["SEO Meta"],
    Status: "draft"
  };
}

export async function exportApprovedRowsToCsv(outputPath = "shopify-products.csv") {
  const rows = await getRows();
  const approvedRows = rows.filter((row) => row.Status.trim().toLowerCase() === "approved");
  const records = approvedRows.map(toShopifyRow);

  const csvWriter = createObjectCsvWriter({
    path: outputPath,
    header: [
      { id: "Handle", title: "Handle" },
      { id: "Title", title: "Title" },
      { id: "Body (HTML)", title: "Body (HTML)" },
      { id: "Vendor", title: "Vendor" },
      { id: "Product Category", title: "Product Category" },
      { id: "Type", title: "Type" },
      { id: "Tags", title: "Tags" },
      { id: "Published", title: "Published" },
      { id: "Option1 Name", title: "Option1 Name" },
      { id: "Option1 Value", title: "Option1 Value" },
      { id: "Variant Price", title: "Variant Price" },
      { id: "Variant Inventory Qty", title: "Variant Inventory Qty" },
      { id: "Image Src", title: "Image Src" },
      { id: "SEO Title", title: "SEO Title" },
      { id: "SEO Description", title: "SEO Description" },
      { id: "Status", title: "Status" }
    ]
  });

  await csvWriter.writeRecords(records);

  return {
    outputPath,
    exportedCount: records.length
  };
}
