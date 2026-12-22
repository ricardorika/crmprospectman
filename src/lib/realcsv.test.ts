import { describe, it, expect } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { parseCSV, rowToLead } from "./csv";
import { dedupeByKey } from "./importing";
import { phones } from "./leads";

// Uses the user's real spreadsheet when present (it lives outside the repo, so this is skipped elsewhere).
const FILE = "../Leads CriaPet 238.csv";
describe.skipIf(!existsSync(FILE))("real CSV", () => {
  it("imports all 238 leads with keys", () => {
    const leads = parseCSV(readFileSync(FILE, "utf8")).map(rowToLead).filter((l) => l !== null);
    expect(leads).toHaveLength(238);
    expect(leads.every((l) => l.key)).toBe(true);
    console.log("unique keys:", dedupeByKey(leads).length, "without phone:", leads.filter((l) => !phones(l).length).length);
  });
});
