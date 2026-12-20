# Jargon: Jhon Rey D. Oquendo — Journey to Become an Engineer

A static portfolio (HTML, CSS, vanilla JS). No npm, framework, or database.
All paths are relative, so it works on Vercel, VS Code Live Server, Python's server, and even by double-clicking `index.html`.

## 1. Test locally in VS Code
1. Open this folder (the one containing `index.html`) in VS Code: File → Open Folder.
2. Install the recommended extension **Live Server** when VS Code prompts you.
3. Right-click `index.html` → **Open with Live Server** (http://127.0.0.1:5500).

No Live Server? Run in the VS Code terminal, then open http://localhost:8000:

    python -m http.server 8000 --bind 127.0.0.1      (Windows: py -m http.server 8000 --bind 127.0.0.1)

Tip: Terminal → Run Task offers "Serve locally" and "Update site from Excel".

## 2. Fill in your content (Excel)
1. Open `tools/Portfolio_Content.xlsx`. Read the Instructions sheet.
2. Fill the yellow cells on Awards, Certificates, Seminars, Journey, Contact.
3. Copy files into `assets/certificates/` (certificates) or `assets/documents/` (award proof, résumé), and type the exact file names.
4. Close Excel, then run (once: `pip install openpyxl`):

       python tools/build_content.py        (Windows: py tools/build_content.py)

5. Refresh your browser. Only rows with **Show on site = Yes** and **Status = Verified** are published.

## 3. Deploy to Vercel
**Option A, GitHub (recommended):** push this folder to a GitHub repository → vercel.com → Add New Project → import it.
Framework Preset: **Other**. Leave Build Command and Output Directory empty. Deploy.
Every later `git push` redeploys automatically. Run the Excel build script before you commit.

**Option B, CLI:**

    npm i -g vercel
    vercel          # preview
    vercel --prod   # production

`vercel.json` adds basic security headers. `.vercelignore` keeps `tools/` (including the Excel file) off the public site.

## 4. Site Architecture & Editing
- **Core pages:** `index.html`, `about.html`, `projects.html`, `skills.html`, `journey.html`, `credentials.html`, `achievements.html`, `contact.html`.
- **Static engineering teardowns:** `busina.html`, `receiver.html`, `gabay.html`, `relai.html`, and `tekken.html` contain full static HTML teardowns, phosphor SVG signal/architecture diagrams, spec matrices, and failure-mode callouts (`cases.js` is retained only as a 2-line migration stub).
- **Engineering Dispatches & 1-Page CV:** `dispatches.html` hosts technical field notes bridging campus journalism with ECE engineering; `resume.html` provides a 1-page printable black-on-white Engineering Datasheet CV (`window.print()`).
- **Interactive instruments (`js/`):** Split into zero-build, page-scoped classic scripts (works over `file://`, GitHub Pages, Vercel, and local servers): `js/utils.js` (shared DOM/storage/clipboard helpers), `js/orbital-math.js` + `js/console.js` + `js/starship.js` + `js/waves.js` (`index.html`), `js/am-scope.js` (`receiver.html`), `js/tekken-scope.js` (`tekken.html`), and `js/relai-sim.js` (`relai.html`). All widgets fall back cleanly to static content without JavaScript.
- **Centerpiece 3D ASCII Spacecraft & Floating Scout:** `index.html` opens with an interactive 3D ASCII `CSM-JAN01` schematic (`js/starship.js`), dynamic stage callouts, burn/explode controls, animated ASCII wave dividers (`js/waves.js`), and a viewport-roaming ASCII scout (`#ascii-roamer` in `app.js`) controllable via `[FLIGHT: ACTIVE / DOCKED]` in the top HUD.
- **Security & SEO:** Strict CSP is enforced via `<meta http-equiv="Content-Security-Policy">` (for GitHub Pages compatibility) and full HTTP headers (`HSTS`, `frame-ancestors`, `Permissions-Policy`, `COOP`) in `vercel.json`. GitHub Pages ignores `vercel.json`. `404.html`, `robots.txt`, `sitemap.xml`, canonical URLs, and Open Graph metadata point to `https://jhonristh.github.io/Jargon/`.
- **Workbook Privacy Note:** `tools/Portfolio_Content.xlsx` is excluded from Vercel builds (`.vercelignore`), **not** `.gitignore`. Keep only public-safe drafts in `Portfolio_Content.xlsx` while this repository is public.
- **Dual View Mode (`Editorial | Datasheet`):** Toggle via the header control or query parameter (`?view=datasheet` / `?view=editorial`), persisted in `localStorage('jargon-view')`.
- **Styling & core UI (`style.css`, `app.js`):** Colors, dual-mode typography, instrument styles, print stylesheet, responsive menu (`Escape` / outside-click dismissal), category filters, scoped tab keyboard navigation, lightbox dialog (focus return + error fallback), `[data-print]`, and `[data-copy]` clipboard actions with failure feedback.
- Do not hand-edit text between `<!--NAME:START-->` and `<!--NAME:END-->` markers; the Excel build overwrites it.

## 5. Verification & Tests
Run all checks before committing or deploying (also automated in `.github/workflows/ci.yml`):

    python tools/verify_site.py
    python -m unittest discover -s tests -p "test_*.py" -v
    node --test tests/test_models.mjs
    python tools/build_content.py --dry-run

Google Fonts loads via `<link rel="preconnect">` + `<link rel="stylesheet">`; system fonts are the fallback offline.
