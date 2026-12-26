# Agentic AI design patterns for geospatial workflows

How can a city assistant remember which vehicle a dispatcher selected, apply a new search distance and explain which streets are affected? I built two interactive prototypes to demonstrate tool selection, conversational state and spatial analysis for public services.

**[Download both demos](https://github.com/raulmf/agentic-ai-geospatial-workflows/archive/refs/heads/main.zip)** and extract the ZIP. Open **routes.html** for the DuckDB workflow or **index.html** for municipal service reports. Both run offline with synthetic data. The planners use explicit rules so demonstrations are repeatable and consume no LLM tokens.

## DuckDB and Parquet route assistant

Imagine a street maintenance team reviewing a vehicle’s route before contacting businesses along the corridor. The assistant carries context from one command to the next.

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

## Municipal service reports and BigQuery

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

## Optional Google BigQuery example

The public version uses a snapshot so viewers can run the demo without an account. [The SQL example](reports.sql) generates a second synthetic dataset in BigQuery and groups reports by site and month. [The Python exporter](export.py) retrieves those counts outside the browser.

With Python 3, a Google Cloud project set up for BigQuery and Application Default Credentials configured locally, run the following from the extracted directory. Cloud queries may incur charges.

```sh
python -m pip install google-cloud-bigquery
python export.py > counts.json
```

Open **Use a different snapshot** and select counts.json. The file contains nine rows in site ID order and six integer counts per row, January through June. The map keeps the same fictional locations. Reload to restore the built-in data.

## Testing

Run `node test.js` with Node.js 18 or later to check the three workflows, Spanish input, distance conversion, invalid actions and empty results. No npm dependencies are required.

