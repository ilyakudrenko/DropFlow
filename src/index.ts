import { analyzeWorkflow, exportCsvWorkflow } from "./workflow.js";

async function main() {
  const command = process.argv[2];

  if (command === "analyze") {
    await analyzeWorkflow();
    return;
  }

  if (command === "export-csv") {
    await exportCsvWorkflow();
    return;
  }

  console.error("Unknown command. Use `npm run analyze` or `npm run export-csv`.");
  process.exitCode = 1;
}

main().catch((error) => {
  console.error("Fatal error:", error);
  process.exitCode = 1;
});
