"""One scheduler tick. No cron is installed or enabled in review."""

import argparse, datetime as dt
import service as app
from contextlib import closing

IST = dt.timezone(dt.timedelta(hours=5, minutes=30))


def tick(now, simulate=False):
    local = now.astimezone(IST)
    day = local.date().isoformat()
    with closing(app.db()) as d, d:
        cfg = dict(d.execute("select name,value from settings"))
        schedule = cfg.get("time", "06:00")
        if not simulate and cfg.get("enabled") != "1":
            return "disabled"
        if local.strftime("%H:%M") < schedule:
            return "early"
        if cfg.get("last") == day:
            return "complete"
        if simulate:
            return "due"
        mode = "deep" if local.weekday() == 6 else "full"
        r = app.run(mode)
        if r["status"] == "success":
            d.execute("REPLACE INTO settings values('last',?)", (day,))
            if app.os.getenv("BRAVE_SEARCH_API_KEY"):
                app.leads(d)
        return r["status"]


if __name__ == "__main__":
    app.init()
    print(tick(dt.datetime.now(IST), simulate="--dry-run" in app.sys.argv))
