# Gravity Home on Autopilot

Interactive demo site for smart-home estimates: 3D tours of an apartment and an electrical cabinet, scenario comparisons and a package calculator.

**[🖥️ Open the website](https://bqquiet.github.io/gravity-smart-home-demo/)**

---

## 🏡 Features

- **3D apartment tour** with a room-by-room view, built on Three.js
- **3D electrical cabinet** showing what is inside the Gravity Box
- **3 scenarios** (power outage, leaving home, water leak) compared as manual vs smart
- **2D plan** with climate, lighting and safety layers
- **4 packages** (Minimal, Basic, Extended, Maximum) priced in EUR, picked by priority, with a shareable link and a printable estimate
- **Original PDF estimates** linked next to the calculator

## 📸 Preview

<table>
  <tr>
    <td><img src="assets/apartment-render-poster.webp" alt="3D apartment"></td>
    <td><img src="assets/cabinet-render-poster.webp" alt="3D electrical cabinet"></td>
  </tr>
  <tr>
    <td align="center"><sub>3D apartment</sub></td>
    <td align="center"><sub>3D electrical cabinet (Gravity Box)</sub></td>
  </tr>
</table>

## 🛠️ Stack

`HTML` `CSS` `JavaScript (ES modules)` · `Three.js` · `GitHub Pages`

No build step, no dependencies to install.

## 📁 Structure

```
index.html        page markup
styles.css        base styles
quote-data.js     packages, items and prices
quote.js          estimate calculator
scenarios.js      power, leave and leak scenarios
apartment-*.js    3D apartment viewer and model
cabinet-*.js      3D electrical cabinet
plan.js           interactive 2D plan
assets/           images, video, fonts
pdf/              original estimates
vendor/           Three.js, bundled locally
```

## ⚡ Getting started

3D modules load as ES modules, so the site needs an HTTP server (opening `index.html` from disk will not work).

```bash
python -m http.server 8000
```

Open [http://localhost:8000](http://localhost:8000).

**Deploy:** push to GitHub, then Settings → Pages → Deploy from branch → `main` / `(root)`.

The callback form runs in demo mode: the data stays in the browser.

---

## 📬 Contact

- **Email:** [bakalejkoandrij@gmail.com](mailto:bakalejkoandrij@gmail.com)
- **LinkedIn:** [linkedin.com/in/andrii-bakaleiko](https://linkedin.com/in/andrii-bakaleiko)
- **GitHub:** [github.com/bqquiet](https://github.com/bqquiet)

---

<p align="center"><b>made by <a href="https://github.com/bqquiet">bqquiet</a></b></p>
