# Agentic AI design patterns for geospatial workflows

How does a map know what “that route” means in a follow-up question? I built two municipal service prototypes that select spatial tools, carry state across requests and give staff evidence they can check. The Madrid workflows use explicit planning rules and run without an LLM.

## Watch the workflows

Select a thumbnail to open or download the MP4. The videos are silent, with English prompts and explanations.

| Madrid · BigQuery | Madrid · DuckDB | Segovia · 3D transit |
| --- | --- | --- |
| [![Citizen reports on a map of Madrid, 34 seconds](media/bigquery.jpg)](https://raw.githubusercontent.com/raulmf/agentic-ai-geospatial-workflows/main/media/bigquery.mp4) | [![Street cleaning and incident review, 48 seconds](media/duckdb.jpg)](https://raw.githubusercontent.com/raulmf/agentic-ai-geospatial-workflows/main/media/duckdb.mp4) | [![Bus stop and line in a 3D scene, 20 seconds](media/transit.jpg)](https://raw.githubusercontent.com/raulmf/agentic-ai-geospatial-workflows/main/media/transit.mp4) |
| Group **670,703 reports** by district, S2 cell and H3 hexagon. Check which areas have reports every month. | Reuse a selected route to estimate street coverage. See how a different time window changes an incident search. | Follow up on a stop lookup by asking for the full bus line. This separate example is available on video only. |

The recordings show the original prototypes. I paraphrased the prompts in English, removed identifying details and replaced the incident records with counts.

**[Download the videos and both interactive demos](https://github.com/raulmf/agentic-ai-geospatial-workflows/archive/refs/heads/main.zip)** and extract the ZIP. Open **videos.html** for chapter-by-chapter playback, **routes.html** for the route assistant or **index.html** for citizen reports. The interactive demos use synthetic data and work offline.

## Engineering decisions you can test

- **Separate planning from execution.** Ask for deliveries within 0.3 km of Market Square. [The planner](planner.js) chooses `access` and converts the radius to 300 metres. The executor checks the action and its parameters before filtering the data. [Tests](test.js) cover ambiguous requests and unsupported actions.
- **Invalidate stale state.** Switch routes after setting a buffer. [The route assistant](routes.html) clears the old corridor so the next street query requires a new width. [The route tests](test-routes.js) exercise that sequence in English and Spanish.
- **Keep spatial calculations in code.** [DuckDB SQL](routes.py) orders observations from Parquet and computes route-to-street distances. [The BigQuery example](reports.sql) aggregates a separate set of synthetic reports for a reproducible snapshot.

## Street cleaning and incident review with DuckDB and Parquet

**Street-cleaning performance.** The application integrates with Madrid’s Geoportal, the municipality’s authoritative source for geospatial data. It reconstructs cleaning vehicle routes from historical GPS positions and applies a specified cleaning width along each route to estimate the surface swept.

For each street, the application intersects those swaths with the street’s mapped surface. The performance indicator is the percentage of that surface covered during the period under review.

**Estimated coverage (%) = 100 × area of the street covered by one or more swaths ÷ total street surface area**

For example, if the swaths cover 750 m² of a 1,000 m² street, estimated coverage is 75%. Overlapping passes count once. This measure estimates the extent of cleaning from vehicle movements and the assumed width. It does not measure how much dirt was removed.

**Incident review.** If a resident reports that a cleaning truck struck their car, staff can search the fleet’s GPS records by location, date and time. A matching position helps identify which vehicle to investigate. Gaps between GPS readings can leave uncertainty, and proximity alone cannot confirm a collision or assign responsibility.

**What you can try here.** The public demo uses fictional tracks and streets to check which street lines intersect a route buffer. It remembers the selected route and buffer across commands. It omits the Geoportal connection, street-surface percentage calculation and incident search.

| Command | Tool | Result |
| --- | --- | --- |
| Route A | `load_track` | Select four chronological positions and clear any previous buffer. |
| Buffer 25 m | `buffer` | Draw a 25 m corridor on either side of the active route. |
| List streets | `intersect_streets` | Gate and Lime intersect the corridor. |
| Buffer 40 m → List streets | Repeat with a wider area | Oak and River now qualify at 35 m and 40 m. |

Try **Ruta B**, **Corredor 35 m**, then **Listar calles**. Switching routes invalidates the previous buffer. The assistant asks for missing prerequisites before running the next tool.

[Python and DuckDB](routes.py) generate temporary Parquet vehicle observations, order them by time and use SQL window functions to construct segments. For this fictional grid, all segments are horizontal or vertical. The minimum distance between their bounding boxes is therefore exact. For general street geometry, use a spatial geometry engine. A nearby street does not establish that the vehicle drove on it.

The [browser](routes.html) uses the [precomputed distances](tracks.js) to filter by radius. To rebuild them with Python and run the workflow tests with Node.js, run these commands from the extracted folder.

```sh
python -m pip install duckdb
python routes.py
node test-routes.js
node test.js
```

## Exploring citizen complaints with Google BigQuery

I downloaded a full year of citizen complaints and incident reports from the City of Madrid’s open data portal. I loaded the georeferenced records into Google BigQuery, which serves as the application’s spatial data warehouse.

Municipal staff can ask questions in plain language. For example, “How many incidents did residents report in each district in March?” or “Where did complaints recur across several months?” The agent uses procedural rules to select a query and extract parameters such as the month and geographic grouping. The backend runs the query against BigQuery and the application maps the results by district, square grid or H3 hexagon.

**Public demo.** The offline version below uses six months of fictional reports. It illustrates the decision process without connecting to the original warehouse or distributing the source records.

Choose a perspective and click **Run query** after editing its example. Open **Inspect the action** to see how the planner interpreted your question.

| Who | Try asking | What the answer helps with |
| --- | --- | --- |
| Municipal staff | Where are reports recurring? | Prioritize inspections by finding sites with reports in at least four of six months. |
| Residents | Show reports within 180 m of Market Square | Check nearby issues before going out. |
| Businesses | Check deliveries within 0.3 km of Market Square | Identify nearby roadworks worth checking before dispatch. |

Try **Patrones de avisos**, **Avisos cerca de West Gate en un radio de 200 m**, or **Reparto a 0,1 km de Market Square**. Map labels stay in English.

**Why location matters.** Station Lane has 12 reports in June alone. Garden Walk has just eight across six months, yet it has reports every month. A maintenance team looking for persistent problems might investigate Garden Walk first. A dispatcher near Market Square would want to check Station Lane today. These examples use the built-in snapshot.

The radius measures straight-line distance. The demo cannot determine road closures, safe routes or live service status. A person reviews the results and decides what to do.

## How the planner works

I use procedural rules for repeatable demonstrations that anyone can share without spending LLM tokens. [The planner](planner.js) recognizes a small English and Spanish vocabulary, selects a tool and extracts a named site and distance when needed. The map shows matching locations and the list explains the result. Unrecognized inputs may need rephrasing. This is a limited simulation of an agent workflow.

A future LLM could handle paraphrases, ask clarifying questions and resolve follow-ups such as “What about within half that distance?” It would propose the same structured actions. The application would validate the tool, site and radius before execution. Calculations would stay in code. The model would have no direct SQL access.

## Optional BigQuery exercise with synthetic data

The public version uses a snapshot so viewers can run the demo without an account. [The SQL example](reports.sql) generates a second synthetic dataset in BigQuery and groups reports by site and month. [The Python exporter](export.py) retrieves those counts outside the browser.

With Python 3, a Google Cloud project set up for BigQuery and Application Default Credentials configured locally, run the following from the extracted directory. Cloud queries may incur charges.

```sh
python -m pip install google-cloud-bigquery
python export.py > counts.json
```

Open **Use a different snapshot** and select counts.json. The file contains nine rows in site ID order and six integer counts per row, January through June. The map keeps the same fictional locations. Reload to restore the built-in data.

## Testing

Run `node test.js` with Node.js 18 or later to check the three workflows, Spanish input, distance conversion, invalid actions and empty results. No npm dependencies are required.

