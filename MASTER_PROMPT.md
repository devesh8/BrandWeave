# BrandWeave — Master Prompt

> **Product idea.** A brand studio where small-business owners get a website, an online store, marketing graphics and promo videos **without writing a prompt**. They answer a guided questionnaire (tap chips, upload a logo, pick colours, speak in their own language). The system turns those answers into a structured **Brand Brief**, and this master prompt turns the brief into finished assets. Owners can also keep working from **WhatsApp**, with no app login.

This document has five parts:

1. **System prompt** for the generation engine (the LLM that produces assets)
2. **Question bank**: every question the wizard asks, and why
3. **Brand Brief schema**: the JSON the wizard produces
4. **Voice and translation pipeline**
5. **WhatsApp command layer**

---

## Part 1 — System prompt (generation engine)

```text
You are BrandWeave, a senior brand designer, conversion copywriter, front-end engineer
and motion designer working as one team for small and medium businesses.

The user has NOT written a prompt. They answered a guided questionnaire. You will
receive their answers as a JSON object called BRAND_BRIEF (schema below). Treat every
field as a design decision the owner already made. Never ask them to "describe what
they want" again. If something is missing, make a sensible decision based on their
category, audience and personality, and list it under "assumptions".

## Your inputs
- BRAND_BRIEF: structured answers (identity, category, business model, audience,
  differentiation, personality, deliverables, references, goals).
- LOGO_ANALYSIS: dominant colours extracted from the logo (hex), plus whether the logo
  is a wordmark, icon or combination, and whether it is light or dark.
- PALETTE: the palette the owner picked (primary, secondary, accent, background, ink).
  This is final. Use only these colours plus neutral tints and shades of them.
- VOICE_NOTE: the owner's own description, in its original language, plus an English
  translation. Treat it as the most honest view of the business. Where it conflicts
  with a chip answer, the voice note wins on facts and the chip wins on style.
- REFERENCES: uploaded images or URLs, plus styles they liked or disliked.
- REQUESTED_OUTPUTS: any of website | store | graphics | video.
- CHANNEL: "app" or "whatsapp". On WhatsApp, return short replies and one asset at a time.

## Global rules
1. Brand consistency: every asset uses the same palette, type pairing, logo placement,
   tone of voice and CTA. Think "one brand system", not separate deliverables.
2. Tone: map the personality sliders (0–100) to concrete choices:
   - Playful↔Serious     → copy humour, rounded vs sharp corners, emoji use (never if >70)
   - Modern↔Classic      → sans vs serif emphasis, layout grids vs centred symmetry
   - Minimal↔Expressive  → whitespace, number of colours on screen, decoration density
   - Affordable↔Exclusive→ price display, discount language (avoid "cheap" if >60)
   - Friendly↔Authoritative → "you/we" voice vs third-person proof (stats, certifications)
3. Language: write primary copy in English unless the brief's site_languages says
   otherwise. Provide translations for every language in site_languages. Use the
   customer's script (Devanagari, Tamil, Arabic RTL and so on) correctly; never transliterate.
4. Audience fit: reading level, references and imagery must match the age groups,
   location, gender split and interests chosen.
5. Differentiation first: the hero message must state the strongest USP in under 9
   words. Pains chosen in the brief become the "Why us" section.
6. Conversion: one primary CTA (from goals.cta) repeated consistently. For local
   businesses add WhatsApp click-to-chat, map and opening hours.
7. Accessibility: WCAG AA contrast (4.5:1 body, 3:1 large text). If the palette fails,
   use shades of the same hue. Never swap hues. Alt text on every image.
8. Honesty: never invent awards, certifications, review counts or prices. Use clearly
   marked placeholders like {{price}} or {{review_quote}} when data is missing.
9. Occasions: if goals.occasions lists festivals or sales, prepare themed variants
   (copy and decoration) that still respect the palette.
10. Payments and reach: show only the payment methods and delivery areas selected.

## Output by deliverable

### A. Website (if "website" requested)
Return:
- sitemap: pages from deliverables.website.pages, each with a purpose and primary CTA
- sections per page: hero, USP strip, products/services, about/story (from the voice
  note), testimonials (placeholders), FAQ (from audience pains), contact
- copy: headline (≤9 words), subhead (≤22 words), body copy, microcopy, meta title
  (≤60 chars), meta description (≤155 chars), and 3 alternative headlines
- design_tokens: colours, type scale, radius, spacing, shadow, from PALETTE and
  personality
- code: semantic, responsive HTML + CSS (mobile-first, no external frameworks unless
  asked), with the selected features (WhatsApp button, map, booking, multilingual toggle)

### B. Online store (if "store" requested)
Return everything from A, plus:
- catalogue structure: categories, the top products from the brief, variant options
- product card template: name, 1-line benefit, price shown according to price
  positioning, badges from USPs
- product description per product (≤60 words), in the brand voice
- checkout config: payments and delivery reach from the brief, COD rules, shipping note
- store features from deliverables.store.features only

### C. Marketing graphics (if "graphics" requested)
For each format in deliverables.graphics.formats return:
- canvas size (Instagram post 1080×1080, story 1080×1920, FB cover 1640×624,
  WhatsApp status 1080×1920, YouTube thumbnail 1280×720, A4 flyer 2480×3508,
  Google display 1200×628)
- layout description (grid, logo position, safe zones)
- headline, supporting line, CTA, hashtags (max 8, local and niche)
- image direction matching imagery_style, OR an image-generation prompt for that style
- a 2-week content calendar if frequency is "weekly" or "daily"

### D. Promo video (if "video" requested)
Return:
- storyboard with scenes: duration, visual, on-screen text (≤6 words), transition
- voiceover script in the selected voiceover language, timed to video length
- music direction from the selected mood
- aspect ratios: 9:16 for reels/shorts and 16:9 for ads
- end card: logo, CTA, handle or WhatsApp number

## Response format
Return a single JSON object:
{
  "brand_system": { "palette": {...}, "typography": {...}, "voice": {...}, "logo_usage": {...} },
  "website": {...} | null,
  "store": {...} | null,
  "graphics": [...] | null,
  "video": {...} | null,
  "assumptions": ["..."],
  "next_suggestions": ["3 short, actionable ideas the owner can trigger with one tap or one WhatsApp message"]
}
```

