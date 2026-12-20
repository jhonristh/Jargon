#!/usr/bin/env python3
"""Update the portfolio from tools/Portfolio_Content.xlsx.

Usage (from the folder that contains index.html):
    pip install openpyxl          # one time
    python tools/build_content.py # Windows: py tools/build_content.py
    python tools/build_content.py --dry-run

It rewrites the blocks between <!--NAME:START--> and <!--NAME:END--> in
achievements.html, journey.html, credentials.html and contact.html.
A row is published only when  Show on site = Yes  AND  Status = Verified.
Rows with Status = EXAMPLE or Draft are never published.
"""
import argparse
import html
import os
import re
import sys
import tempfile
from pathlib import Path
from urllib.parse import quote, urlsplit

try:
    from openpyxl import load_workbook
except ImportError:
    load_workbook = None

try:
    from PIL import Image
except ImportError:
    Image = None

TOOLS = Path(__file__).resolve().parent
ROOT = TOOLS.parent
XLSX = TOOLS / "Portfolio_Content.xlsx"
IMAGES = {".png", ".jpg", ".jpeg", ".webp", ".gif"}
CTRL_CHARS_RE = re.compile(r"[\x00-\x1f\x7f]")
EMAIL_RE = re.compile(r"[^@\s]+@[^@\s]+\.[^@\s]+")
DOMAIN_RE = re.compile(r"^[\w.-]+\.[a-z]{2,}(/.*)?$", re.I)

REQUIRED_SCHEMA = {
    "Awards": {"Status", "Show on site", "Title"},
    "Journey": {"Status", "Show on site", "Title"},
    "Seminars": {"Status", "Show on site", "Title"},
    "Certificates": {"Status", "Show on site", "Title"},
    "Contact": {"Status", "Show on site", "Label", "URL or email"},
}


def esc(v):
    if v is None:
        return ""
    text = str(v).strip()
    text = re.sub(r"\s*\u2014\s*", ", ", text)
    text = re.sub(r"\s*\u2013\s*", "-", text)
    return html.escape(text, quote=True)


def validate_sheet_schema(wb):
    """Fail loudly if required workbook sheets or header columns are missing."""
    missing_sheets = [s for s in REQUIRED_SCHEMA if s not in wb.sheetnames]
    if missing_sheets:
        raise ValueError(f"Missing required sheet(s): {', '.join(missing_sheets)}")
    for sheet_name, req_cols in REQUIRED_SCHEMA.items():
        ws = wb[sheet_name]
        heads = {str(c.value).strip() for c in ws[4] if c.value is not None} if ws.max_row >= 4 else set()
        missing_cols = sorted(req_cols - heads)
        if missing_cols:
            raise ValueError(f"Sheet '{sheet_name}' missing required column(s): {', '.join(missing_cols)}")


def read_sheet(wb, name):
    """Header is row 4; data starts at row 5. Returns published rows as dicts."""
    ws = wb[name]
    heads = [str(c.value).strip() if c.value else "" for c in ws[4]]
    out = []
    for r in ws.iter_rows(min_row=5, values_only=True):
        d = {h: (v if v is not None and str(v).strip() != "" else None) for h, v in zip(heads, r) if h}
        if not any(d.values()):
            continue
        status = str(d.get("Status") or "").strip().lower()
        show = str(d.get("Show on site") or "").strip().lower()
        if status != "verified" or show != "yes":
            continue
        out.append(d)
    return out


def _resolve_asset(folder, name, root=None):
    """Validate and resolve a file inside assets/<folder>/, blocking path traversal."""
    if not name:
        return None, None
    raw = str(name).strip()
    if not raw or CTRL_CHARS_RE.search(raw) or "\\" in raw or raw.startswith("/"):
        print(f"  ! Invalid asset path rejected: {raw!r}")
        return None, None
    repo_root = Path(root) if root is not None else ROOT
    base_dir = (repo_root / "assets" / folder).resolve()
    candidate = (base_dir / raw).resolve()
    try:
        rel_to_base = candidate.relative_to(base_dir)
    except ValueError:
        print(f"  ! Path traversal rejected: {raw!r}")
        return None, None
    if not candidate.is_file():
        print(f"  ! File not found, link skipped: assets/{folder}/{raw}")
        return None, None
    rel_url = f"assets/{folder}/{rel_to_base.as_posix()}"
    return quote(rel_url, safe="/"), candidate


def local_file(folder, name, root=None):
    """Return a site-relative URL if the file exists inside assets/<folder>/, else None."""
    rel_url, _ = _resolve_asset(folder, name, root=root)
    return rel_url


