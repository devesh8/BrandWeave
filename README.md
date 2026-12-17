# BrandWeave — prompt-free brand studio (prototype)

Small businesses get a website, online store, marketing graphics and promo videos by answering a guided questionnaire instead of writing prompts. Includes logo-based palette extraction, voice input with translation, and a WhatsApp command simulator.

- `MASTER_PROMPT.md` — the master prompt, question bank, Brand Brief schema, voice pipeline and WhatsApp command layer
- `index.html`, `styles.css`, `data.js`, `app.js` — the clickable prototype (generation is simulated in the browser)

## Run

```bash
python3 -m http.server 5178
```

Then open http://127.0.0.1:5178 and click **Fill with demo business** for a quick tour.
