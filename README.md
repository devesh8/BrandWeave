# BrandWeave — prompt-free brand studio (prototype)

Small businesses get a website, online store, marketing graphics and promo videos by answering a guided questionnaire instead of writing prompts. Includes logo-based palette extraction, voice input with translation, and a WhatsApp command simulator.

- `MASTER_PROMPT.md` — the master prompt, question bank, Brand Brief schema, voice pipeline and WhatsApp command layer
- `index.html`, `styles.css`, `data.js`, `app.js`, `flows.js` — the clickable prototype (generation is simulated in the browser)

## Flows

- **New user:** landing → sign up or log in → create account and verify email → first-visit dashboard → create project → guided setup → build → publish
- **Returning user:** log in → dashboard → recent projects → choose project (live and draft versions) → describe a change, check the blueprint, rebuild → review before/after → publish or roll back

`flows.js` holds accounts, projects and versions, saved in the browser's localStorage. Email codes, builds and publishing are simulated.

## Run

```bash
python3 -m http.server 5178
```

Then open http://127.0.0.1:5178 and choose **Log in → Use the demo account** to see the returning-user flow.
