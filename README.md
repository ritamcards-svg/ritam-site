# RITAM CARDS — Website

शादी के digital invitation cards की website. Static HTML/CSS/JS — कोई framework, कोई server, कोई database नहीं.

**Live:** https://ritamcards.in
**Hosting:** Cloudflare Pages (Git से जुड़ा — push करते ही deploy)

---

## Structure

```
/
├── index.html          होम — hero, Card Studio, packages, FAQ
├── demo.html           दो live demo cards
├── order.html          order form (quick + full details)
├── packages.html       package + add-ons
├── terms.html          नियम एवं शर्तें
├── privacy.html        privacy
├── 404.html
├── sitemap.xml
├── robots.txt
├── assets/
│   ├── site.css        सारी styling (design tokens सबसे ऊपर :root में)
│   ├── site.js         Card Studio (रंग/package → WhatsApp message)
│   ├── order.js        order form → JSON + WhatsApp
│   └── img/            demo images, OG image, favicon
└── demo/
    ├── ganesh.html     देव उत्सव demo card
    └── wedding.html    wedding demo card
```

---

## Local पर चलाना

कोई build step नहीं. `index.html` ब्राउज़र में खोलें.
या: `python3 -m http.server 8000` → http://localhost:8000

---

## Deploy

`main` branch पर push = अपने आप live.

Cloudflare Pages settings:
- Framework preset: **None**
- Build command: **(खाली)**
- Build output directory: **`/`**

---

## Performance नियम

- Images हमेशा WebP + `width`/`height` के साथ (layout shift रुके)
- कोई JS library नहीं — सब vanilla
- हर page का total 300 KB से कम
- Fonts: 1 display font (Rozha One) + system stack

---

## Accessibility

- Semantic tags (header/main/footer), skip-link
- सारे buttons 44px से बड़े
- `[hidden]{display:none!important}` — हटाएँ नहीं (photo slots इस पर चलते हैं)
