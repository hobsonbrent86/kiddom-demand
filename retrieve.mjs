const STOP = new Set(
  "the a an and or of to for in on with by from that this is are was were be as at it its their they you your we our into over per than then so if about how what which who when where why will can may should would across each now right here there still just very much also only them these those does did doing do make like".split(
    " "
  )
);

const ALIASES = new Map([
  ["founded", ["founder", "founders"]],
  ["founder", ["founded", "founders"]],
  ["founders", ["founded", "founder"]],
  ["based", ["headquartered", "headquarters"]],
  ["headquartered", ["based", "headquarters"]],
  ["math", ["mathematics"]],
  ["mathematics", ["math"]],
  ["reading", ["ela", "literacy"]],
  ["ela", ["reading", "literacy"]],
]);

export function tokenize(input) {
  return String(input)
    .toLowerCase()
    .replace(/https?:\/\/\S+/g, " ")
    .split(/[^a-z0-9\u0590-\u05ff-]+/i)
    .map((word) => word.replace(/^-+|-+$/g, ""))
    .filter((word) => word.length > 1 && !STOP.has(word));
}

export function buildIndex(docs) {
  const df = new Map();
  const indexed = docs.map((doc) => {
    const tokens = tokenize(
      `${doc.title} ${doc.title} ${(doc.tags || []).join(" ")} ${doc.text}`
    );
    const tf = new Map();
    for (const token of tokens) tf.set(token, (tf.get(token) || 0) + 1);
    for (const token of tf.keys()) df.set(token, (df.get(token) || 0) + 1);
    return { doc, tf, len: tokens.length || 1 };
  });
  const avg = indexed.reduce((sum, row) => sum + row.len, 0) / (indexed.length || 1);
  return { N: docs.length, df, avg, indexed };
}

function idfOf(index, term) {
  const n = index.df.get(term) || 0;
  if (!n) return 0;
  return Math.log(1 + (index.N - n + 0.5) / (n + 0.5));
}

function termScore(index, row, term, weight) {
  const tf = row.tf.get(term) || 0;
  if (!tf) return 0;
  const idf = idfOf(index, term);
  const k1 = 1.2;
  const b = 0.75;
  const denom = tf + k1 * (1 - b + b * (row.len / index.avg));
  return weight * idf * ((tf * (k1 + 1)) / denom);
}

export function search(index, query, limit = 6) {
  const terms = tokenize(query);
  const ranked = index.indexed.map((row) => {
    let score = 0;
    for (const term of terms) {
      score += termScore(index, row, term, 1);
      for (const alias of ALIASES.get(term) || []) score += termScore(index, row, alias, 0.55);
    }
    return { ...row.doc, score };
  });
  return ranked
    .filter((row) => row.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

export function coverage(query, doc) {
  const terms = tokenize(query);
  const hay = new Set(tokenize(`${doc.title} ${doc.text}`));
  let hits = 0;
  for (const term of terms) {
    const aliases = ALIASES.get(term) || [];
    if (hay.has(term) || aliases.some((alias) => hay.has(alias))) hits += 1;
  }
  return hits;
}

function sentences(text) {
  return (
    text
      .match(/[^.!?]+[.!?]+/g)
      ?.map((sentence) => sentence.trim())
      .filter(Boolean) || [text.trim()]
  );
}

export function composeExtractive(query, hits) {
  if (!hits.length || coverage(query, hits[0]) < 2) {
    const nearest = hits[0] ? ` Nearest passage: “${hits[0].title}”.` : "";
    return {
      confident: false,
      text: `The library does not cover that closely enough to answer it.${nearest} Ask about a product, a state window, a buyer, a channel, or a claim rule.`,
    };
  }

  const terms = new Set(tokenize(query));
  for (const term of [...terms]) for (const alias of ALIASES.get(term) || []) terms.add(alias);
  const picked = [];
  const seen = new Set();
  for (const hit of hits.slice(0, 4)) {
    const ranked = sentences(hit.text)
      .map((sentence) => ({
        sentence,
        title: hit.title,
        overlap: tokenize(sentence).filter((word) => terms.has(word)).length,
      }))
      .sort((a, b) => b.overlap - a.overlap);
    const best = ranked.find((row) => row.overlap > 0 && !seen.has(row.sentence));
    if (!best) continue;
    seen.add(best.sentence);
    const follow = ranked.find(
      (row) => row !== best && row.overlap > 0 && !seen.has(row.sentence)
    );
    picked.push({
      title: hit.title,
      body: follow ? `${best.sentence} ${follow.sentence}` : best.sentence,
    });
    if (picked.length === 2) break;
  }

  if (!picked.length) {
    return {
      confident: false,
      text: `The closest passage is “${hits[0].title},” and it only brushes the question.`,
    };
  }

  return {
    confident: true,
    text: picked.map((part) => `${part.body} [${part.title}]`).join("\n\n"),
  };
}
