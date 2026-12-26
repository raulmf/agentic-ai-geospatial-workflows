"""Optional BigQuery example. Uses only synthetic monthly site counts."""
import json
from pathlib import Path


def snapshot(rows):
    counts = [[0] * 6 for _ in range(9)]
    seen = set()
    for site, month, value in rows:
        if not (0 <= site < 9 and 1 <= month <= 6 and 0 <= value <= 1000000):
            raise ValueError("Unexpected site, month or count")
        if (site, month) in seen:
            raise ValueError("Duplicate group")
        seen.add((site, month))
        counts[site][month - 1] = value
    return counts


if __name__ == "__main__":
    from google.cloud import bigquery

    sql = Path(__file__).with_name("reports.sql").read_text(encoding="utf-8")
    config = bigquery.QueryJobConfig(maximum_bytes_billed=10000000)
    rows = bigquery.Client().query(sql, job_config=config).result()
    print(json.dumps(snapshot(rows)))

