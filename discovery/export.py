"""Snapshot the public view. Keep coverage, reports and the DB outside dist."""

import csv, json, sqlite3, sys
from pathlib import Path
from contextlib import closing
from service import BASE, db, owner, catalogue


def export(path):
    path.mkdir(exist_ok=True, parents=True)
    with closing(db()) as d:
        result = owner(d)
        (BASE / "public.json").write_text(json.dumps(catalogue(d), indent=2))
        (path / "reports.json").write_text(json.dumps(result["reports"], indent=2))
        for name, keys in [
            (
                "sources",
                "group name status enabled website catalogue candidate method lastSuccess duplicateOf license pushed archived description",
            ),
            (
                "records",
                "id title provider state category cert checked url evidence proof",
            ),
        ]:
            with (path / (name + ".csv")).open("w", newline="") as f:
                writer = csv.DictWriter(
                    f, fieldnames=keys.split(), extrasaction="ignore"
                )
                writer.writeheader()
                for row in result[name]:
                    writer.writerow(
                        {
                            k: (
                                "'" + v
                                if isinstance(v, str)
                                and v.startswith(("=", "@", "+", "-"))
                                else v
                            )
                            for k, v in row.items()
                        }
                    )
        with closing(sqlite3.connect(path / "scout.sqlite")) as target:
            d.backup(target)


if __name__ == "__main__":
    export(Path(sys.argv[1]))
