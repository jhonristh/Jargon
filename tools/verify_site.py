"""Verification script for the Jargon static portfolio site."""

from html.parser import HTMLParser
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
from urllib.parse import unquote

ROOT = Path(__file__).resolve().parent.parent

EXPECTED_PUBLIC_PAGES = 15
EXPECTED_TOTAL_HTML = 16  # 15 public pages + 404.html

EXPECTED_NAV_LINKS = [
    "index.html",
    "about.html",
    "projects.html",
    "skills.html",
    "dispatches.html",
    "journey.html",
    "credentials.html",
    "achievements.html",
    "contact.html",
    "resume.html",
]

CASE_STUDY_PAGES = [
    "busina.html",
    "receiver.html",
    "gabay.html",
    "relai.html",
    "tekken.html",
]

INSTRUMENT_MOUNTS = {
    "index.html": ["jan-os-console", "ascii-starship-stage", "ascii-ship-canvas"],
    "receiver.html": ["am-scope-widget", "am-pcb-layers"],
    "tekken.html": ["tekken-packet-widget"],
    "relai.html": ["relai-dedup-widget"],
}

EXPECTED_MODULE_IDS = {
    "js/console.js": ["jan-os-console"],
    "js/starship.js": ["ascii-starship-stage", "ascii-ship-canvas"],
    "js/am-scope.js": ["am-scope-widget", "am-pcb-layers"],
    "js/tekken-scope.js": ["tekken-packet-widget"],
    "js/relai-sim.js": ["relai-dedup-widget"],
}

HOMEPAGE_PAYLOAD_FILES = [
    "index.html",
    "style.css",
    "favicon.svg",
    "assets/images/portrait-96.webp",
    "js/utils.js",
    "app.js",
    "js/orbital-math.js",
    "js/console.js",
    "js/starship.js",
    "js/waves.js",
]

PAYLOAD_BUDGET_BYTES = 200_000
MIN_CASE_PROSE_CHARS = 800
THEMATIC_SVG_PAGES = (
    "busina.html",
    "receiver.html",
    "gabay.html",
    "relai.html",
    "tekken.html",
    "dispatches.html",
)
EXTERNAL_PREFIXES = ("http://", "https://", "mailto:", "tel:", "data:", "javascript:")
VOID_ELEMENTS = frozenset({
    "area", "base", "br", "col", "embed", "hr", "img", "input",
    "link", "meta", "param", "source", "track", "wbr",
})


