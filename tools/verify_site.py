"""Verification script for the Jargon static portfolio site."""

from html.parser import HTMLParser
from pathlib import Path
import re
import subprocess
import sys
from urllib.parse import unquote

ROOT = Path(__file__).resolve().parent.parent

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

EXPECTED_MOUNT_IDS = [
    "jan-os-console",
    "ascii-starship-stage",
    "ascii-ship-canvas",
    "am-scope-widget",
    "am-pcb-layers",
    "tekken-packet-widget",
    "relai-dedup-widget",
]

HOMEPAGE_PAYLOAD_FILES = [
    "index.html",
    "style.css",
    "app.js",
    "instruments.js",
]

PAYLOAD_BUDGET_BYTES = 250_000
MIN_CASE_PROSE_CHARS = 800
THEMATIC_SVG_PAGES = (
    "busina.html",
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

        for attr_name in ("href", "src"):
            if attr_name in attr_map:
                self.refs.append((attr_name, attr_map[attr_name]))

        if tag_lower == "script" and "src" in attr_map:
            self.script_srcs.append(attr_map["src"])

        if tag_lower == "title":
            self._in_title = True

        if tag_lower == "meta" and attr_map.get("name", "").lower() == "description":
            self.meta_descriptions.append(attr_map.get("content", "").strip())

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
    """Verify all 15 HTML files: links, nav, titles, unique descriptions, case studies, mounts."""
    html_files = sorted(ROOT.glob("*.html"))
    assert len(html_files) == 15, (
        f"Expected 15 HTML files in {ROOT}, found {len(html_files)}: "
        f"{[p.name for p in html_files]}"
    )

    descriptions: dict[str, str] = {}
    parsed: dict[str, PageInspector] = {}

    for html_path in html_files:
        page = parse_html(html_path)
        parsed[html_path.name] = page

        check_local_refs(html_path, page.refs)

        assert page.nav_links == EXPECTED_NAV_LINKS, (
            f"{html_path.name}: <nav> links mismatch.\n"
            f"  Expected: {EXPECTED_NAV_LINKS}\n"
            f"  Actual:   {page.nav_links}"
        )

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

        for src in page.script_srcs:
            assert not src.strip().lower().startswith(("http://", "https://")), (
                f"{html_path.name}: external <script src={src!r}> is not allowed"
            )

    for case_name in CASE_STUDY_PAGES:
        assert case_name in parsed, f"Missing case-study file: {case_name}"
        page = parsed[case_name]
        prose = re.sub(r"\s+", " ", "".join(page.case_prose_parts)).strip()
        assert len(prose) > MIN_CASE_PROSE_CHARS, (
            f"{case_name}: static .case prose length {len(prose)} <= {MIN_CASE_PROSE_CHARS}"
        )
        assert page.case_svg_count >= 1, (
            f"{case_name}: expected at least 1 inline <svg> inside .case"
        )
        for src in page.script_srcs:
            assert "cases.js" not in src, (
                f"{case_name}: must not reference cases.js (found {src!r})"
            )

    for page_name, mount_ids in INSTRUMENT_MOUNTS.items():
        assert page_name in parsed, f"Missing instrument host page: {page_name}"
        page = parsed[page_name]
        for mount_id in mount_ids:
            assert mount_id in page.ids, (
                f"{page_name}: missing instrument mount id={mount_id!r}"
            )

    return html_files


def check_instruments_js() -> None:
    """Verify instruments.js queries the exact expected mount IDs and JS files pass node --check."""
    instruments_text = (ROOT / "instruments.js").read_text(encoding="utf-8")
    queried_ids = set(
        re.findall(r"""document\.getElementById\(\s*['"]([^'"]+)['"]\s*\)""", instruments_text)
    )
    for mount_id in EXPECTED_MOUNT_IDS:
        assert mount_id in queried_ids, (
            f"instruments.js: missing document.getElementById({mount_id!r})"
        )

    for js_file in ("app.js", "instruments.js"):
        proc = subprocess.run(
            ["node", "--check", js_file],
            cwd=ROOT,
            capture_output=True,
            text=True,
            check=False,
        )
        assert proc.returncode == 0, (
            f"node --check {js_file} failed (exit {proc.returncode}):\n"
            f"{proc.stdout}\n{proc.stderr}"
        )


def check_homepage_payload() -> None:
    """Ensure combined homepage bundle stays under 250 KB."""
    total_bytes = 0
    for rel in HOMEPAGE_PAYLOAD_FILES:
        file_path = ROOT / rel
        assert file_path.is_file(), f"Missing homepage payload file: {rel}"
        total_bytes += file_path.stat().st_size

    assert total_bytes < PAYLOAD_BUDGET_BYTES, (
        f"Homepage payload {total_bytes} bytes >= {PAYLOAD_BUDGET_BYTES} bytes"
    )


def check_green_theme() -> None:
    """Ensure the phosphor-green mission-log theme is restored and no multi-theme switcher remains."""
    css_text = (ROOT / "style.css").read_text(encoding="utf-8")
    app_text = (ROOT / "app.js").read_text(encoding="utf-8")

    assert "--bg: #07100d;" in css_text, "style.css: missing original phosphor --bg: #07100d"
    assert "--green: #8cf5b3;" in css_text, "style.css: missing original phosphor --green: #8cf5b3"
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
            assert "var(--svg-bg)" in svg_block, (
                f"{page_name}: <svg> #{idx} must use var(--svg-bg)"
            )
            assert "#07100d" not in svg_block.lower(), (
                f"{page_name}: <svg> #{idx} still contains hardcoded #07100d background"
            )


def check_roamer() -> None:
    """Ensure autonomous ASCII roamer hooks exist in app.js and style.css."""
    app_text = (ROOT / "app.js").read_text(encoding="utf-8")
    css_text = (ROOT / "style.css").read_text(encoding="utf-8")
    assert "ascii-roamer" in app_text, "app.js: missing ascii-roamer"
    assert ".ascii-roamer" in css_text, "style.css: missing .ascii-roamer"


def check_privacy_ignores() -> None:
    """Ensure .gitignore and .vercelignore exclude certificate PDFs and tmp/."""
    required_entries = ("assets/certificates/*.pdf", "tmp/")
    for ignore_name in (".gitignore", ".vercelignore"):
        ignore_path = ROOT / ignore_name
        assert ignore_path.is_file(), f"Missing {ignore_name}"
        lines = {line.strip() for line in ignore_path.read_text(encoding="utf-8").splitlines()}
        for entry in required_entries:
            assert entry in lines, f"{ignore_name}: missing required entry {entry!r}"


def main() -> int:
    """Run all site verification checks."""
    check_html_pages()
    check_instruments_js()
    check_homepage_payload()
    check_green_theme()
    check_thematic_svgs()
    check_roamer()
    check_privacy_ignores()
    print("ALL CHECKS PASSED")
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except AssertionError as exc:
        print(f"VERIFICATION FAILED: {exc}", file=sys.stderr)
        sys.exit(1)
