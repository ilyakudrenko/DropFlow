import OpenAI from "openai";
import { config } from "../config.js";
import { downloadImageAsDataUrl, DriveImageFile } from "../drive.js";
import { loadProductAnalysisPrompt, parseProductAnalysis } from "./shared.js";
import { ProductAnalysisProvider } from "./provider.js";

export class OpenAIProductAnalysisProvider implements ProductAnalysisProvider {
  name = "OpenAI";

  private client = new OpenAI({ apiKey: config.openaiApiKey });

  async analyzeProductImages(imageFiles: DriveImageFile[]) {
    const prompt = await loadProductAnalysisPrompt();
    const imageDataUrls = await Promise.all(imageFiles.map(downloadImageAsDataUrl));

    const response = await this.client.chat.completions.create({
      model: config.openaiModel,
      response_format: { type: "json_object" },
      temperature: 0.1,
      messages: [
        {
          role: "system",
          content: prompt
        },
        {
          role: "user",
          content: [
            {
              type: "text",
              text: "Analyze these product photos and return the product JSON only."
            },
            ...imageDataUrls.map((url) => ({
              type: "image_url" as const,
              image_url: { url, detail: "high" as const }
            }))
          ]
        }
      ]
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error("OpenAI returned an empty response");
    }

    return parseProductAnalysis(content, this.name);
  }
}
