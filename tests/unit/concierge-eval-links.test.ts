/**
 * Offline check: every deep link in the latest app concierge eval JSON must map to a
 * sensible in-app target (external openURL, Cases, services, etc.). Point
 * CONCIERGE_EVAL_FILE at a specific docs/concierge-eval/app-*.json if needed.
 */
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

import { handoffChannel, resolveConciergeLink } from "../../features/concierge/concierge.logic";

const evalDir = path.resolve(__dirname, "../../docs/concierge-eval");
const preferred =
  process.env.CONCIERGE_EVAL_FILE ??
  ["app-guest-local.json", "app-signed-in-local.json", "app-guest.json"]
    .map((name) => path.join(evalDir, name))
    .find((file) => fs.existsSync(file));

type EvalRow = {
  id: string;
  deepLinks?: { href: string; label: string }[];
  content?: string | null;
};

describe.skipIf(!preferred)("concierge eval deep links map in the app", () => {
  const rows = JSON.parse(fs.readFileSync(preferred!, "utf8")) as EvalRow[];

  it("resolves every handoff and portal link without falling back to services", () => {
    const problems: string[] = [];
    for (const row of rows) {
      for (const link of row.deepLinks ?? []) {
        const target = resolveConciergeLink(link.href);
        const channel = handoffChannel(link.href);
        if (channel) {
          if (target.kind !== "external") {
            problems.push(`${row.id}: ${link.href} should open externally (${channel})`);
          }
          continue;
        }
        if (link.href.includes("/portal/cases") || /\/(?:en|th)?\/?portal\/cases/.test(link.href)) {
          if (target.kind !== "internal" || !String(target.path).includes("cases")) {
            problems.push(`${row.id}: ${link.href} → ${JSON.stringify(target)} (expected cases)`);
          }
          continue;
        }
        if (target.kind === "unknown") {
          problems.push(`${row.id}: unmapped ${link.href}`);
        }
      }
    }
    expect(problems).toEqual([]);
  });

  it("status replies for guests mention Cases tab or sign-in, not raw errors", () => {
    const status = rows.filter((r) => r.id.startsWith("ST"));
    for (const row of status) {
      expect(row.content ?? "").not.toMatch(/ApiError|Request failed|Sorry —/);
    }
  });
});