class PageInspector(HTMLParser):
    """Lightweight HTML parser extracting links, metadata, IDs, nav, and .case prose."""

    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.refs: list[tuple[str, str]] = []
        self.script_srcs: list[str] = []
        self.nav_links: list[str] = []
        self.ids: set[str] = set()
        self.title_parts: list[str] = []
        self.meta_descriptions: list[str] = []
        self.theme_colors: list[str] = []
        self.has_csp: bool = False
        self.has_canonical: bool = False
        self.has_noindex: bool = False
        self.inline_events: list[str] = []
        self.inline_styles: int = 0
        self.case_prose_parts: list[str] = []
        self.case_svg_count: int = 0

        self._in_title = False
        self._in_nav = False
        self._stack: list[str] = []
        self._case_depths: list[int] = []
        self._ignored_text_depth = 0

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        tag_lower = tag.lower()
        attr_map = {k.lower(): (v or "") for k, v in attrs}

        if tag_lower not in VOID_ELEMENTS:
            self._stack.append(tag_lower)

        if "id" in attr_map and attr_map["id"]:
            self.ids.add(attr_map["id"])

        for k in attr_map:
            if k.startswith("on"):
                self.inline_events.append(f"<{tag_lower} {k}=...>")
            if k == "style":
                self.inline_styles += 1

        for attr_name in ("href", "src"):
            if attr_name in attr_map:
                self.refs.append((attr_name, attr_map[attr_name]))

        if tag_lower == "script" and "src" in attr_map:
            self.script_srcs.append(attr_map["src"])

        if tag_lower == "title":
            self._in_title = True

        if tag_lower == "link" and attr_map.get("rel", "").lower() == "canonical" and attr_map.get("href"):
            self.has_canonical = True

        if tag_lower == "meta":
            m_name = attr_map.get("name", "").lower()
            m_http = attr_map.get("http-equiv", "").lower()
            if m_name == "description":
                self.meta_descriptions.append(attr_map.get("content", "").strip())
            elif m_name == "theme-color":
                self.theme_colors.append(attr_map.get("content", "").strip().lower())
            elif m_name == "robots" and "noindex" in attr_map.get("content", "").lower():
                self.has_noindex = True
            elif m_http == "content-security-policy" and attr_map.get("content", "").strip():
                self.has_csp = True

        if tag_lower == "nav":
            self._in_nav = True

        if self._in_nav and tag_lower == "a" and "href" in attr_map:
            self.nav_links.append(attr_map["href"])

        classes = attr_map.get("class", "").split()
        if "case" in classes and tag_lower not in VOID_ELEMENTS:
            self._case_depths.append(len(self._stack))

        if self._case_depths and tag_lower == "svg":
            self.case_svg_count += 1

        if tag_lower in ("script", "style"):
            self._ignored_text_depth += 1

    def handle_endtag(self, tag: str) -> None:
        tag_lower = tag.lower()
        if tag_lower == "title":
            self._in_title = False
        if tag_lower == "nav":
            self._in_nav = False
        if tag_lower in ("script", "style") and self._ignored_text_depth > 0:
            self._ignored_text_depth -= 1

        if tag_lower not in VOID_ELEMENTS and tag_lower in self._stack:
            while self._stack:
                popped = self._stack.pop()
                if self._case_depths and len(self._stack) < self._case_depths[-1]:
                    self._case_depths.pop()
                if popped == tag_lower:
                    break

    def handle_data(self, data: str) -> None:
        if self._in_title:
            self.title_parts.append(data)
        if self._case_depths and self._ignored_text_depth == 0:
            self.case_prose_parts.append(data)


def parse_html(path: Path) -> PageInspector:
    """Parse an HTML file into a PageInspector."""
    inspector = PageInspector()
    inspector.feed(path.read_text(encoding="utf-8"))
    inspector.close()
    return inspector


def check_local_refs(html_path: Path, refs: list[tuple[str, str]]) -> None:
    """Ensure all href/src attributes have no leading slash and local targets exist."""
    for attr_name, raw_val in refs:
        val = raw_val.strip()
        assert val, f"{html_path.name}: empty {attr_name} attribute"
        assert not val.startswith("/"), (
            f"{html_path.name}: root-relative leading '/' in {attr_name}={val!r}"
        )
        if val.startswith("#") or val.lower().startswith(EXTERNAL_PREFIXES):
            continue

        rel_target = unquote(val.split("#", 1)[0].split("?", 1)[0])
        if not rel_target:
            continue
        resolved = (html_path.parent / rel_target).resolve()
        assert resolved.exists(), (
            f"{html_path.name}: missing {attr_name} target {val!r} -> {resolved}"
        )


