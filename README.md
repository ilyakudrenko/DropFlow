# LE Drop Assistant

Internal MVP copilot for preparing vintage clothing products for Shopify.

The flow is intentionally safe:

Google Drive photos -> AI image analysis -> pricing rules -> Google Sheet review table -> approved Shopify CSV

This MVP does not auto-publish to Shopify and does not use the Shopify API.

## Features

- Reads product photos from a Google Drive folder.
- Treats each subfolder as one product item when subfolders exist.
- Treats each direct image as a separate product item when no subfolders exist.
- Supports `.jpg`, `.jpeg`, `.png`, and `.webp`.
- Uses OpenAI vision or local Ollama vision to generate Shopify-ready product copy and metadata.
- Validates AI output with Zod.
- Applies editable rule-based EUR pricing.
- Appends rows to Google Sheets for manual review.
- Skips already-processed Item IDs.
- Exports only `Approved` rows to `shopify-products.csv`.

## Setup

1. Create a Google Cloud service account.
2. Enable the Google Drive API and Google Sheets API.
3. Share the Google Drive photo folder with the service account email.
4. Share the Google Sheet with the same service account email.
5. Copy the env example:

```bash
cp .env.example .env
```

6. Fill in `.env`:

```bash
AI_PROVIDER=openai
OPENAI_API_KEY=sk-proj_replace_me
OPENAI_MODEL=gpt-4o-mini
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=llama3.2-vision
GOOGLE_CLIENT_EMAIL=your-service-account@your-project.iam.gserviceaccount.com
GOOGLE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nreplace_me\n-----END PRIVATE KEY-----\n"
GOOGLE_DRIVE_FOLDER_ID=replace_me
GOOGLE_SHEET_ID=replace_me
GOOGLE_SHEET_NAME=Products
CURRENCY=EUR
```

### AI Provider Options

OpenAI is the default and usually gives better product copy, brand recognition, and JSON reliability:

```bash
AI_PROVIDER=openai
OPENAI_API_KEY=sk-proj_replace_me
OPENAI_MODEL=gpt-4o-mini
```

Ollama can be used as a free local fallback. Install Ollama, pull a vision model, and keep Ollama running:

```bash
ollama pull llama3.2-vision
ollama serve
```

Then set:

```bash
AI_PROVIDER=ollama
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=llama3.2-vision
```

When `AI_PROVIDER=ollama`, `OPENAI_API_KEY` is not required. Expect more manual review with local models, especially for brand/logo detection and strict JSON output.

7. Install dependencies:

```bash
npm install
```

## Commands

Analyze Drive photos and append review rows to Google Sheets:

```bash
npm run analyze
```

Review the Google Sheet manually, then set `Status` to `Approved` for products ready to import.

Export approved rows:

```bash
npm run export-csv
```

The CSV will be created at:

```bash
shopify-products.csv
```

Import this CSV into Shopify manually.

## n8n Workflows

Importable n8n workflow templates are included in:

```text
n8n/workflows/le-drop-assistant-analyze.json
n8n/workflows/le-drop-assistant-export-csv.json
n8n/workflows/le-drop-assistant-http-analyze.json
n8n/workflows/le-drop-assistant-http-export-csv.json
```

They use n8n for manual runs and scheduling, while the TypeScript worker keeps the Drive grouping, AI provider switching, validation, pricing, Google Sheets writing, and CSV mapping.

Setup details are in:

```text
n8n/README.md
```

For remote hosting without using your laptop's compute, see:

```text
DEPLOYMENT.md
GCP_DEPLOYMENT.md
```

## Google Sheet Columns

- Item ID
- Photo URLs
- Title
- Brand
- Category
- Color
- Style
- Condition
- Price
- Description
- SEO Title
- SEO Meta
- Tags
- Collection
- Status
- Confidence
- Needs Review
- Notes
- Created At

New analysis rows use `Needs Review` as the default status.

## Pricing Rules

Pricing is rule-based in `src/pricing.ts`.

Current base prices:

- Jacket: 69
- Track Jacket: 79
- Sweatshirt: 49
- T-Shirt: 29
- Pants: 49
- Accessories: 19

Brand multipliers:

- Adidas: 1.15
- Nike: 1.15
- Burberry: 1.6
- Stone Island: 1.8
- unknown: 1.0

Condition adjustments:

- excellent: +10%
- good: 0%
- fair: -15%
- poor: -30%

The final price is rounded to an integer EUR price and respects a minimum price.

## Review Workflow

1. Add product images to the Drive folder.
2. Run `npm run analyze`.
3. Review generated rows in Google Sheets.
4. Correct product copy, price, tags, and review notes as needed.
5. Change `Status` to `Approved` only when ready.
6. Run `npm run export-csv`.
7. Import `shopify-products.csv` into Shopify manually.

## Notes

- If AI output fails JSON validation, the item still gets a `Needs Review` row with the error in `Notes`.
- Brands are not invented. If the visible logo or tag is unclear, the AI is instructed to use `unknown` and mark the item for review.
- Size should not be guessed. Add it manually in the Sheet if needed.