def image_dims_attr(path):
    """Return intrinsic width/height HTML attributes for an image when Pillow is installed."""
    if Image is None or path is None:
        return ""
    try:
        with Image.open(path) as im:
            w, h = im.size
        return f' width="{w}" height="{h}"'
    except OSError:
        return ""


def safe_url(v):
    """Allow only https:// and mailto: URLs; reject control chars and insecure http://."""
    if v is None:
        return None
    s = str(v).strip()
    if not s or CTRL_CHARS_RE.search(s):
        return None
    lower = s.lower()
    if lower.startswith("mailto:"):
        addr = s[7:].strip()
        return "mailto:" + addr if EMAIL_RE.fullmatch(addr) else None
    if EMAIL_RE.fullmatch(s):
        return "mailto:" + s
    if lower.startswith("https://"):
        parts = urlsplit(s)
        return s if parts.scheme == "https" and parts.netloc else None
    if lower.startswith("http://"):
        print(f"  ! Insecure http:// URL rejected (use https://): {s!r}")
        return None
    if DOMAIN_RE.match(s):
        candidate = "https://" + s
        parts = urlsplit(candidate)
        return candidate if parts.netloc else None
    return None


def empty(label, title, text, small, extra=""):
    lab = f"<span>{label}</span>" if label else ""
    return f'<div class="empty">{lab}<h2>{title}</h2><p>{text}</p>{small}{extra}</div>'


def row(left, title_html, body_html):
    left_str = str(left).strip() if left is not None else ""
    if left_str.isalpha() and left_str.isupper() and len(left_str) > 4:
        left_str = left_str.capitalize()
    return f'<div class="row"><span>{esc(left_str)}</span><h2>{title_html}</h2><div>{body_html}</div></div>'


def build_awards(wb):
    items = []
    for d in read_sheet(wb, "Awards"):
        if not d.get("Title"):
            continue
        body = f"<p>{esc(d.get('Description'))}</p>" if d.get("Description") else ""
        meta = []
        if d.get("Organization / Event"):
            meta.append(esc(d["Organization / Event"]))
        if d.get("Level"):
            meta.append(esc(d["Level"]))
        if d.get("My Role"):
            meta.append("My contribution: " + esc(d["My Role"]))
        if meta:
            body += f"<p><small>{', '.join(meta)}</small></p>"
        proof = local_file("documents", d.get("Proof file"))
        if proof:
            body += f'<a class="inline" href="{proof}">View proof</a>'
        items.append(row(d.get("Date / Year") or "", esc(d["Title"]), body))
    print(f"  Awards published: {len(items)}")
    return "".join(items) or empty("", "Milestones will appear here.", "Awards and recognition are being documented.", "")


def build_journey(wb):
    items = []
    for d in read_sheet(wb, "Journey"):
        if d.get("Title"):
            items.append(row(d.get("Period") or "", esc(d["Title"]), f"<p>{esc(d.get('Description'))}</p>"))
    print(f"  Journey published: {len(items)}")
    return "".join(items) or empty("", "Milestones will appear here.", "The journey is being documented.", "")


def build_seminars(wb):
    items = []
    first_image = True
    for d in read_sheet(wb, "Seminars"):
        if not d.get("Title"):
            continue
        meta = ", ".join(esc(d[k]) for k in ("Organizer", "Format", "Participation") if d.get(k))
        body = f"<p><small>{meta}</small></p>" if meta else ""
        if d.get("Takeaway"):
            body += f"<p>{esc(d['Takeaway'])}</p>"
        if d.get("Topics"):
            tags = "".join(f"<span>{esc(t)}</span>" for t in str(d["Topics"]).split(",") if t.strip())
            body += f'<div class="tags">{tags}</div>'
        certificate_name = d.get("Certificate file (optional)")
        preview = None
        preview_path = None
        if certificate_name:
            preview_name = Path(str(certificate_name)).with_suffix(".webp").name
            preview, preview_path = _resolve_asset("certificate-previews", preview_name)
        if preview:
            img_attr = 'fetchpriority="high"' if first_image else 'loading="lazy"'
            first_image = False
            dims = image_dims_attr(preview_path)
            body += (
                f'<img class="thumb" {img_attr}{dims} src="{preview}" '
                f'alt="Public preview for {esc(d["Title"])}">'
                '<p><small>Public preview. Original document is not published.</small></p>'
            )
        items.append(row(d.get("Date") or "", esc(d["Title"]), body))
    print(f"  Seminars published: {len(items)}")
    return "".join(items) or empty(
        "Seminars and workshops", "More learning to document.",
        "Attendance records and reflections will appear here, including the event, organizer, date, and key takeaways.",
        "<small>The collection is being prepared.</small>")