def check_html_pages() -> list[Path]:
    """Verify all 16 HTML files: links, nav, titles, unique descriptions, CSP, theme-color, chrome parity."""
    html_files = sorted(ROOT.glob("*.html"))
    assert len(html_files) == EXPECTED_TOTAL_HTML, (
        f"Expected {EXPECTED_TOTAL_HTML} HTML files in {ROOT}, found {len(html_files)}: "
        f"{[p.name for p in html_files]}"
    )

    descriptions: dict[str, str] = {}
    parsed: dict[str, PageInspector] = {}
    headers: set[str] = set()
    footers: set[str] = set()

    for html_path in html_files:
        raw = html_path.read_text(encoding="utf-8")
        page = parse_html(html_path)
        parsed[html_path.name] = page

        check_local_refs(html_path, page.refs)

        assert page.nav_links == EXPECTED_NAV_LINKS, (
            f"{html_path.name}: <nav> links mismatch.\n"
            f"  Expected: {EXPECTED_NAV_LINKS}\n"
            f"  Actual:   {page.nav_links}"
        )

        h_match = re.search(r"<header>.*?</header>", raw, re.S)
        f_match = re.search(r"<footer>.*?</footer>", raw, re.S)
        assert h_match and f_match, f"{html_path.name}: missing <header> or <footer>"
        h_clean = re.sub(r"\s+", " ", re.sub(r'\s+aria-current="page"', "", h_match.group(0))).strip()
        f_clean = re.sub(r"\s+", " ", f_match.group(0)).strip()
        headers.add(re.sub(r">\s+<", "><", h_clean))
        footers.add(re.sub(r">\s+<", "><", f_clean))

        title = "".join(page.title_parts).strip()
        assert title, f"{html_path.name}: missing or empty <title>"

        assert len(page.meta_descriptions) == 1 and page.meta_descriptions[0], (
            f"{html_path.name}: expected exactly 1 non-empty <meta name='description'>, "
            f"got {page.meta_descriptions}"
        )
        desc = page.meta_descriptions[0]
        assert desc not in descriptions.values(), (
            f"{html_path.name}: duplicate <meta name='description'>: {desc!r}"
        )
        descriptions[html_path.name] = desc

        assert page.theme_colors == ["#07100d"], (
            f"{html_path.name}: expected theme-color #07100d, got {page.theme_colors}"
        )
        assert page.has_csp, f"{html_path.name}: missing Content-Security-Policy meta tag"
        assert not page.inline_events, f"{html_path.name}: inline event handlers forbidden: {page.inline_events}"
        assert page.inline_styles == 0, f"{html_path.name}: found {page.inline_styles} inline style= attribute(s)"

        if html_path.name == "404.html":
            assert page.has_noindex, "404.html: missing <meta name='robots' content='noindex'>"
        else:
            assert page.has_canonical, f"{html_path.name}: missing <link rel='canonical'>"

        for src in page.script_srcs:
            assert not src.strip().lower().startswith(("http://", "https://")), (
                f"{html_path.name}: external <script src={src!r}> is not allowed"
            )

    assert len(headers) == 1, f"Header mismatch across pages: found {len(headers)} variants"
    assert len(footers) == 1, f"Footer mismatch across pages: found {len(footers)} variants"

    for case_name in CASE_STUDY_PAGES:
        assert case_name in parsed, f"Missing case-study file: {case_name}"
        page = parsed[case_name]
        prose = re.sub(r"\s+", " ", "".join(page.case_prose_parts)).strip()
        assert len(prose) > MIN_CASE_PROSE_CHARS, (
            f"{case_name}: static .case prose length {len(prose)} <= {MIN_CASE_PROSE_CHARS}"
        )
        assert page.case_svg_count >= 1, f"{case_name}: expected at least 1 inline <svg> inside .case"
        for src in page.script_srcs:
            assert "cases.js" not in src, f"{case_name}: must not reference cases.js (found {src!r})"

    for page_name, mount_ids in INSTRUMENT_MOUNTS.items():
        page = parsed[page_name]
        for mount_id in mount_ids:
            assert mount_id in page.ids, f"{page_name}: missing instrument mount id={mount_id!r}"

    return html_files