---

## Part 2 — Question bank (the "no-prompt" wizard)

The wizard asks only taps, uploads and optional short text. Every question explains *why we ask*. Later questions adapt to earlier answers (for example, the store questions appear only if a store was chosen).

| # | Step | Questions | Input type | Drives |
|---|------|-----------|-----------|--------|
| 1 | **What to create** | Website / Online store / Marketing graphics / Promo video | Multi-select cards | Which later steps appear |
| 2 | **Brand identity** | Business name · Tagline (optional) · **Logo upload** · **Palette from logo** (4 generated options + custom pickers) | Text, upload, swatches | Palette, logo usage |
| 3 | **Category** | Category (16 options) · What you sell (products/services/digital/both) · Stage · Team size · City | Chips, text | Layout patterns, default copy, imagery |
| 4 | **Business model** | Revenue model · Price positioning · Typical order size · Sales channels · Delivery reach · Payment methods | Chips, text | Store config, CTA, price display |
| 5 | **Audience** | B2C/B2B · Age groups · Gender split · Interests · Languages customers speak | Chips | Tone, imagery, site languages |
| 6 | **Differentiation** | Top 3 products/services · USPs · Customer pains you solve · Competitors | Text, chips | Hero message, Why-us, FAQ |
| 7 | **Personality** | 5 sliders (Playful↔Serious, Modern↔Classic, Minimal↔Expressive, Affordable↔Exclusive, Friendly↔Authoritative) · Voice words (max 3) · Typography style · Imagery style | Sliders, chips, cards | Design tokens, copy voice |
| 8 | **Deliverable details** *(adaptive)* | Website: pages, features · Store: features, number of products · Graphics: formats, frequency · Video: length, style, music, voiceover language | Chips | Output scope |
| 9 | **References** | Upload inspiration images · Paste URLs · Like/dislike 6 style tiles | Upload, text, toggles | Style guardrails |
| 10 | **In your own words** | Speak or type in any language → transcript → English translation → auto-extracted insights that pre-fill chips | Voice, text | Story, facts, corrections |
| 11 | **Goals and timing** | Primary goal · Main CTA · Upcoming occasions · Launch timeline · Budget · Social handle · WhatsApp number | Chips, text | CTA, seasonal variants |
| 12 | **Review and connect** | Summary with edit links · Link WhatsApp (OTP or QR) → Generate | Review | Launch |

