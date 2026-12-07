# Kiddom localized demand

The review deck is published from this folder. Questions are answered by the Vercel function, which holds the OpenAI key outside the repository.

A ten-section brief on paid media for Kiddom, the K–12 curriculum company, plus a research library you can question.

Kiddom sells core curriculum to districts (Illustrative Mathematics, EL Education, OpenSciEd, Bayou Bridges, Atlas). The control unit is the state adoption window, not a national campaign.

## View it

```bash
cd kiddom-demand
node local-server.mjs
```

Open http://127.0.0.1:8765

Arrow keys, the on-screen arrows, or a horizontal swipe move between sections. The last section answers from the library in the browser.

## Model-written answers

The published deck calls `https://kiddom-demand.vercel.app`. The OpenAI key lives only in that project's environment. The page still answers by quoting the closest passages if that service is off.

For a local server, put the key in `.env` (gitignored) and leave `window.KIDDOM_API` empty so the page uses the same origin.

```bash
echo 'OPENAI_API_KEY=sk-...' > .env
node local-server.mjs
```

Optional: `OPENAI_MODEL=gpt-4o-mini`.

## Publish the deck

This folder is its own public repository. GitHub Pages serves the deck. Vercel serves `/api/ask`. Do not put the key in the repo.

Do not publish the parent `processes` directory. It is a working folder, not this brief.

## Check the library

```bash
node test-retrieve.mjs
```