def check_js_modules() -> None:
    """Verify split JS modules, zero innerHTML sinks, and node --check syntax validity."""
    for rel_path, expected_ids in EXPECTED_MODULE_IDS.items():
        text = (ROOT / rel_path).read_text(encoding="utf-8")
        queried_ids = set(re.findall(r"""document\.getElementById\(\s*['"]([^'"]+)['"]\s*\)""", text))
        for mount_id in expected_ids:
            assert mount_id in queried_ids, f"{rel_path}: missing document.getElementById({mount_id!r})"

    js_files = [ROOT / "app.js", ROOT / "cases.js"] + sorted((ROOT / "js").glob("*.js"))
    assert len(js_files) >= 8, f"Expected split JS modules in js/, found {len(js_files)}"
    for js_path in js_files:
        text = js_path.read_text(encoding="utf-8")
        assert "innerHTML" not in text, f"{js_path.relative_to(ROOT)}: innerHTML sink forbidden"
        assert "jargonthemechange" not in text, f"{js_path.relative_to(ROOT)}: dead jargonthemechange listener"
        proc = subprocess.run(
            ["node", "--check", str(js_path.relative_to(ROOT))],
            cwd=ROOT,
            capture_output=True,
            text=True,
            check=False,
        )
        assert proc.returncode == 0, (
            f"node --check {js_path.relative_to(ROOT)} failed:\n{proc.stdout}\n{proc.stderr}"
        )


def check_homepage_payload() -> None:
    """Ensure combined homepage bundle (including portrait & favicon) stays under 200 KB."""
    total_bytes = 0
    for rel in HOMEPAGE_PAYLOAD_FILES:
        file_path = ROOT / rel
        assert file_path.is_file(), f"Missing homepage payload file: {rel}"
        total_bytes += file_path.stat().st_size

    assert total_bytes < PAYLOAD_BUDGET_BYTES, (
        f"Homepage payload {total_bytes} bytes >= {PAYLOAD_BUDGET_BYTES} bytes"
    )


def check_green_theme() -> None:
    """Ensure the phosphor-green mission-log theme is intact and fonts are loaded via <link>."""
    css_text = (ROOT / "style.css").read_text(encoding="utf-8")
    app_text = (ROOT / "app.js").read_text(encoding="utf-8")

    assert "--bg: #07100d;" in css_text, "style.css: missing original phosphor --bg: #07100d"
    assert "--green: #8cf5b3;" in css_text, "style.css: missing original phosphor --green: #8cf5b3"
    assert "@import " not in css_text, "style.css: remove render-blocking @import (use HTML <link>)"
    assert ".theme-switcher" not in css_text, "style.css: temporary .theme-switcher CSS should be removed"
    assert "data-theme=" not in css_text, "style.css: multi-theme data-theme blocks should be removed"
    assert ".theme-switcher" not in app_text, "app.js: temporary .theme-switcher injection should be removed"
    assert "data-theme-btn" not in app_text, "app.js: multi-theme switcher buttons should be removed"


def check_thematic_svgs() -> None:
    """Ensure thematic schematic SVGs use var(--svg-bg) and no hardcoded #07100d backgrounds."""
    for page_name in THEMATIC_SVG_PAGES:
        html_text = (ROOT / page_name).read_text(encoding="utf-8")
        svgs = re.findall(r"<svg\b[^>]*>.*?</svg>", html_text, flags=re.I | re.S)
        assert svgs, f"{page_name}: expected at least 1 inline <svg>"
        for idx, svg_block in enumerate(svgs, start=1):
            assert "var(--svg-bg)" in svg_block, f"{page_name}: <svg> #{idx} must use var(--svg-bg)"
            assert "#07100d" not in svg_block.lower(), (
                f"{page_name}: <svg> #{idx} still contains hardcoded #07100d background"
            )


def check_roamer() -> None:
    """Ensure autonomous ASCII roamer hooks exist in app.js and style.css."""
    app_text = (ROOT / "app.js").read_text(encoding="utf-8")
    css_text = (ROOT / "style.css").read_text(encoding="utf-8")
    assert "ascii-roamer" in app_text, "app.js: missing ascii-roamer"
    assert ".ascii-roamer" in css_text, "style.css: missing .ascii-roamer"


