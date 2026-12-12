#!/usr/bin/env node
/**
 * Runs the website's evals/ai-eval-messages.json through POST /api/v1/concierge/chat
 * with client:"app" (and optional Bearer token). Writes docs/concierge-eval/app-<label>.json.
 *
 * Usage:
 *   node scripts/run-concierge-eval.mjs <label> [baseUrl] [bearerToken]
 *   e.g. node scripts/run-concierge-eval.mjs guest-local http://localhost:3000
 *        node scripts/run-concierge-eval.mjs signed-in-local http://localhost:3000 <token>
 *
 * After a run, check deep-link mapping with:
 *   npx vitest run tests/unit/concierge-eval-links.test.ts
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const appRoot = path.resolve(here, "..");
const webRoot = path.resolve(appRoot, "..", "SiamEZwebNG");
const label = process.argv[2] ?? "run";
const baseUrl = (process.argv[3] ?? "http://localhost:3000").replace(/\/$/, "");
const bearer = process.argv[4] ?? process.env.CONCIERGE_EVAL_BEARER ?? "";

const messagesPath = path.join(webRoot, "evals", "ai-eval-messages.json");
if (!fs.existsSync(messagesPath)) {
  console.error(`Missing ${messagesPath}. Check out SiamEZwebNG next to this repo.`);
  process.exit(1);
}
const messages = JSON.parse(fs.readFileSync(messagesPath, "utf8"));

const results = [];
for (const item of messages) {
  const started = Date.now();
  try {
    const headers = { "content-type": "application/json" };
    if (bearer) headers.authorization = `Bearer ${bearer}`;
    const res = await fetch(`${baseUrl}/api/v1/concierge/chat`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        message: item.message,
        locale: item.locale,
        history: [],
        client: "app",
      }),
    });
    const json = await res.json().catch(() => null);
    const data = json?.data ?? json ?? {};
    results.push({
      ...item,
      status: res.status,
      ms: Date.now() - started,
      mode: data.mode ?? null,
      notice: data.notice ?? null,
      content: data.content ?? null,
      recommendations: (data.recommendations ?? []).map((r) => r.slug),
      deepLinks: (data.deepLinks ?? []).map((l) => ({ label: l.label, href: l.href })),
    });
    process.stdout.write(`${item.id} ${res.status} ${Date.now() - started}ms\n`);
  } catch (error) {
    results.push({ ...item, status: 0, error: String(error) });
    process.stdout.write(`${item.id} FAIL ${error}\n`);
  }
  // Stay under the API route's 30 requests/minute limit.
  await new Promise((r) => setTimeout(r, 2100));
}

const outDir = path.join(appRoot, "docs", "concierge-eval");
fs.mkdirSync(outDir, { recursive: true });
const outFile = path.join(outDir, `app-${label}.json`);
fs.writeFileSync(outFile, JSON.stringify(results, null, 2) + "\n");
console.log(`wrote ${results.length} results to ${path.relative(appRoot, outFile)}`);
const failed = results.filter((r) => !r.status || r.status >= 400);
if (failed.length) {
  console.log(`${failed.length} failed statuses`);
  process.exitCode = 1;
}
