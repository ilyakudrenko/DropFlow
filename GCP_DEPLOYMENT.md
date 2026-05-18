# Google Cloud Deployment

This guide runs LE Drop Assistant on a Google Compute Engine VM:

```text
Google Compute Engine VM
-> Docker Compose
-> n8n + LE Drop Assistant API + Ollama
-> Google Drive / Google Sheets
```

Your laptop does not run the workflow after deployment.

## Cost Reality

Google Cloud may give new users trial credits, and Google has a small Compute Engine free tier, but the always-free `e2-micro` class is not enough for `llama3.2-vision`. The model you pulled locally is about 7.8 GB, so choose a VM with enough RAM. CPU will work slowly; GPU is faster but costs more.

For a first test, try one of these:

- `e2-standard-8` with 32 GB RAM: cheaper CPU-only test.
- A GPU VM: better for Ollama, but more setup and cost.

Stop or delete the VM when you are done testing.

## 1. Create The VM

In Google Cloud Console:

1. Go to **Compute Engine -> VM instances**.
2. Click **Create instance**.
3. Name:

```text
le-drop-assistant
```

4. Region: pick one near you.
5. Machine type for testing:

```text
e2-standard-8
```

6. Boot disk:

```text
Ubuntu 24.04 LTS
Balanced persistent disk
50 GB
```

7. Firewall:
   - Allow HTTP if you later add a reverse proxy.
   - For first test, you can expose n8n on port `5678` with a firewall rule.

Create the VM.

## 2. Open n8n Port

For a quick test, create a firewall rule allowing TCP `5678` to this VM.

Safer option: restrict source IP to your home IP.

Example with gcloud:

```bash
gcloud compute firewall-rules create le-drop-assistant-n8n \
  --allow=tcp:5678 \
  --source-ranges=YOUR_HOME_IP/32 \
  --target-tags=le-drop-assistant
```

Then add this network tag to your VM:

```text
le-drop-assistant
```

Do not expose Ollama port `11434`. The Compose file keeps Ollama internal.

## 3. SSH Into The VM

Click **SSH** from the VM instances page.

Install Docker:

```bash
sudo apt-get update
sudo apt-get install -y ca-certificates curl gnupg git
sudo install -m 0755 -d /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/ubuntu/gpg | sudo gpg --dearmor -o /etc/apt/keyrings/docker.gpg
sudo chmod a+r /etc/apt/keyrings/docker.gpg
echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo "$VERSION_CODENAME") stable" | sudo tee /etc/apt/sources.list.d/docker.list > /dev/null
sudo apt-get update
sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
sudo usermod -aG docker $USER
```

Log out and SSH back in so Docker permissions apply.

## 4. Upload The Project

From your Mac, push the project to a private GitHub repo, then clone it on the VM:

```bash
git clone YOUR_PRIVATE_REPO_URL DropFlow
cd DropFlow
```

Or upload the folder by another method.

## 5. Create `.env` On The VM

Inside the project folder:

```bash
cp .env.example .env
nano .env
```

Use:

```bash
AI_PROVIDER=ollama
OLLAMA_BASE_URL=http://ollama:11434
OLLAMA_MODEL=llama3.2-vision
PORT=3000
APP_API_TOKEN=make_this_long_and_random
CSV_OUTPUT_PATH=/app/data/shopify-products.csv

GOOGLE_CLIENT_EMAIL=le-drop-assistant@le-drop-assistant.iam.gserviceaccount.com
GOOGLE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nREAL_KEY\n-----END PRIVATE KEY-----\n"
GOOGLE_DRIVE_FOLDER_ID=1iymvKeXxg6zakUqsM7hXLC1YqM9AxLop
GOOGLE_SHEET_ID=1ZLoGz8LPHfU3WJO8OPmhRPm3ma1qPzBN8CzZjbo38s8
GOOGLE_SHEET_NAME=Products
CURRENCY=EUR
```

Keep `.env` private.

## 6. Start Everything

```bash
docker compose up -d --build
```

Download the Ollama vision model into the Ollama container:

```bash
docker compose exec ollama ollama pull llama3.2-vision
```

Check containers:

```bash
docker compose ps
```

Check app health from the VM:

```bash
curl http://localhost:3000/health
```

## 7. Open n8n

Open in your browser:

```text
http://YOUR_VM_EXTERNAL_IP:5678
```

Create your n8n owner account.

Import:

```text
n8n/workflows/le-drop-assistant-http-analyze.json
n8n/workflows/le-drop-assistant-http-export-csv.json
```

In each workflow, replace:

```text
Bearer replace_with_a_long_random_secret
```

with:

```text
Bearer your_real_APP_API_TOKEN
```

Keep URLs as:

```text
http://app:3000/analyze
http://app:3000/export-csv
http://app:3000/shopify-products.csv
```

because n8n is running in the same Docker Compose network.

## 8. Test

1. Upload one product image to your Google Drive folder.
2. Run **LE Drop Assistant - HTTP Analyze** in n8n.
3. Check Google Sheets for generated headers and row.
4. Change `Status` to `Approved`.
5. Run **LE Drop Assistant - HTTP Export CSV**.
6. Download the CSV from the final n8n node.

## 9. Stop Costs

When done testing:

```bash
docker compose down
```

To stop compute billing, stop the VM in Google Cloud Console. Persistent disk can still cost money until deleted.
