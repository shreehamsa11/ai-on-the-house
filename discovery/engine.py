"""Local review engine. Only explicit, allowlisted provider adapters may fetch pages."""

import datetime as dt, html, json, os, re, sqlite3, time, urllib.request as web, urllib.parse as parse, urllib.robotparser as robots, fcntl
from pathlib import Path
from urllib.error import HTTPError
from contextlib import closing

BASE = Path(__file__).resolve().parent
ROOT = Path(os.getenv("SCOUT_DATA", BASE.parent / ".runtime"))
ROOT.mkdir(exist_ok=True, mode=0o700)
CS = "Harvard CS50"
HF = "Hugging Face Learn"
H = "https://huggingface.co"
C = "https://cs50.harvard.edu"
INDEX = {HF: H + "/learn", CS: C + "/x/"}
NOW = lambda: dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds")


def db():
    d = sqlite3.connect(ROOT / "scout.db", timeout=8)
    d.row_factory = sqlite3.Row
    return d


def init():
    with closing(db()) as d, d:
        d.executescript((BASE / "001.sql").read_text())
        for s in json.loads((BASE / "registry.json").read_text()):
            d.execute(
                "INSERT OR IGNORE INTO sources VALUES(?,?)", (s["name"], json.dumps(s))
            )


def source_list(d):
    return [json.loads(r[0]) for r in d.execute("SELECT settings FROM sources")]


def plain(s):
    return " ".join(
        html.unescape(
            re.sub(
                "<[^>]*>",
                " ",
                re.sub(r"<(script|style)\b.*?</\1>", "", s, flags=re.S | re.I),
            )
        ).split()
    )


def safe(s):
    return re.sub(r"[^\w .,!?+()/:’\-]", "", s.replace(chr(39), "’"))[:145].strip()


def classify(text, cert="", previous=False, expired=False):
    t = text.lower()
    k = cert.lower()
    if expired or re.search(
        "no longer free|course requires payment|enrolment closed|course discontinued", t
    ):
        return "I"
    if "free trial" in t:
        return "G"
    if re.search("free preview|only the first module|first lesson free", t):
        return "F"
    if re.search("free until|free through", t):
        return "E"
    if re.search("free with financial aid|free for eligible", t):
        return "D"
    if not re.search(
        r"course for free via this opencourseware|completely free|this free course|course (?:is|are) (?:100% )?free|in this free course|free and open.source course",
        t,
    ):
        return "H"
    yes = bool(
        re.search(
            "eligible for a free cs50 certificate|certification process is completely free",
            k,
        )
    )
    paid = bool(
        re.search(
            "paid certificate|certificate (?:costs|requires payment|fee)|pay for (?:the |a )?certificate",
            k,
        )
    )
    no = bool(re.search("do not have any certification|no certificate is offered", k))
    if sum((yes, paid, no)) != 1 or no and "certification exam" in k:
        return "H"
    return "A" if yes else "B" if paid else "C"