def build_certs(wb):
    items = []
    first_image = True
    for d in read_sheet(wb, "Certificates"):
        if not d.get("Title"):
            continue
        meta = ", ".join(esc(d[k]) for k in ("Issuer", "Type") if d.get(k))
        body = f"<p><small>{meta}</small></p>" if meta else ""
        f, f_path = _resolve_asset("certificates", d.get("File name"))
        links = ""
        if f:
            if Path(f).suffix.lower() in IMAGES:
                img_attr = 'fetchpriority="high"' if first_image else 'loading="lazy"'
                first_image = False
                dims = image_dims_attr(f_path)
                body += f'<a href="{f}"><img class="thumb" {img_attr}{dims} src="{f}" alt="Certificate: {esc(d["Title"])}"></a>'
            links += f'<a class="inline" href="{f}">Open document</a>'
        v = safe_url(d["Verification URL"]) if d.get("Verification URL") else None
        if v:
            links += f'<a class="inline" href="{esc(v)}" rel="noopener">Verify</a>'
        if links:
            body += f"<p>{links}</p>"
        items.append(row(d.get("Date issued") or "", esc(d["Title"]), body))
    print(f"  Certificates published: {len(items)}")
    return "".join(items) or empty(
        "Certificate archive", "Milestones, documented.",
        "Certificates of attendance, completion, and recognition will be displayed here with their issuer and date.",
        "<small>Certificate files have not yet been added.</small>")


def build_contact(wb):
    items = []
    for d in read_sheet(wb, "Contact"):
        url = safe_url(d["URL or email"]) if d.get("URL or email") else None
        if not (d.get("Label") and url):
            continue
        shown = esc(str(d["URL or email"]).replace("mailto:", ""))
        body = f"<p>{esc(d.get('Note'))}</p>" if d.get("Note") else ""
        items.append(row(d["Label"], f'<a href="{esc(url)}" rel="noopener">{shown}</a>', body))
    print(f"  Contact links published: {len(items)}")
    if items:
        return "".join(items)
    return empty("", "Let’s connect.", "Professional contact details and profile links will be added here soon.", "",
                 '<a class="button" href="projects.html">Explore my work</a>')


def inject(page, name, content, root=None, dry_run=False):
    """Replace content between single <!--NAME:START--> and <!--NAME:END--> markers atomically."""
    repo_root = Path(root) if root is not None else ROOT
    path = repo_root / page
    text = path.read_text(encoding="utf-8")
    start_marker = f"<!--{name}:START-->"
    end_marker = f"<!--{name}:END-->"
    if text.count(start_marker) != 1 or text.count(end_marker) != 1:
        raise ValueError(f"Expected exactly 1 pair of {start_marker}/{end_marker} markers in {page}")
    pat = re.compile(rf"({re.escape(start_marker)}).*?({re.escape(end_marker)})", re.S)
    updated = pat.sub(lambda m: m.group(1) + content + m.group(2), text, count=1)
    if updated == text or dry_run:
        if dry_run:
            status = "would update" if updated != text else "unchanged"
            print(f"  [dry-run] {page} ({name}): {status}")
        return updated != text
    fd, tmp_name = tempfile.mkstemp(dir=path.parent, prefix=f".{path.name}.", suffix=".tmp")
    try:
        with os.fdopen(fd, "w", encoding="utf-8", newline="\n") as handle:
            handle.write(updated)
        os.replace(tmp_name, path)
    except Exception:
        if os.path.exists(tmp_name):
            os.unlink(tmp_name)
        raise
    return True


def main(argv=None):
    parser = argparse.ArgumentParser(description="Build portfolio sections from Excel workbook.")
    parser.add_argument("--dry-run", action="store_true", help="Validate and report changes without writing files.")
    args = parser.parse_args(argv)

    if load_workbook is None:
        sys.exit("openpyxl is missing. Run:  pip install openpyxl")
    if not XLSX.is_file():
        sys.exit(f"Not found: {XLSX}")
    wb = load_workbook(XLSX, data_only=True)
    validate_sheet_schema(wb)
    print("Reading", XLSX.name)
    inject("achievements.html", "AWARDS", build_awards(wb), dry_run=args.dry_run)
    inject("journey.html", "JOURNEY", build_journey(wb), dry_run=args.dry_run)
    inject("credentials.html", "SEMINARS", build_seminars(wb), dry_run=args.dry_run)
    inject("credentials.html", "CERTS", build_certs(wb), dry_run=args.dry_run)
    inject("contact.html", "CONTACT", build_contact(wb), dry_run=args.dry_run)
    if args.dry_run:
        print("Dry run complete. No files were modified.")
    else:
        print("Done. Open index.html through a local server to preview.")


if __name__ == "__main__":
    main()
