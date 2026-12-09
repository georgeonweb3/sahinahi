// SahiNahi data + logic checks. Run: node test.mjs
import { readFileSync } from "node:fs";
import vm from "node:vm";

const ctx = vm.createContext({ console });
vm.runInContext(readFileSync(new URL("./data.js", import.meta.url), "utf8"), ctx);
vm.runInContext(readFileSync(new URL("./logic.js", import.meta.url), "utf8"), ctx);
const titles = ctx.SAHINAHI_TITLES;
const L = ctx.SahiLogic;

let failures = 0;
function check(name, ok) {
  console.log((ok ? "PASS" : "FAIL") + "  " + name);
  if (!ok) failures++;
}

check("catalog has at least 20 titles", Array.isArray(titles) && titles.length >= 20);
const langs = new Set(titles.map((t) => t.language));
["Hindi", "Tamil", "Telugu", "Malayalam", "Kannada", "Bengali", "Marathi"].forEach((l) =>
  check("language present: " + l, langs.has(l)));
check("has OTT shows", titles.some((t) => t.type === "OTT Show"));
check("has movies", titles.some((t) => t.type === "Movie"));
check("unique ids", new Set(titles.map((t) => t.id)).size === titles.length);

let fieldsOk = true, countsOk = true;
for (const t of titles) {
  for (const f of ["id", "title", "type", "language", "releaseDate", "runtime", "synopsis", "criticSummary", "audienceSummary", "motif"]) {
    if (!t[f]) fieldsOk = false;
  }
  if (!Array.isArray(t.genres) || !t.genres.length) fieldsOk = false;
  if (!Array.isArray(t.cast) || t.cast.length < 2) fieldsOk = false;
  if (!Array.isArray(t.palette) || t.palette.length !== 3) fieldsOk = false;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(t.releaseDate)) fieldsOk = false;
  for (const side of ["critic", "audience"]) {
    const c = t[side];
    if (!c || c.total <= 0 || c.sahi < 0 || c.sahi > c.total) countsOk = false;
  }
}
check("all required fields present", fieldsOk);
check("review counts sane", countsOk);

check("pct rounds correctly", L.pct(1, 3) === 33 && L.pct(2, 3) === 67 && L.pct(0, 0) === 0);

const certified = titles.filter((t) => L.isCertified(t, []));
const notCertified = titles.filter((t) => !L.isCertified(t, []));
check("some titles are Certified Sahi (" + certified.length + ")", certified.length >= 5);
check("some titles are not certified (" + notCertified.length + ")", notCertified.length >= 3);
check("every certified title meets all thresholds", certified.every((t) => {
  const s = L.scoresFor(t, []);
  return s.criticPct >= 75 && s.audiencePct >= 75 && s.criticTotal >= 10 && s.audienceTotal >= 50;
}));
check("every non-certified title has a stated reason", notCertified.every((t) => L.badgeReasons(t, []).length > 0));

// Rating mechanics: one Sahi rating moves the audience count and percentage.
const sample = titles.find((t) => t.id === "animal");
const before = L.scoresFor(sample, []);
const afterSahi = L.scoresFor(sample, [{ titleId: "animal", username: "tester", verdict: "sahi", review: "x" }]);
check("audience total increments on rating", afterSahi.audienceTotal === before.audienceTotal + 1);
check("audience Sahi count increments on Sahi", afterSahi.audienceSahi === before.audienceSahi + 1);
const afterNahi = L.scoresFor(sample, [{ titleId: "animal", username: "tester", verdict: "nahi", review: "x" }]);
check("Nahi rating adds to total but not Sahi", afterNahi.audienceTotal === before.audienceTotal + 1 && afterNahi.audienceSahi === before.audienceSahi);
check("ratings for other titles do not leak", L.scoresFor(sample, [{ titleId: "rrr", username: "tester", verdict: "sahi" }]).audienceTotal === before.audienceTotal);

// Search/filter data readiness
check("genres cover at least 6 values", new Set(titles.flatMap((t) => t.genres)).size >= 6);
check("trending score is positive", titles.every((t) => L.trendScore(t, []) > 0));

console.log(failures === 0 ? "\nALL CHECKS PASSED" : "\n" + failures + " CHECK(S) FAILED");
process.exit(failures === 0 ? 0 : 1);
