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
- **Interactive instruments (`instruments.js`):** Progressively enhances `#jan-os-console` (LEO pass & Doppler model on `index.html`), `#am-scope-widget` & `#am-pcb-layers` (`receiver.html`), `#tekken-packet-widget` (`tekken.html`), and `#relai-dedup-widget` (`relai.html`). All widgets fall back cleanly to static content without JavaScript.
- **Centerpiece 3D ASCII Spacecraft & Floating Scout:** `index.html` opens with an interactive 3D ASCII `CSM-JAN01` schematic (`initAsciiStarship()`), dynamic stage callouts, burn/explode controls, animated ASCII wave dividers, and a viewport-roaming ASCII scout (`#ascii-roamer` in `app.js`) controllable via `[FLIGHT: ACTIVE / DOCKED]` in the top HUD.
- **Dual View Mode (`Editorial | Datasheet`):** Toggle via the header control or query parameter (`?view=datasheet` / `?view=editorial`), persisted in `localStorage('jargon-view')`.
- **Styling & core UI (`style.css`, `app.js`):** Colors, dual-mode typography, print stylesheet, responsive menu, category filters, tab keyboard navigation, lightbox dialog, and `[data-copy]` clipboard actions.
- Do not hand-edit text between `<!--NAME:START-->` and `<!--NAME:END-->` markers; the Excel build overwrites it.

## 5. Verification
Run the site integrity check before committing or deploying:

    python tools/verify_site.py        (Windows: py tools/verify_site.py)

Google Fonts loads online; system fonts are the fallback offline.
