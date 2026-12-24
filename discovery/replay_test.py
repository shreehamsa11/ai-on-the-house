"""Time-controlled scheduler acceptance using a temporary DB and real cached metadata."""

import tempfile, datetime as dt, json
from pathlib import Path
from unittest.mock import patch
from contextlib import closing
import engine as e, service, scheduler

with closing(e.db()) as source:
    cache = {
        k: json.loads(v) for k, v in source.execute("select url,metadata from cache")
    }


def read(d, url, parser, deep=False):
    return cache[url if parser == e.page else url + "#index"]


with tempfile.TemporaryDirectory() as tmp, patch.object(
    e, "ROOT", Path(tmp)
), patch.object(e, "fetch", read):
    e.init()
    with closing(e.db()) as d:
        assert not service.catalogue(d)["courses"]
        d.execute("insert into settings values('enabled','1')")
        d.commit()
        due = dt.datetime(2026, 12, 25, 0, 30, tzinfo=dt.timezone.utc)
        assert scheduler.tick(due - dt.timedelta(minutes=1)) == "early"
        assert scheduler.tick(due) == "success"
        assert scheduler.tick(due) == "complete"
        updated = service.catalogue(d)
        print("Isolated scheduled replay, verified courses:", len(updated["courses"]))
        assert len(updated["courses"]) == 12
        assert len(service.history(d)) == 1
        assert len([c for c in updated["courses"] if c["freeCertificate"]]) == 11
