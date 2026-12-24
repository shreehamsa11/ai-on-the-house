from engine import *
import secrets, threading, sys, hmac, collections
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from functools import partial


def history(d):
    return [
        json.loads(row[0])
        for row in d.execute(
            "select report from runs where report is not null order by id desc limit 60"
        )
    ]


def catalogue(d):
    successful = d.execute(
        "SELECT finished FROM runs WHERE json_extract(report,'$.status')='success' order by id desc limit 1"
    ).fetchone()
    last = d.execute("SELECT report FROM runs ORDER BY id DESC LIMIT 1").fetchone()
    items = []
    today = dt.datetime.now(dt.timezone(dt.timedelta(hours=5, minutes=30))).date()
    stale = (dt.datetime.now(dt.timezone.utc) - dt.timedelta(days=7)).isoformat()
    for row in d.execute(
        "SELECT record,first_seen FROM courses WHERE state='published' order by first_seen desc,id"
    ):
        obj = json.loads(row[0])
        if obj["checked"] < stale or obj["category"] not in ("A", "B", "C"):
            continue
        obj["first"] = row[1]
        obj["newToday"] = (
            dt.datetime.fromisoformat(row[1])
            .astimezone(dt.timezone(dt.timedelta(hours=5, minutes=30)))
            .date()
            == today
        )
        items.append(obj)
    return dict(
        courses=items,
        last=successful[0] if successful else None,
        status=(
            "running"
            if last and not last[0]
            else json.loads(last[0])["status"] if last else "never"
        ),
        providers=[
            dict(name=s["name"], url=s["catalogue"], last=s.get("lastSuccess"))
            for s in source_list(d)
            if s["name"] in INDEX
        ],
    )


def owner(d):
    return dict(
        sources=source_list(d),
        reports=history(d),
        records=[
            dict(**json.loads(r["record"]), state=r["state"], first=r["first_seen"])
            for r in d.execute("select * from courses order by state desc,id")
        ],
        changes=[
            dict(r)
            for r in d.execute(
                "select run,id,event,previous,current from history order by run desc limit 100"
            )
        ],
        leads=[dict(l) for l in d.execute("select * from leads")],
        search=bool(os.getenv("BRAVE_SEARCH_API_KEY")),
    )


class NoRedirect(web.HTTPRedirectHandler):
    def redirect_request(self, *args):
        raise ValueError("Search redirect refused")


def leads(d):
    key = os.getenv("BRAVE_SEARCH_API_KEY")
    if not key:
        raise ValueError("No search API key configured")
    queries = (BASE / "queries.txt").read_text().strip().splitlines()
    now = dt.date.today()
    query = queries[now.toordinal() % len(queries)] + " " + now.strftime("%B %Y")
    url = "https://api.search.brave.com/res/v1/web/search?" + parse.urlencode(
        dict(q=query, freshness="pm", count=10)
    )
    with web.build_opener(NoRedirect).open(
        web.Request(
            url, headers={"X-Subscription-Token": key, "Accept": "application/json"}
        ),
        timeout=12,
    ) as response:
        for item in json.load(response).get("web", {}).get("results", []):
            link = item.get("url", "")
            if re.match("^https://[a-zA-Z0-9.-]+/", link):
                d.execute(
                    "INSERT OR IGNORE INTO leads VALUES(?,?,?)",
                    (link[:512], query, NOW()),
                )


def change(d, a):
    op = a["op"]
    if op == "search":
        return leads(d)
    if op == "source":
        n = a["name"].strip()[:150]
        if not n:
            raise ValueError("Missing source name")
        row = d.execute("select settings from sources where name=?", (n,)).fetchone()
        s = (
            json.loads(row[0])
            if row
            else dict(
                name=n, status="Requires manual review", group="Owner", enabled=False
            )
        )
        if n in INDEX:
            s["enabled"] = bool(a["enabled"])
        else:
            candidate = a.get("candidate", "")
            if not re.fullmatch(r"https://[\w.-]+/[\w./-]*", candidate):
                raise ValueError("Enter a complete HTTPS path")
            s["candidate"] = candidate
        d.execute("REPLACE INTO sources VALUES(?,?)", (n, json.dumps(s)))
    elif op in ("hide", "restore"):
        d.execute(
            "update courses set state=? where id=? AND state=? AND json_extract(record,'$.category') IN ('A','B','C')",
            (
                "hidden" if op == "hide" else "published",
                a["id"],
                "published" if op == "hide" else "hidden",
            ),
        )
    else:
        raise ValueError("Unknown operation")


mutex = threading.Lock()
attempts = collections.deque()
lastJob = 0


def worker(mode, only):
    try:
        run(mode, only)
    except Exception as exc:
        with closing(db()) as d, d:
            d.execute(
                "update runs set report=?,finished=? where finished is null",
                (json.dumps(dict(status="failed", error=type(exc).__name__)), NOW()),
            )
    finally:
        mutex.release()


class Handler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "no-referrer")
        super().end_headers()

    def json(self, data, status=200):
        body = json.dumps(data).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path == "/api/catalogue":
            with closing(db()) as d:
                return self.json(catalogue(d))
        if self.path.startswith("/api/"):
            return self.json({}, 404)
        return super().do_GET()

    def do_POST(self):
        global lastJob
        if (
            self.path != "/api/discovery"
            or self.headers.get_content_type() != "application/json"
        ):
            return self.json({}, 404)
        now = time.monotonic()
        while attempts and attempts[0] < now - 60:
            attempts.popleft()
        if len(attempts) >= 12:
            return self.json(dict(error="Try again in one minute"), 429)
        if not hmac.compare_digest(self.headers.get("X-Scout-Key", "").encode(), TOKEN):
            attempts.append(now)
            return self.json(dict(error="Enter the private preview key"), 401)
        try:
            size = int(self.headers.get("Content-Length", "0"))
            if not 0 < size <= 4096:
                raise ValueError()
            a = json.loads(self.rfile.read(size))
            op = a["op"]
            with closing(db()) as d:
                if op in ("full", "deep", "retry"):
                    if a.get("only") and a["only"] not in INDEX:
                        raise ValueError()
                    if now - lastJob < 60 or not mutex.acquire(False):
                        return self.json(
                            dict(
                                error="A scan is active or was started within the last minute."
                            ),
                            429,
                        )
                    lastJob = now
                    threading.Thread(
                        target=worker, args=(op, a.get("only", "")), daemon=True
                    ).start()
                elif op != "view":
                    if not mutex.acquire(False):
                        raise ValueError("Scan running")
                    try:
                        with d:
                            change(d, a)
                    finally:
                        mutex.release()
                return self.json(dict(**owner(d), busy=mutex.locked()))
        except (TypeError, AttributeError, KeyError, ValueError, OSError):
            return self.json(
                dict(error="Request failed. Check the input and scan status."), 400
            )


def key():
    path = ROOT / "owner-key.txt"
    if not path.exists():
        with open(path, "x") as f:
            os.chmod(path, 0o600)
            f.write(secrets.token_urlsafe(32))
    token = path.read_bytes().strip()
    assert len(token) >= 32
    return token


if __name__ == "__main__":
    init()
    TOKEN = key()
    ThreadingHTTPServer(
        ("0.0.0.0", int(os.getenv("PORT", 3000))),
        partial(Handler, directory=str(BASE.parent / "dist")),
    ).serve_forever()
