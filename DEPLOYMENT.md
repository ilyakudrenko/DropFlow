# Remote Deployment: n8n + LE Drop Assistant + Ollama

This setup runs everything on a remote Docker host so your laptop does not do the work.

```text
n8n
-> HTTP call
-> LE Drop Assistant API
-> Ollama vision model
-> Google Drive / Google Sheets
```

The Shopify API is still not used.

## Reality Check

Ollama is free software, but the model still needs compute. If you do not run it on your computer, it must run on a cloud server. `llama3.2-vision` is large, so choose a server with enough RAM. GPU is faster, CPU is cheaper but slower.

## Files Added

- `Dockerfile`
- `docker-compose.yml`
- `src/server.ts`
- `n8n/workflows/le-drop-assistant-http-analyze.json`
- `n8n/workflows/le-drop-assistant-http-export-csv.json`

## 1. Prepare `.env`

Use your real Google values and a long random API token:

```bash
AI_PROVIDER=ollama
OLLAMA_BASE_URL=http://ollama:11434
OLLAMA_MODEL=llama3.2-vision
PORT=3000
APP_API_TOKEN=make_this_long_and_random
CSV_OUTPUT_PATH=/app/data/shopify-products.csv

GOOGLE_CLIENT_EMAIL=le-drop-assistant@your-project.iam.gserviceaccount.com
GOOGLE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nREAL_KEY\n-----END PRIVATE KEY-----\n"
GOOGLE_DRIVE_FOLDER_ID=your_folder_id
GOOGLE_SHEET_ID=your_sheet_id
GOOGLE_SHEET_NAME=Products
CURRENCY=EUR
```

The Docker Compose file overrides `OLLAMA_BASE_URL` to use the internal Docker service name.

## 2. Start The Stack

On the remote server:

```bash
docker compose up -d --build
```

Pull the Ollama model into the remote Ollama container:

```bash
docker compose exec ollama ollama pull llama3.2-vision
```

Check the API:

```bash
curl http://localhost:3000/health
```

## 3. Open n8n

Open:

```text
http://YOUR_SERVER_IP:5678
```

Import these workflows:

```text
n8n/workflows/le-drop-assistant-http-analyze.json
n8n/workflows/le-drop-assistant-http-export-csv.json
```

If n8n is running in the same `docker-compose.yml`, keep the workflow URLs as:

```text
http://app:3000/analyze
http://app:3000/export-csv
http://app:3000/shopify-products.csv
```

Replace the Authorization header value in both workflows:

```text
Bearer replace_with_a_long_random_secret
```

with your actual `.env` token:

```text
Bearer make_this_long_and_random
```

## 4. If Using n8n Cloud

n8n Cloud cannot call `http://app:3000`, because that address only exists inside Docker.

For n8n Cloud, host the app publicly behind HTTPS and change workflow URLs to:

```text
https://YOUR_APP_DOMAIN/analyze
https://YOUR_APP_DOMAIN/export-csv
https://YOUR_APP_DOMAIN/shopify-products.csv
```

Keep the Authorization header enabled.

## 5. Test The Full Flow

1. Upload 1 or 2 product images to the Google Drive folder.
2. Run **LE Drop Assistant - HTTP Analyze** in n8n.
3. Confirm the Google Sheet gets headers and product rows.
4. Change one row's `Status` to `Approved`.
5. Run **LE Drop Assistant - HTTP Export CSV**.
6. Download the CSV from the final n8n node.

## Security Notes

- Do not expose Ollama port `11434` publicly.
- Keep `APP_API_TOKEN` private.
- Put the app behind HTTPS before using n8n Cloud.
- Keep the Google service account JSON/private key out of git.

For a Google Cloud VM walkthrough, see:

```text
GCP_DEPLOYMENT.md
```