def check_seo_and_privacy() -> None:
    """Ensure privacy ignores, robots.txt, sitemap.xml, and vercel.json headers exist."""
    required_entries = ("assets/certificates/*.pdf", "tmp/")
    for ignore_name in (".gitignore", ".vercelignore"):
        ignore_path = ROOT / ignore_name
        assert ignore_path.is_file(), f"Missing {ignore_name}"
        lines = {line.strip() for line in ignore_path.read_text(encoding="utf-8").splitlines()}
        for entry in required_entries:
            assert entry in lines, f"{ignore_name}: missing required entry {entry!r}"

    robots = (ROOT / "robots.txt").read_text(encoding="utf-8")
    assert "sitemap.xml" in robots, "robots.txt: missing sitemap reference"

    sitemap = (ROOT / "sitemap.xml").read_text(encoding="utf-8")
    locs = re.findall(r"<loc>(.*?)</loc>", sitemap)
    assert len(locs) == EXPECTED_PUBLIC_PAGES, f"sitemap.xml: expected {EXPECTED_PUBLIC_PAGES} URLs, got {len(locs)}"

    vercel_cfg = json.loads((ROOT / "vercel.json").read_text(encoding="utf-8"))
    header_keys = {h["key"] for rule in vercel_cfg.get("headers", []) for h in rule.get("headers", [])}
    for req in ("Content-Security-Policy", "Strict-Transport-Security", "Permissions-Policy", "Cross-Origin-Opener-Policy"):
        assert req in header_keys, f"vercel.json: missing security header {req}"


def find_hallmark_sloplint() -> Path | None:
    """Locate Hallmark sloplint.mjs from env var or standard global skill paths."""
    env_path = os.environ.get("HALLMARK_SLOPLINT")
    candidates = [Path(env_path)] if env_path else []
    home = Path.home()
    candidates.extend([
        home / ".agents" / "skills" / "hallmark" / "scripts" / "sloplint.mjs",
        home / ".claude" / "skills" / "hallmark" / "scripts" / "sloplint.mjs",
    ])
    for candidate in candidates:
        if candidate.is_file():
            return candidate
    return None


def check_hallmark_sloplint() -> None:
    """Run Hallmark anti-slop static gate check across deployed HTML pages and style.css."""
    sloplint = find_hallmark_sloplint()
    node = shutil.which("node")
    if not sloplint or not node:
        msg = "Hallmark sloplint.mjs or node not found; skipping anti-slop gate"
        if os.environ.get("HALLMARK_REQUIRED") == "1":
            raise AssertionError(msg)
        print(f"[warn] {msg}")
        return

    targets = [p.name for p in sorted(ROOT.glob("*.html"))] + ["style.css"]
    proc = subprocess.run(
        [node, str(sloplint), *targets, "--genre", "atmospheric", "--json"],
        cwd=ROOT,
        capture_output=True,
        text=True,
        check=False,
    )
    assert proc.stdout.strip(), (
        f"Hallmark sloplint produced no JSON output (exit {proc.returncode}): {proc.stderr}"
    )
    data = json.loads(proc.stdout)
    summary = data.get("summary", {})
    fails = summary.get("fails", 0)
    reflex = summary.get("reflex", 0)
    rejected = summary.get("rejected", 0)
    if fails or reflex or rejected:
        offending = [
            f"  {f.get('file')}:{f.get('line')} [{f.get('grade')} {f.get('gate')}] {f.get('evidence')}"
            for f in data.get("findings", [])
            if f.get("grade") in ("FAIL", "REFLEX", "WAIVER")
        ][:10]
        raise AssertionError(
            f"Hallmark sloplint failed: {fails} FAIL, {reflex} REFLEX, {rejected} REJECTED\n"
            + "\n".join(offending)
        )


def main() -> int:
    """Run all site verification checks."""
    check_html_pages()
    check_js_modules()
    check_homepage_payload()
    check_green_theme()
    check_thematic_svgs()
    check_roamer()
    check_seo_and_privacy()
    check_hallmark_sloplint()
    print("ALL CHECKS PASSED")
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except AssertionError as exc:
        print(f"VERIFICATION FAILED: {exc}", file=sys.stderr)
        sys.exit(1)
