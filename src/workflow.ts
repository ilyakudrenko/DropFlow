import { config } from "./config.js";
import { exportApprovedRowsToCsv } from "./csv.js";
import { listProductItems } from "./drive.js";
import { analyzeProductImages, getAnalysisProviderName } from "./openai.js";
import { calculatePrice } from "./pricing.js";
import { appendFailedProductRow, appendProductRow, getExistingItemIds } from "./sheets.js";

export type AnalyzeResult = {
  provider: string;
  foundCount: number;
  existingCount: number;
  processedCount: number;
  skippedCount: number;
  failedCount: number;
};

export async function analyzeWorkflow(): Promise<AnalyzeResult> {
  console.log(`Using ${getAnalysisProviderName()} for product analysis.`);
  console.log("Listing Google Drive product items...");

  const [items, existingItemIds] = await Promise.all([
    listProductItems(config.googleDriveFolderId),
    getExistingItemIds()
  ]);

  const result: AnalyzeResult = {
    provider: getAnalysisProviderName(),
    foundCount: items.length,
    existingCount: existingItemIds.size,
    processedCount: 0,
    skippedCount: 0,
    failedCount: 0
  };

  console.log(`Found ${items.length} item(s). ${existingItemIds.size} item(s) already in Sheet.`);

  for (const item of items) {
    if (existingItemIds.has(item.itemId)) {
      result.skippedCount += 1;
      console.log(`Skipping duplicate item ${item.itemId}`);
      continue;
    }

    try {
      console.log(`Analyzing item ${item.itemId} with ${item.imageFiles.length} image(s)...`);
      const analysis = await analyzeProductImages(item.imageFiles);
      const price = calculatePrice(analysis);

      await appendProductRow({
        itemId: item.itemId,
        photoUrls: item.driveUrls,
        analysis,
        price
      });

      existingItemIds.add(item.itemId);
      result.processedCount += 1;
      console.log(`Added item ${item.itemId}: ${analysis.title} (${config.currency} ${price})`);
    } catch (error) {
      result.failedCount += 1;
      console.error(`Failed item ${item.itemId}:`, error);

      try {
        await appendFailedProductRow({
          itemId: item.itemId,
          photoUrls: item.driveUrls,
          error
        });
        existingItemIds.add(item.itemId);
      } catch (sheetError) {
        console.error(`Could not write failure row for ${item.itemId}:`, sheetError);
      }
    }
  }

  return result;
}

export async function exportCsvWorkflow() {
  const result = await exportApprovedRowsToCsv(config.csvOutputPath);
  console.log(`Exported ${result.exportedCount} approved row(s) to ${result.outputPath}`);
  return result;
}
