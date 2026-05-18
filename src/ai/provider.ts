import { DriveImageFile } from "../drive.js";
import { ProductAnalysis } from "./shared.js";

export interface ProductAnalysisProvider {
  name: string;
  analyzeProductImages(imageFiles: DriveImageFile[]): Promise<ProductAnalysis>;
}
