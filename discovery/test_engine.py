"""Synthetic, isolated regression tests. No test records enter the preview."""

import unittest, tempfile, datetime as dt
from unittest.mock import patch
import engine as e, service, scheduler


class Tests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        folder = patch.object(e, "ROOT", e.Path(tmp.name))
        folder.start()
        self.addCleanup(folder.stop)
        e.init()
        self.d = e.db()
        self.addCleanup(self.d.close)

    def test_categories(self):
        for category, learning, cert in [
            ("A", "completely free", "certification process is completely free"),
            ("B", "completely free", "Paid certificate"),
            ("C", "completely free", "no certificate is offered"),
            ("D", "free with financial aid", ""),
            ("E", "free until tomorrow", ""),
            ("F", "Free preview", ""),
            ("G", "free trial", ""),
            ("H", "completely free", ""),
            ("I", "no longer free", ""),
            ("H", "completely free", "No certificate is offered. Certification exam"),
        ]:
            self.assertEqual(e.classify(learning, cert), category)

    def test_host(self):
        for u in [
            "http://cs50.harvard.edu/",
            "https://huggingface.co.invalid/learn",
            "https://127.0.0.1/",
            "https://huggingface.co/learn/../a",
        ]:
            with self.assertRaises(ValueError):
                e.check(u)

    def test_scheduler(self):
        start = dt.datetime(2026, 1, 1, 0, 30, tzinfo=dt.timezone.utc)
        self.assertEqual(scheduler.tick(start), "disabled")
        self.assertEqual(scheduler.tick(start - dt.timedelta(minutes=1), True), "early")
        self.assertEqual(scheduler.tick(start, True), "due")
        self.d.execute("INSERT INTO settings VALUES('enabled','1')")
        self.d.commit()
        with patch.object(e, "fetch", side_effect=OSError("test offline")):
            self.assertEqual(scheduler.tick(start), "failed")
            self.assertEqual(service.history(self.d)[0]["failed"], 2)

    def test_data(self):
        c = dict(
            id="test",
            url="https://example.org",
            title="Fixture",
            category="A",
            freeCertificate=True,
            checked=e.NOW(),
        )

        def trial(*args, **kwargs):
            return e.run("full", e.HF)

        with patch.object(e, "fetch", return_value={"test": "Test"}), patch.object(
            e, "verify", return_value=c
        ) as mock:
            self.assertEqual(trial()["published"], 1)
            self.assertEqual(trial()["duplicates"], 1)
            self.assertEqual(len(service.catalogue(self.d)["courses"]), 1)
            before = service.catalogue(self.d)["last"]
            mock.side_effect = OSError("temporary error")
            self.assertEqual(trial()["status"], "failed")
            self.assertEqual(service.catalogue(self.d)["last"], before)
            self.assertEqual(len(service.catalogue(self.d)["courses"]), 1)
            mock.side_effect = None
            c.update(category="B", freeCertificate=False)
            self.assertEqual(trial()["updated"], 1)
            self.assertFalse(service.catalogue(self.d)["courses"][0]["freeCertificate"])
            c.update(category="I")
            self.assertEqual(trial()["removed"], 1)
            self.assertEqual(service.catalogue(self.d)["courses"], [])
            c.update(category="E", deadline="2020-01-01")
            self.assertEqual(trial()["expired"], 1)
            c.update(category="C")
            c.pop("deadline")
            trial()
            c["url"] = e.H + "/learn/test"
            trial()
            mock.side_effect = e.HTTPError(c["url"], 404, "Gone", {}, None)
            self.assertEqual(trial()["removed"], 1)
            self.assertEqual(service.catalogue(self.d)["courses"], [])

    def test_cache_forms(self):
        self.assertIn("x", e.index(e.CS, '<a href="https://cs50.harvard.edu/x">'))
        self.assertEqual(
            e.page("<title>CS50</title>" + " material " * 30)["title"], "CS50"
        )


if __name__ == "__main__":
    unittest.main()
