import { config } from "./config.js";
import { DriveImageFile } from "./drive.js";
import { OllamaProductAnalysisProvider } from "./ai/ollamaProvider.js";
import { OpenAIProductAnalysisProvider } from "./ai/openaiProvider.js";
import { ProductAnalysisProvider } from "./ai/provider.js";
export {
  collectionSchema,
  conditionSchema,
  productAnalysisSchema,
  type ProductAnalysis
} from "./ai/shared.js";

function createProvider(): ProductAnalysisProvider {
  if (config.aiProvider === "ollama") {
    return new OllamaProductAnalysisProvider();
  }

  return new OpenAIProductAnalysisProvider();
}

const provider = createProvider();

export async function analyzeProductImages(imageFiles: DriveImageFile[]) {
  return provider.analyzeProductImages(imageFiles);
}

export function getAnalysisProviderName() {
  return provider.name;
}
