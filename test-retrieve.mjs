import { CORPUS } from "./corpus.mjs";
import { buildIndex, composeExtractive, search } from "./retrieve.mjs";

const index = buildIndex(CORPUS);
const cases = [
  ["Who founded Kiddom and where are they based?", "identity"],
  ["What should we do with the Florida math adoption list?", "florida"],
  ["Can we say the Texas results are statewide?", "impact"],
  ["How is Louisiana Bayou Bridges different from a new state adoption?", "bayou"],
  ["Why is a teacher signup the wrong budget signal?", "two-eras"],
  ["What is Atlas and Learning Intelligence Technology?", "atlas"],
];

let failed = 0;
for (const [query, expected] of cases) {
  const hits = search(index, query, 4);
  const top = hits[0]?.id;
  const ids = hits.map((hit) => hit.id);
  const ok = ids.includes(expected);
  const answer = composeExtractive(query, hits);
  if (!ok || !answer.confident || (expected === "identity" && !["identity", "founders"].includes(top))) {
    failed += 1;
    console.error("FAIL", query, "expected", expected, "got", ids, answer.text.slice(0, 140));
  } else {
    console.log("ok", expected, "←", top);
  }
}

const stray = search(index, "what is the weather in lisbon tomorrow", 3);
const strayAnswer = composeExtractive("what is the weather in lisbon tomorrow", stray);
if (strayAnswer.confident) {
  failed += 1;
  console.error("FAIL stray query should refuse");
} else {
  console.log("ok stray refused");
}

if (failed) {
  console.error(`${failed} failed`);
  process.exit(1);
}
console.log(`library ${CORPUS.length} passages`);
