import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const envSchema = z
  .object({
    AI_PROVIDER: z.enum(["openai", "ollama"]).default("openai"),
    OPENAI_API_KEY: z.string().optional(),
    OPENAI_MODEL: z.string().default("gpt-4o-mini"),
    OLLAMA_BASE_URL: z.string().url().default("http://localhost:11434"),
    OLLAMA_MODEL: z.string().default("llama3.2-vision"),
    PORT: z.coerce.number().int().positive().default(3000),
    APP_API_TOKEN: z.string().optional(),
    CSV_OUTPUT_PATH: z.string().default("shopify-products.csv"),
    GOOGLE_CLIENT_EMAIL: z.string().email("GOOGLE_CLIENT_EMAIL must be a valid email"),
    GOOGLE_PRIVATE_KEY: z.string().min(1, "GOOGLE_PRIVATE_KEY is required"),
    GOOGLE_DRIVE_FOLDER_ID: z.string().min(1, "GOOGLE_DRIVE_FOLDER_ID is required"),
    GOOGLE_SHEET_ID: z.string().min(1, "GOOGLE_SHEET_ID is required"),
    GOOGLE_SHEET_NAME: z.string().min(1, "GOOGLE_SHEET_NAME is required"),
    CURRENCY: z.string().default("EUR")
  })
  .superRefine((env, context) => {
    if (env.AI_PROVIDER === "openai" && !env.OPENAI_API_KEY) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["OPENAI_API_KEY"],
        message: "OPENAI_API_KEY is required when AI_PROVIDER=openai"
      });
    }
  });

const parsedEnv = envSchema.parse(process.env);

export const config = {
  aiProvider: parsedEnv.AI_PROVIDER,
  openaiApiKey: parsedEnv.OPENAI_API_KEY,
  openaiModel: parsedEnv.OPENAI_MODEL,
  ollamaBaseUrl: parsedEnv.OLLAMA_BASE_URL.replace(/\/$/, ""),
  ollamaModel: parsedEnv.OLLAMA_MODEL,
  port: parsedEnv.PORT,
  appApiToken: parsedEnv.APP_API_TOKEN,
  csvOutputPath: parsedEnv.CSV_OUTPUT_PATH,
  googleClientEmail: parsedEnv.GOOGLE_CLIENT_EMAIL,
  googlePrivateKey: parsedEnv.GOOGLE_PRIVATE_KEY.replace(/\\n/g, "\n"),
  googleDriveFolderId: parsedEnv.GOOGLE_DRIVE_FOLDER_ID,
  googleSheetId: parsedEnv.GOOGLE_SHEET_ID,
  googleSheetName: parsedEnv.GOOGLE_SHEET_NAME,
  currency: parsedEnv.CURRENCY
};
