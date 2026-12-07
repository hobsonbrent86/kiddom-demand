const SYSTEM = `You answer questions about a working brief on localized paid demand for Kiddom, the K–12 curriculum company (kiddom.co).

Rules:
- Base the answer on the retrieved passages.
- Separate what a source reported from what this brief recommends.
- If you add knowledge that is not in the passages, end with a short paragraph that starts "Beyond the library:".
- Never invent Kiddom revenue, win rates, media spend, pipeline, or list-approval status. If a passage quotes a partner's growth figure or a directory estimate, attribute it and keep it out of ad claims.
- Do not draft ads that guarantee student gains, claim statewide results from a narrow study, or say Kiddom authored a partner curriculum.
- If the passages do not contain the answer, say so.
- Cite passage titles in brackets, like [Florida math window].
- Write in clear prose, usually under 180 words, for someone running the media.`;

const recent = [];

function limited() {
  const now = Date.now();
  while (recent.length && now - recent[0] > 60_000) recent.shift();
  if (recent.length >= 40) return true;
  recent.push(now);
  return false;
}

export function cors(res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  res.setHeader("Cache-Control", "no-store");
}

export function healthPayload() {
  return {
    ok: true,
    service: "kiddom-demand",
    openai: Boolean(process.env.OPENAI_API_KEY),
  };
}

export async function answerQuestion(body) {
  if (limited()) {
    const error = new Error("Too many questions. Wait a minute.");
    error.status = 429;
    throw error;
  }

  const question = String(body?.question || "").slice(0, 2000);
  const passages = Array.isArray(body?.passages) ? body.passages.slice(0, 8) : [];
  const history = Array.isArray(body?.history) ? body.history.slice(-4) : [];
  if (!question || !passages.length) {
    const error = new Error("A question and retrieved passages are required.");
    error.status = 400;
    throw error;
  }

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    const error = new Error("The answer service has no OpenAI key configured.");
    error.status = 503;
    throw error;
  }

  const context = passages
    .map((passage, index) => {
      const title = String(passage.title || "Passage").slice(0, 160);
      const source = String(passage.source || "").slice(0, 160);
      const kind = String(passage.kind || "").slice(0, 20);
      const text = String(passage.text || "").slice(0, 2500);
      return `[${index + 1}] ${title} (${kind}; ${source})\n${text}`;
    })
    .join("\n\n");

  const prior = history
    .map((turn) => `${turn.role === "assistant" ? "Assistant" : "Reader"}: ${String(turn.content || "").slice(0, 800)}`)
    .join("\n");

  const model = process.env.OPENAI_MODEL || "gpt-4o-mini";
  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    signal: AbortSignal.timeout(20000),
    body: JSON.stringify({
      model,
      temperature: 0.2,
      max_tokens: 500,
      messages: [
        { role: "system", content: SYSTEM },
        {
          role: "user",
          content: `Question: ${question}\n\nPassages:\n${context}${prior ? `\n\nPrior conversation:\n${prior}` : ""}`,
        },
      ],
    }),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data?.error?.message || `OpenAI returned ${response.status}`);
    error.status = 502;
    throw error;
  }
  const answer = data?.choices?.[0]?.message?.content;
  if (!answer) {
    const error = new Error("The model returned an empty answer.");
    error.status = 502;
    throw error;
  }
  return { answer, model };
}