class Redirect(web.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        check(newurl)
        if parse.urlsplit(req.full_url).netloc != parse.urlsplit(newurl).netloc:
            raise ValueError("cross-provider redirect")
        if not policy[parse.urlsplit(newurl).netloc].can_fetch(
            "ScoutEducation", newurl
        ):
            raise ValueError("robots restriction")
        return super().redirect_request(req, fp, code, msg, headers, newurl)


def check(u):
    if not re.fullmatch(
        r"https://(?:cs50\.harvard\.edu/(?:robots\.txt|[a-z]+/(?:certificate/)?)|huggingface\.co/(?:robots\.txt|learn(?:/[a-zA-Z0-9_-]+)*/?))",
        u,
    ):
        raise ValueError("unapproved URL")


policy = {}
opener = web.build_opener(Redirect)


def policy_for(u):
    host = parse.urlsplit(u).netloc
    if host not in policy:
        p = robots.RobotFileParser()
        try:
            with opener.open("https://" + host + "/robots.txt", timeout=12) as res:
                p.parse(res.read(500000).decode().splitlines())
        except HTTPError as e:
            if e.code != 404:
                raise
            p.parse([])
        policy[host] = p
    return policy[host]


def fetch(d, u, extract, deep=False):
    check(u)
    cachekey = u if extract == page else u + "#index"
    p = policy_for(u)
    if not p.can_fetch("ScoutEducation", u):
        raise ValueError("robots restriction")
    h = {"User-Agent": "ScoutEducation/1.0 (course metadata review)"}
    old = d.execute("SELECT * FROM cache WHERE url=?", (cachekey,)).fetchone()
    if old and not deep:
        if old["etag"]:
            h["If-None-Match"] = old["etag"]
        if old["modified"]:
            h["If-Modified-Since"] = old["modified"]
    for tries in range(3):
        time.sleep(max(0.45, p.crawl_delay("ScoutEducation") or 0))
        try:
            with opener.open(web.Request(u, headers=h), timeout=12) as r:
                if r.status != 200 or "html" not in r.headers.get_content_type():
                    raise ValueError("unexpected response")
                raw = r.read(3000001)
                if len(raw) > 3000000:
                    raise ValueError("oversized response")
                data = extract(raw.decode("utf8", "replace"))
                if not data:
                    raise ValueError("empty extraction")
                d.execute(
                    "REPLACE INTO cache VALUES(?,?,?,?)",
                    (
                        cachekey,
                        r.headers.get("ETag"),
                        r.headers.get("Last-Modified"),
                        json.dumps(data),
                    ),
                )
                d.commit()
                return data
        except HTTPError as e:
            if e.code == 304 and old:
                return json.loads(old["metadata"])
            if e.code < 500 or tries == 2:
                raise
        except OSError:
            if tries == 2:
                raise
        time.sleep(2**tries)


def index(src, s):
    if src == CS:
        return {
            k: ""
            for k in re.findall(r'href="https://cs50.harvard.edu/([a-z]+)/?"', s)
            if k in {"x", "python", "ai", "web", "business", "r", "sql", "scratch"}
        }
    return {
        k: safe(
            re.split(
                r"\s{2,}", html.unescape(re.sub("<[^>]*>", " ", "<a" + a)).strip()
            )[0]
        )
        for k, a in re.findall(
            r'<a href="/learn/([a-z0-9-]+-course)"(.*?)</a>', s, re.S
        )
    }


def page(s):
    t = plain(s)
    if len(t) < 200 or "captcha challenge" in t.lower():
        raise ValueError("page requires review")
    title = re.search("<title>(.*?)</title>", s, re.S)
    signals = []
    for pattern in [
        r".{0,24}(?:course for free via this OpenCourseWare|completely free|this free course|course (?:is|are) (?:100% )?free|free and open.source course).{0,35}",
        r".{0,12}(?:eligible for a free CS50 Certificate|certification process is completely free|do not have any certification|certification exam|no certificate is offered|paid certificate|certificate (?:costs|requires payment|fee)|pay for (?:the |a )?certificate).{0,18}",
        r".{0,12}(?:no longer free|course requires payment|enrolment closed|course discontinued|free trial|free preview|only the first module|first lesson free|free until|free through|free with financial aid|free for eligible).{0,20}",
    ]:
        signals.extend(re.findall(pattern, t, re.I)[:4])
    weeks = re.search(r"working your way through the course.s (\w+) weeks", t)
    numbers = (
        "zero one two three four five six seven eight nine ten eleven twelve".split()
    )
    return dict(
        title=safe(plain(title[1])) if title else "",
        signals=" • ".join(signals),
        weeks=numbers.index(weeks[1]) if weeks and weeks[1] in numbers else 0,
    )


def verify(d, src, key, label, deep):
    cs = src == CS
    u = C + "/" + key + "/" if cs else H + "/learn/" + key
    data = fetch(d, u, page, deep)
    evidence = u + "certificate/" if cs else u
    cert = fetch(d, evidence, page, deep) if cs else data
    name = data["title"] if cs else label
    if not name or not data["title"] or (cs and "CS50" not in name):
        raise ValueError("title mismatch")
    cat = classify(data["signals"], cert["signals"])
    if cs and ("CS50" not in cert["title"] or name not in cert["title"]):
        cat = "H"
    ident = key if cs else "agents" if key == "agents-course" else "hf-" + key
    weeks = data["weeks"]
    topic = {
        "x": "Computer Science",
        "sql": "Data Science",
        "r": "Data Science",
        "web": "AI App Development",
        "business": "AI for Business",
        "python": "Python for AI",
        "ai": "Machine Learning",
        "agents-course": "AI Agents",
        "deep-rl-course": "Deep Reinforcement Learning",
        "diffusion-course": "Image Generation",
        "llm-course": "Large Language Models",
    }.get(key, "AI Foundations")
    summary = {
        "x": "Learn algorithms and data structures before building AI applications.",
        "business": "Explore how computing decisions affect products and businesses.",
        "web": "Build web applications with Python and JavaScript.",
        "deep-rl-course": "Train agents to learn from rewards in simulated environments.",
        "diffusion-course": "Explore how diffusion models turn noise into images.",
        "scratch": "Practise logic and sequencing with visual programming.",
    }.get(key, "Explore " + topic + " through the provider’s course material.")
    return dict(
        id=ident,
        title=name,
        url=u,
        provider="Harvard CS50" if cs else "Hugging Face",
        topic=topic,
        summary=summary,
        level="Not specified",
        weeks=weeks,
        duration=str(weeks) + " weeks" if weeks else "Not specified",
        icon="brain" if cs else "bot",
        evidence=evidence,
        checked=NOW(),
        proof=list(dict.fromkeys([data["signals"], cert["signals"]])),
        category=cat,
        freeCertificate=cat == "A",
        cert={
            "A": "Free CS50 certificate" if cs else "Free course certificate",
            "B": "Paid certificate",
            "C": "No certificate",
        }.get(cat, "Certificate not verified"),
        condition=(
            "See provider requirements. The edX upgrade is separate."
            if cs
            else "Check the official course for assessment requirements."
        ),
    )


def persist(d, rid, src, c, report):
    before = d.execute(
        "SELECT * FROM courses WHERE id=? OR url=?", (c["id"], c["url"])
    ).fetchone()
    if before and before["id"] != c["id"]:
        report["duplicates"] += 1
        return
    previous = json.loads(before["record"]) if before else {}
    status = (
        "published"
        if c["category"] in "ABC"
        else "archived" if c["category"] == "I" else "review"
    )
    if before and before["state"] == "hidden":
        status = "hidden"
    if not before:
        report["discovered"] += 1
    if status == "published" and (not before or before["state"] != "published"):
        report["published"] += 1
        report["newCertificates"] += int(c["freeCertificate"])
    event = (
        "new"
        if not before
        else (
            "changed"
            if any(previous.get(k) != v for k, v in c.items() if k != "checked")
            or status != before["state"]
            else "unchanged"
        )
    )
    if event == "changed":
        report["updated"] += 1
    if event == "unchanged":
        report["duplicates"] += 1
    if status == "archived" and event != "unchanged":
        report["removed"] += 1
    record = json.dumps(c)
    if event != "unchanged":
        d.execute(
            "INSERT INTO history VALUES(?,?,?,?,?)",
            (rid, c["id"], before["record"] if before else None, record, event),
        )
    d.execute(
        "INSERT OR REPLACE INTO courses VALUES(?,?,?,?,?,?)",
        (
            c["id"],
            c["url"],
            src,
            before["first_seen"] if before else c["checked"],
            status,
            record,
        ),
    )
    report["items"].append([c["title"], c["category"], event, status])


def run(mode="full", only=""):
    lock = open(ROOT / "run.lock", "a")
    try:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
    except BlockingIOError:
        lock.close()
        raise ValueError("Another scan is running")
    with lock, closing(db()) as d:
        policy.clear()
        d.execute(
            "UPDATE runs SET finished=?,report=? WHERE finished IS NULL",
            (NOW(), json.dumps(dict(status="interrupted"))),
        )
        start = NOW()
        rid = d.execute("INSERT INTO runs(started) VALUES(?)", (start,)).lastrowid
        d.commit()
        r = dict(
            id=rid,
            started=start,
            mode=mode,
            discovered=0,
            published=0,
            updated=0,
            newCertificates=0,
            removed=0,
            duplicates=0,
            sources=[],
            items=[],
        )
        for s in source_list(d):
            src = s["name"]
            if mode == "retry" and s["status"] != "Temporarily unavailable":
                continue
            if not s["enabled"] or src not in INDEX or only and only != src:
                continue
            log = dict(name=src, errors=[], checked=0)
            r["sources"].append(log)
            try:
                keys = fetch(d, INDEX[src], lambda raw: index(src, raw), mode == "deep")
                log["found"] = len(keys)
                for k, label in keys.items():
                    try:
                        result = verify(d, src, k, label, mode == "deep")
                        with d:
                            persist(d, rid, src, result, r)
                        log["checked"] += 1
                    except (OSError, ValueError, KeyError) as e:
                        if isinstance(e, HTTPError) and e.code in (404, 410):
                            missing = (
                                C + "/" + k + "/" if src == CS else H + "/learn/" + k
                            )
                            with d:
                                hit = d.execute(
                                    "UPDATE courses SET state='review' WHERE url=? AND state='published'",
                                    (missing,),
                                )
                                r["removed"] += hit.rowcount
                        log["errors"].append([k, str(e)])
                        if isinstance(e, HTTPError) and e.code in (403, 429):
                            break
            except (OSError, ValueError, KeyError) as e:
                log["errors"].append(["index", str(e)])
            log["status"] = (
                "failed"
                if not log["checked"]
                else "partial" if log["errors"] else "success"
            )
            if log["status"] == "success":
                s["lastSuccess"] = NOW()
                s["status"] = "Active and verified"
            else:
                s["status"] = "Temporarily unavailable"
            with d:
                d.execute(
                    "UPDATE sources SET settings=? WHERE name=?", (json.dumps(s), src)
                )
        r["attempted"] = len(r["sources"])
        r["successful"] = sum(l["status"] == "success" for l in r["sources"])
        r["failed"] = r["attempted"] - r["successful"]
        r["status"] = (
            "failed"
            if not r["attempted"] or not r["items"]
            else "partial" if r["failed"] else "success"
        )
        r["expired"] = d.execute(
            "UPDATE courses SET state='archived' WHERE state IN ('published','review') AND json_extract(record,'$.deadline')<=?",
            (NOW(),),
        ).rowcount
        r["review"] = d.execute(
            "SELECT count(*) FROM courses WHERE state='review'"
        ).fetchone()[0]
        r["finished"] = NOW()
        with d:
            d.execute(
                "UPDATE runs SET finished=?,report=? WHERE id=?",
                (r["finished"], json.dumps(r), rid),
            )
        return r


if __name__ == "__main__":
    init()
    print(json.dumps(run(), indent=2))
