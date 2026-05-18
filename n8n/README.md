# LE Drop Assistant n8n Workflows

These workflows move the LE Drop Assistant operating flow into n8n while keeping the TypeScript app as the worker.

This is the recommended MVP architecture:

```text
n8n trigger/button/schedule
-> TypeScript worker
-> Google Drive
-> selected AI provider
-> Google Sheets review table
-> approved-only Shopify CSV
```

The Shopify API is still not used. Products are not auto-published.

## Included Workflows

- `workflows/le-drop-assistant-analyze.json`
  - Manual trigger.
  - Disabled 6-hour schedule trigger you can enable later.
  - Runs `npm --prefix /Users/ilyakudrenko/Documents/DropFlow run analyze`.

- `workflows/le-drop-assistant-export-csv.json`
  - Manual trigger.
  - Runs `npm --prefix /Users/ilyakudrenko/Documents/DropFlow run export-csv`.
  - Reads `/Users/ilyakudrenko/Documents/DropFlow/shopify-products.csv` as binary data inside n8n.

## Before Importing

Make sure the project works from the terminal first:

```bash
cd /Users/ilyakudrenko/Documents/DropFlow
npm install
cp .env.example .env
```

Fill in `.env`, then test:

```bash
npm run typecheck
npm run analyze
npm run export-csv
```

If you want local AI instead of OpenAI:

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

## Import Into n8n

1. Open n8n.
2. Go to **Workflows**.
3. Choose **Import from File**.
4. Import:

```text
n8n/workflows/le-drop-assistant-analyze.json
n8n/workflows/le-drop-assistant-export-csv.json
```

5. Open each imported workflow and confirm the command paths match your machine:

```bash
npm --prefix /Users/ilyakudrenko/Documents/DropFlow run analyze
npm --prefix /Users/ilyakudrenko/Documents/DropFlow run export-csv
```

If you move the project, update those paths in the Execute Command nodes.

## How To Use

Analyze products:

1. Add product photos to the configured Google Drive folder.
2. Run **LE Drop Assistant - Analyze Drive Photos** in n8n.
3. Review the generated rows in Google Sheets.
4. Edit product data as needed.
5. Set `Status` to `Approved` for products ready for Shopify.

Export CSV:

1. Run **LE Drop Assistant - Export Approved Shopify CSV** in n8n.
2. Download or use the binary CSV from n8n.
3. The local file is also written to:

```text
/Users/ilyakudrenko/Documents/DropFlow/shopify-products.csv
```

4. Import the CSV into Shopify manually.

## Enabling The Schedule

The analyze workflow includes a disabled schedule trigger set to every 6 hours.

To enable:

1. Open the analyze workflow.
2. Enable the **Schedule Trigger** node.
3. Adjust the interval if needed.
4. Activate the workflow.

The worker still avoids duplicate Item IDs, so scheduled runs should not re-add already processed products.

## Why This Is Hybrid

The TypeScript worker keeps the risky parts version-controlled and testable:

- Drive folder/subfolder grouping.
- OpenAI/Ollama provider switching.
- AI JSON validation.
- Error rows for failed analysis.
- Pricing rules.
- Duplicate Item ID checks.
- Shopify CSV mapping.

n8n handles the operational layer:

- Manual buttons.
- Future schedules.
- Run history.
- Easy handoff to non-developers.
