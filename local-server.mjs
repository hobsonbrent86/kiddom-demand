import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const port = Number(process.env.PORT || 8765);

function loadEnv() {
  const file = path.join(root, ".env");
  if (!fs.existsSync(file)) return;
  for (const line of fs.readFileSync(file, "utf8").split("\n")) {
    const match = line.match(/^([^#=]+)=(.*)$/);
    if (!match) continue;
    const key = match[1].trim();
    if (!process.env[key]) {
      process.env[key] = match[2].trim().replace(/^["']|["']$/g, "");
    }
  }
}

loadEnv();

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
};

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
  if (recent.length >= 60) return true;
  recent.push(now);
  return false;
}

function readBody(req, max = 120_000) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > max) {
        reject(Object.assign(new Error("Payload too large"), { status: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      try {
        resolve(chunks.length ? JSON.parse(Buffer.concat(chunks).toString("utf8")) : {});
      } catch {
        reject(Object.assign(new Error("Invalid JSON"), { status: 400 }));
      }
    });
    req.on("error", reject);
  });
}

function send(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  res.end(body);
}

async function ask(req, res) {
  if (limited()) return send(res, 429, { error: "Too many questions. Wait a minute." });
  const body = await readBody(req);
  const question = String(body.question || "").slice(0, 2000);
  const passages = Array.isArray(body.passages) ? body.passages.slice(0, 8) : [];
  const history = Array.isArray(body.history) ? body.history.slice(-4) : [];
  if (!question || !passages.length) {
    return send(res, 400, { error: "A question and retrieved passages are required." });
  }

  const headerKey = String(req.headers["x-openai-key"] || "");
  const apiKey = process.env.OPENAI_API_KEY || headerKey;
  if (!apiKey) {
    return send(res, 503, {
      error: "No OpenAI key on this machine. Add OPENAI_API_KEY to kiddom-demand/.env and restart.",
    });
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
    signal: AbortSignal.timeout(30000),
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
    const message = data?.error?.message || `OpenAI returned ${response.status}`;
    return send(res, 502, { error: message });
  }
  const answer = data?.choices?.[0]?.message?.content;
  if (!answer) return send(res, 502, { error: "The model returned an empty answer." });
  return send(res, 200, { answer, model });
}

function serveStatic(req, res) {
  const url = new URL(req.url, "http://127.0.0.1");
  let pathname = decodeURIComponent(url.pathname);
  if (pathname === "/") pathname = "/index.html";
  const file = path.normalize(path.join(root, pathname));
  if (!file.startsWith(root + path.sep) && file !== root) {
    res.writeHead(403);
    res.end("Forbidden");
    return;
  }
  if (path.basename(file).startsWith(".env")) {
    res.writeHead(404);
    res.end("Not found");
    return;
  }
  fs.readFile(file, (error, data) => {
    if (error) {
      res.writeHead(404);
      res.end("Not found");
      return;
    }
    res.writeHead(200, {
      "Content-Type": TYPES[path.extname(file)] || "application/octet-stream",
      "Cache-Control": "no-store",
    });
    res.end(data);
  });
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, "http://127.0.0.1");
    if (url.pathname === "/api/health") {
      return send(res, 200, {
        ok: true,
        service: "kiddom-demand",
        openai: Boolean(process.env.OPENAI_API_KEY),
      });
    }
    if (url.pathname === "/api/ask" && req.method === "POST") return await ask(req, res);
    if (url.pathname.startsWith("/api/")) return send(res, 404, { error: "Not found" });
    return serveStatic(req, res);
  } catch (error) {
    send(res, error.status || 500, { error: error.message || "Server error" });
  }
});

server.listen(port, "127.0.0.1", () => {
  console.log(`Kiddom brief at http://127.0.0.1:${port}`);
});