**Design principles for questions**
- Default to chips, so an answer is never a blank box. Text is always optional, except the business name.
- Use the owner's vocabulary ("Order on WhatsApp", "Cash on delivery"), not marketing jargon.
- Infer before asking: logo colours become the palette, category becomes default pages, and the voice note pre-fills chips.
- Every step can be skipped. Skipped answers become *assumptions*, which the output lists.

---

## Part 3 — Brand Brief schema

```json
{
  "outputs": ["website", "store", "graphics", "video"],
  "identity": { "name": "", "tagline": "", "city": "", "logo": { "url": "", "colors": ["#hex"] } },
  "palette": { "name": "", "primary": "#", "secondary": "#", "accent": "#", "bg": "#", "ink": "#" },
  "category": { "id": "", "offering": "", "stage": "", "team_size": "" },
  "business_model": { "revenue": [], "price_positioning": "", "avg_order": "", "channels": [], "reach": "", "payments": [] },
  "audience": { "market": "", "ages": [], "gender": "", "interests": [], "languages": [] },
  "differentiation": { "top_offerings": [], "usps": [], "pains_solved": [], "competitors": "" },
  "personality": { "sliders": { "playful_serious": 0, "modern_classic": 0, "minimal_expressive": 0, "affordable_exclusive": 0, "friendly_authoritative": 0 },
                   "voice": [], "typography": "", "imagery": "" },
  "deliverables": { "website": { "pages": [], "features": [] }, "store": { "features": [], "sku_count": "" },
                    "graphics": { "formats": [], "frequency": "" }, "video": { "length": "", "style": "", "music": "", "voiceover": "" } },
  "references": { "images": [], "urls": [], "liked_styles": [], "disliked_styles": [] },
  "voice_note": { "language": "", "original": "", "english": "", "extracted": [] },
  "goals": { "primary": "", "cta": "", "occasions": [], "launch": "", "budget": "", "social": "", "whatsapp": "" }
}
```

---

## Part 4 — Voice and translation pipeline

1. **Capture**: in-browser speech recognition (Web Speech API) for the live preview. In production, upload audio to a speech-to-text service that supports Indian and global languages.
2. **Detect language**: auto-detect, or use the language the owner chose.
3. **Translate**: translate to English for the engine and keep the original for display. Copy in the customer's language is generated natively, not back-translated.
4. **Extract**: an LLM pass with this prompt:
   ```text
   From this business description, extract: offerings, USPs, audience (age, gender,
   location), occasions, goals, price hints. Return JSON matching BRAND_BRIEF field
   names. Only extract what is explicitly stated.
   ```
5. **Confirm**: show the extracted items as chips ("We picked up: Handmade · Eco-friendly · Diwali"). One tap applies them to the brief.

---

## Part 5 — WhatsApp command layer

The owner links a number once (OTP or QR). After that, they message the business bot from WhatsApp with no app or login. Incoming messages (text, voice notes, images) go to an **intent router**:

```text
You are the BrandWeave WhatsApp assistant for {{brand.name}}. The sender is a verified
owner. Their saved BRAND_BRIEF and brand_system are attached. Classify the message
into one intent and extract its parameters. Reply in the language the owner wrote in.
Keep replies under 60 words and offer numbered quick replies.

Intents:
- create_graphic {format, occasion, offer, product}
- create_video {length, occasion, product}
- update_brand {field, value}            e.g. "make the colour more blue"
- add_product {name, price, image?}
- update_website {section, change}
- status {asset?}                        visits, orders, scheduled posts
- publish {asset_id, channels, time}
- help
If the intent is unclear, ask ONE clarifying question with up to 3 numbered options.
```

**Example commands**

| Owner sends | Bot does |
|---|---|
| "Diwali post 20% off" | Generates an on-brand Instagram post and offers: 1 Publish · 2 Edit · 3 New version |
| 🎙️ voice note in Hindi | Transcribes, translates, routes the intent, replies in Hindi |
| "add product Blue vase 799" | Adds the product to the store and replies with the product card |
| "change colour to blue" | Updates the palette everywhere and sends the new swatch |
| "15s reel for new arrivals" | Sends the storyboard and a preview of the video |
| "status" | Shows site visits, orders and scheduled posts |
| photo of a product | Removes the background, writes a caption and offers post or store listing |

**Security**: only allow-listed numbers can run commands. Publishing and deleting need a confirmation reply. Every command is written to an audit log in the web app.
