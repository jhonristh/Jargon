import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import MagicMock

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "tools"))
import build_content  # noqa: E402


class TestBuildContentSecurity(unittest.TestCase):
    def test_esc_normalizes_dashes_and_escapes_html(self):
        self.assertEqual(build_content.esc("A \u2014 B \u2013 C <x> \"q\""), "A, B-C &lt;x&gt; &quot;q&quot;")
        self.assertEqual(build_content.esc(None), "")

    def test_local_file_blocks_path_traversal(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            safe_dir = root / "assets" / "documents"
            safe_dir.mkdir(parents=True)
            (safe_dir / "proof.pdf").write_bytes(b"%PDF-1.4")
            (root / "secret.txt").write_text("nope", encoding="utf-8")

            self.assertEqual(build_content.local_file("documents", "proof.pdf", root=root), "assets/documents/proof.pdf")
            self.assertIsNone(build_content.local_file("documents", "../../secret.txt", root=root))
            self.assertIsNone(build_content.local_file("documents", "..\\..\\secret.txt", root=root))
            self.assertIsNone(build_content.local_file("documents", "/etc/passwd", root=root))
            self.assertIsNone(build_content.local_file("documents", "missing.pdf", root=root))
            self.assertIsNone(build_content.local_file("documents", "proof.pdf\nfoo", root=root))

    def test_safe_url_allows_https_and_mailto_only(self):
        self.assertEqual(build_content.safe_url("https://github.com/jhonristh"), "https://github.com/jhonristh")
        self.assertEqual(build_content.safe_url("example.com/path"), "https://example.com/path")
        self.assertEqual(build_content.safe_url("user@example.com"), "mailto:user@example.com")
        self.assertEqual(build_content.safe_url("mailto:user@example.com"), "mailto:user@example.com")
        self.assertIsNone(build_content.safe_url("http://example.com"))
        self.assertIsNone(build_content.safe_url("javascript:alert(1)"))
        self.assertIsNone(build_content.safe_url("data:text/html,<script>"))
        self.assertIsNone(build_content.safe_url("https://example.com\r\nInjected"))

    def test_inject_atomic_dry_run_and_marker_checks(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            page = root / "test.html"
            page.write_text("before<!--X:START-->old<!--X:END-->after", encoding="utf-8")

            changed = build_content.inject("test.html", "X", "new", root=root, dry_run=True)
            self.assertTrue(changed)
            self.assertIn("old", page.read_text(encoding="utf-8"))

            changed = build_content.inject("test.html", "X", "new", root=root, dry_run=False)
            self.assertTrue(changed)
            self.assertEqual(page.read_text(encoding="utf-8"), "before<!--X:START-->new<!--X:END-->after")

            with self.assertRaises(ValueError):
                build_content.inject("test.html", "MISSING", "x", root=root)

            page.write_text("<!--X:START-->a<!--X:END--><!--X:START-->b<!--X:END-->", encoding="utf-8")
            with self.assertRaises(ValueError):
                build_content.inject("test.html", "X", "c", root=root)

    def test_validate_sheet_schema_reports_missing(self):
        wb = MagicMock()
        wb.sheetnames = ["Awards"]
        with self.assertRaises(ValueError) as ctx:
            build_content.validate_sheet_schema(wb)
        self.assertIn("Missing required sheet", str(ctx.exception))


if __name__ == "__main__":
    unittest.main()
