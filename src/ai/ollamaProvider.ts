import { config } from "../config.js";
import { downloadImageAsDataUrl, DriveImageFile } from "../drive.js";
import {
  dataUrlToBase64,
  loadProductAnalysisPrompt,
  parseProductAnalysis
} from "./shared.js";
import { ProductAnalysisProvider } from "./provider.js";

type OllamaChatResponse = {
  message?: {
    content?: string;
  };
  error?: string;
};

export class OllamaProductAnalysisProvider implements ProductAnalysisProvider {
  name = "Ollama";

  async analyzeProductImages(imageFiles: DriveImageFile[]) {
    const prompt = await loadProductAnalysisPrompt();
    const imageDataUrls = await Promise.all(imageFiles.map(downloadImageAsDataUrl));

    const response = await fetch(`${config.ollamaBaseUrl}/api/chat`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: config.ollamaModel,
        stream: false,
        format: "json",
        options: {
          temperature: 0.1
        },
        messages: [
          {
            role: "system",
            content: prompt
          },
          {
            role: "user",
            content: "Analyze these product photos and return the product JSON only.",
            images: imageDataUrls.map(dataUrlToBase64)
          }
        ]
      })
    });

    if (!response.ok) {
      throw new Error(`Ollama request failed: ${response.status} ${response.statusText}`);
    }

    const body = (await response.json()) as OllamaChatResponse;
    if (body.error) {
      throw new Error(`Ollama error: ${body.error}`);
    }

    const content = body.message?.content;
    if (!content) {
      throw new Error("Ollama returned an empty response");
    }

    return parseProductAnalysis(content, this.name);
  }
}
