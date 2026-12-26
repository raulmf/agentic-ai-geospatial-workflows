-- GoogleSQL. Generate synthetic records with no external tables.
WITH reports AS (
  SELECT site, month, ticket
  FROM UNNEST(GENERATE_ARRAY(0, 8)) AS site
  CROSS JOIN UNNEST(GENERATE_ARRAY(1, 6)) AS month
  CROSS JOIN UNNEST(GENERATE_ARRAY(1, 8)) AS ticket
  WHERE ticket <= MOD(site * month + month + 2, 7)
    AND (site IN (0, 3) OR month >= 4)
)
SELECT site, month, COUNT(*) AS report_count
FROM reports
GROUP BY site, month
ORDER BY site, month
