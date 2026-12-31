# k6 performance

When a page is slow, people leave before they see it. When it breaks on the busiest day, it breaks in front of the most
customers. This repo shows how to find that out first, with [k6](https://k6.io) and TypeScript.

The product under test is **[QuickPizza](https://quickpizza.grafana.com)**, a pizza recommender that Grafana runs for
k6 practice. The tests ask: does a hungry customer get the right pizza, in time, also when many others are hungry?

The plan is in [docs/TEST-STRATEGY.md](docs/TEST-STRATEGY.md). The reasons behind the code are in
[docs/CODE-GUIDE.md](docs/CODE-GUIDE.md).

> **Only test what you may test.** Load on a site without permission is an attack. These tests run against
> `quickpizza.grafana.com`, which Grafana offers for small tests, or against your own copy. Every other address is
> refused before the first request, and the rate is capped at 4 customers per second.

## What you need

| Tool                                                        | Version                         | Check it         |
| ----------------------------------------------------------- | ------------------------------- | ---------------- |
| [k6](https://grafana.com/docs/k6/latest/set-up/install-k6/) | 2.0 or newer                    | `k6 version`     |
| [Node.js](https://nodejs.org)                               | 22.18 or newer (24 LTS is best) | `node --version` |
| [Git](https://git-scm.com/downloads)                        | any recent version              | `git --version`  |

Install k6:

| System  | Command                                                                                                |
| ------- | ------------------------------------------------------------------------------------------------------ |
| Windows | `winget install k6 --source winget`                                                                    |
| macOS   | `brew install k6`                                                                                      |
| Linux   | see the [k6 install page](https://grafana.com/docs/k6/latest/set-up/install-k6/) for your distribution |

Open a new terminal after the installation.

## Quick start

```bash
git clone https://github.com/Malitthh/k6-performance.git
cd k6-performance
npm ci
npm test
npm run load
```

**Expected result:** `npm test` runs the smoke test in about 15 seconds and ends with `All goals are met.`
`npm run load` takes about one minute and ends like this:

```text
RESULT OF THE LOAD TEST

  GOAL                                      LIMIT         MEASURED
  time_to_pizza                             p(95)<1500    704 ms      met
  http_req_duration{name:recommend}         p(95)<1000    405 ms      met
  http_req_failed                           rate<0.01     0.0%        met
  ...

All goals are met.
```

Your times depend on your distance to the server, so they will differ. Then open the report with charts:

| System             | Command                      |
| ------------------ | ---------------------------- |
| Windows PowerShell | `start reports/load.html`    |
| macOS              | `open reports/load.html`     |
| Linux              | `xdg-open reports/load.html` |

## Walk the product first

Do this by hand before you read the code. It takes five minutes and then the numbers make sense.

1. Open <https://quickpizza.grafana.com>. Press `F12`, open the **Network** tab and reload the page.
2. Find `quotes` and `tools`. They start at the same moment. The test does the same with `http.batch`.
3. Press **Pizza, Please!** and find `pizza`. How many milliseconds did it take? That is what we measure.
4. Count the seconds you need to read the card. That is the "think time" in the test.
5. Press **Love it!**. The page asks you to log in. The test signs in first and lets one in five customers rate.
6. Now run `npm test` and find each of these steps in
   [`src/journeys/hungry-customer.ts`](src/journeys/hungry-customer.ts).

## The five tests

| Command          | Question it answers                        | When to run it               | Traffic by default                        |
| ---------------- | ------------------------------------------ | ---------------------------- | ----------------------------------------- |
| `npm run smoke`  | Does it work at all?                       | On every change              | 1 user, 3 journeys                        |
| `npm run load`   | Do we keep our promises on a busy day?     | Before a release             | up to 2 customers per second, 1 minute    |
| `npm run stress` | How does it behave past the busy day?      | Before a campaign            | 1, 2, 3, 4 customers per second, 1 minute |
| `npm run spike`  | Do we survive a sudden crowd, and recover? | Before a sale or a TV advert | 1, then 4, then 1 per second, 1 minute    |
| `npm run soak`   | Does it get slower with time?              | Before a release, over night | 1 customer per second, 10 minutes         |

Change the size with `-e`. `HOLD` is the length of the busiest part (of each step in the stress test, of the whole soak
test). `PEAK_RATE` is the number of customers per second at the peak, from 1 to 4.

```bash
k6 run -e HOLD=1m tests/soak.ts
k6 run -e PEAK_RATE=1 -e HOLD=10s tests/load.ts
```

For more than that, run your own copy of QuickPizza with [Docker](https://docs.docker.com/get-started/get-docker/):

```bash
docker run --rm -it -p 3333:3333 ghcr.io/grafana/quickpizza-local:latest
k6 run -e BASE_URL=http://localhost:3333 tests/load.ts
```

## How to read the result

- **p(95) = 704 ms** means: 95 of 100 customers waited 704 ms or less. The other 5 waited longer.
- **Why not the average?** Take 95 answers of 100 ms and 5 of 4 seconds. The average is 295 ms and looks fine. The
  p(99) is 4 seconds and shows the angry customers.
- **http_req_failed** is the share of requests without a good answer. Look at it first: an error is often very fast, so
  a broken site can have beautiful times.
- **checks** are the content rules, such as "a vegetarian gets a vegetarian pizza".
- **met / MISSED**: one missed goal makes k6 end with exit code 99, and the pipeline turns red.
- **Warning lines** tell you when not to trust the numbers: customers that never got in, or a slow network on your side.

In the HTML report compare two lines: requests per second and response time. When the first goes up and the second stays
flat, there is room. When the second climbs too, you have found the limit.

## How the framework is laid out

```text
tests/                     one short file per test: which traffic, which goals
src/                       how it is done
  config/                  goals (SLOs), traffic profiles, settings and limits
  journeys/                what one customer does, and the access rule
  api/                     QuickPizza client: one method per endpoint
  data/                    the wishes of different customers
  report/                  the readable result
unit/                      unit tests for the settings and the result
reports/                   HTML and JSON results, ignored by Git
eslint-rules/              our own rule for short comments
docs/                      strategy, code guide
```

## Daily commands

| I want to                                      | Command                                           |
| ---------------------------------------------- | ------------------------------------------------- |
| Check that everything works                    | `npm test`                                        |
| Watch the charts during a run                  | `npm run load`, then open <http://127.0.0.1:5665> |
| Test the code of this repo                     | `npm run unit`                                    |
| Check format, code rules, types and unit tests | `npm run validate`                                |
| Do everything that CI does                     | `npm run quality-gate`                            |

## Write your first test

The question: is the list of pizza names always there? Create `tests/names.ts`:

```ts
import http from 'k6/http';
import { check } from 'k6';
import type { Options } from 'k6/options';
import { settings } from '../src/journeys/run.ts';

export const options: Options = {
  vus: 1,
  iterations: 5,
  thresholds: { checks: ['rate==1'], http_req_duration: ['p(95)<2000'] }
};

export default function (): void {
  const response = http.get(`${settings.baseUrl}/api/names`);
  check(response, { 'Margherita is a pizza name': ({ body }) => String(body).includes('Margherita') });
}
```

Run it:

```bash
k6 run tests/names.ts
```

Now change `Margherita` in the last line to `Cheeseburger` and run it again. k6 says that a threshold was crossed. A test
you have never seen fail proves nothing.

## Learning path

From easy to hard. Do them on your own branch.

| #   | Task                                                                              | What good looks like                                                             |
| --- | --------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| 1   | Add a new customer with other wishes                                              | One new line in `wishes.json`, no code                                           |
| 2   | Run the load test three times and write down the p(95)                            | You can say how much it moves by itself, so you know which change is real        |
| 3   | Add the page `/api/ingredients/olive_oil` to the journey, with a check and a goal | A new client method with its own `name` tag, and the goal shows in the result    |
| 4   | Send half of the traffic from people who only look and never ask for a pizza      | Two scenarios in one profile, with their own share of the traffic                |
| 5   | Find the limit of your own copy in Docker, step by step                           | You name the rate at which p(95) starts to climb, and show it in the chart       |
| 6   | Write a one-page report of one run for a product owner                            | No tool words. It says what customers feel, what the risk is and what to do next |

## Troubleshooting

| Problem                                                              | Fix                                                                                                                                 |
| -------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `k6: command not found` or `not recognized`                          | Open a new terminal after the installation, then `k6 version`.                                                                      |
| All times are very high and there is a warning about your connection | Your network is slow at this moment. Run the test again before you blame the product.                                               |
| `customers who never got in`                                         | Answers took so long that all virtual users were busy. A few at the start are normal. Many mean the site is too slow for this rate. |
| `The test run was short, report generation was skipped`              | k6 only writes the HTML report for runs of about 30 seconds or more. Use a longer `HOLD`.                                           |
| `is not on the list of allowed hosts`                                | That is the safety stop. Use QuickPizza or your own copy on `localhost`.                                                            |

## Learn more

- [docs/TEST-STRATEGY.md](docs/TEST-STRATEGY.md): risks, goals, the traffic model
- [docs/CODE-GUIDE.md](docs/CODE-GUIDE.md): principles, weak and better code, the enforced rules
- [k6 documentation](https://grafana.com/docs/k6/latest/), [test types](https://grafana.com/docs/k6/latest/testing-guides/test-types/)
- [Thresholds](https://grafana.com/docs/k6/latest/using-k6/thresholds/),
  [scenarios](https://grafana.com/docs/k6/latest/using-k6/scenarios/)
- [QuickPizza source code](https://github.com/grafana/quickpizza)

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). For questions or problems,
[open an issue](https://github.com/Malitthh/k6-performance/issues).
