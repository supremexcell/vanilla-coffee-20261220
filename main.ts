import { chmodSync, mkdirSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

// Luxury Vanilla Coffee Room Scent Recipe: a water-based simmer pot
// built only from ordinary kitchen ingredients. Balance is the
// design goal: whole coffee beans, lightly cracked, release their
// aroma slowly and stay round instead of bitter the way grounds
// would; a split vanilla pod (never alcohol-based extract) leads
// with cream; a small amber-sugar base adds caramel depth; one
// pith-free orange strip lifts the top; a single small cinnamon
// stick and a pinch of salt round the edges without taking over.
// Room scent only: no skin application, no flammable solvents.
const LINES = [
  "Vanilla-Coffee Simmer Pot (room scent only)",
  "Need: 600 ml water; 25 g whole coffee beans, lightly cracked; 1 vanilla pod, split, seeds scraped; 2 tsp demerara sugar; 1 strip orange peel (5 cm, no pith); 1 small cinnamon stick; pinch of salt.",
  "1. Warm sugar in a pan 2 minutes until amber; add water slowly.",
  "2. Add beans, vanilla pod and seeds, peel, cinnamon and salt.",
  "3. Simmer uncovered on lowest heat 30 minutes, topping up 100 ml hot water every 10 minutes; never boil.",
  "4. Heat off, rest 5 minutes, set warm pot in the room. Strain, chill, re-simmer once next day.",
  "Scent: vanilla cream first, then warm coffee depth, a bright orange lift and faint caramel-cinnamon warmth. Whole beans release slowly, so it stays balanced, never bitter. Do not apply to skin.",
] as const;

const TEXT = LINES.join("\n");

const checks = {
  // The gate accepts 1..800 characters of UTF-8 text.
  lengthInRange: (text: string): boolean => {
    const count = [...text].length;
    return count >= 1 && count <= 800;
  },
  hasNonWhitespace: (text: string): boolean => text.trim().length > 0,
  utf8RoundTrip: (text: string): boolean =>
    Buffer.from(text, "utf-8").toString("utf-8") === text,
  // A recipe needs quantities, steps and a scent description:
  // the ingredient line carries measures, four numbered steps
  // follow in order, and the final line describes the aroma.
  hasQuantities: (text: string): boolean =>
    text.includes("600 ml") && text.includes("25 g") &&
    text.includes("2 tsp") && text.includes("vanilla") &&
    text.includes("coffee"),
  exactlyFourSteps: (text: string): boolean => {
    const steps = text.split("\n").filter((l) => /^\d\.\s/.test(l));
    return (
      steps.length === 4 &&
      steps.every((line, i) => line.startsWith(`${i + 1}. `))
    );
  },
  hasScentDescription: (text: string): boolean =>
    text.includes("Scent:") && text.includes("vanilla cream"),
  // Safety: room-only wording present, no flammable solvent named.
  roomOnlySafe: (text: string): boolean =>
    text.includes("room scent only") &&
    text.includes("Do not apply to skin") &&
    !/vodka|alcohol|ethanol|spirit/i.test(text),
} as const;

const charCount = [...TEXT].length;
if (!checks.lengthInRange(TEXT)) {
  throw new Error(`Text must be 1-800 characters, got ${charCount}`);
}
if (!checks.hasNonWhitespace(TEXT)) {
  throw new Error("Text must not be only white space");
}
if (!checks.utf8RoundTrip(TEXT)) {
  throw new Error("Text failed UTF-8 round-trip validation");
}
if (!checks.hasQuantities(TEXT)) {
  throw new Error("Recipe must carry exact quantities for vanilla and coffee");
}
if (!checks.exactlyFourSteps(TEXT)) {
  throw new Error("Recipe must have exactly four numbered steps in order");
}
if (!checks.hasScentDescription(TEXT)) {
  throw new Error("Recipe must end with a scent description");
}
if (!checks.roomOnlySafe(TEXT)) {
  throw new Error("Recipe must stay room-only with no flammable solvents");
}

const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const entryDir = dirname(fileURLToPath(import.meta.url));
void entryDir;

mkdirSync(outputDir, { recursive: true });
const entryPath = join(outputDir, "entry.txt");
writeFileSync(entryPath, TEXT, {
  encoding: "utf-8",
  mode: 0o644,
});
chmodSync(entryPath, 0o644);
