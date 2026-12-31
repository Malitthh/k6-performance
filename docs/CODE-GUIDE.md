# Code guide

How the code is built, and why. The rules in the last section are checked by a tool, so nobody has to remember them.

## Principles, and where to see them

| Principle                        | In one sentence                                                                                                   | Look at                                                                                      |
| -------------------------------- | ----------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| Single responsibility            | A profile says _how much_, a goal says _how good_, a journey says _what people do_, the client says _how to call_ | [`src/`](../src)                                                                             |
| Do not repeat yourself           | Five tests share one journey and one setup. A test file only picks traffic and goals                              | [`load.ts`](../tests/load.ts), [`run.ts`](../src/journeys/run.ts)                            |
| No magic numbers                 | Every number in the traffic model has a name and a reason                                                         | [`profiles.ts`](../src/config/profiles.ts)                                                   |
| Fail fast with a helpful message | A wrong host, rate or duration stops the run before the first request                                             | [`settings.ts`](../src/config/settings.ts)                                                   |
| Pure functions                   | The settings and the result text get everything they need as input, so they are easy to test                      | [`settings.test.ts`](../unit/settings.test.ts), [`summary.test.ts`](../unit/summary.test.ts) |
| Dependency injection             | The journey gets its client, so it does not know addresses or tokens                                              | [`hungry-customer.ts`](../src/journeys/hungry-customer.ts)                                   |
| You are not going to need it     | No bundler and no framework: k6 runs TypeScript by itself                                                         | [`package.json`](../package.json)                                                            |

## From weak to better

The first pair is from the old version of this repo. The others are mistakes that many first k6 scripts make.

### 1. A test command that tests

```json
"test": "echo \"No test specified\" && exit 1"
```

```json
"test": "npm run smoke"
```

A new person types `npm test` first. It must show in seconds that everything works.

### 2. Percentiles, not the average

```ts
// weak
thresholds: {
  http_req_duration: ['avg<500'];
}
```

```ts
// better
thresholds: { 'http_req_duration{name:recommend}': ['p(95)<1000'] }
```

The average hides the customers who wait longest. One goal for all calls together hides the slow endpoint behind many
fast ones.

### 3. Customers arrive, they do not queue for your script

```ts
// weak
export const options = { vus: 200, duration: '1m' };
```

```ts
// better
{ executor: 'constant-arrival-rate', rate: 2, timeUnit: '1s', duration: '40s', preAllocatedVUs: 12, maxVUs: 20 }
```

What does "200 users" mean? With fast answers it is a flood, with slow answers it is almost nothing. "2 customers per
second" means the same on every day.

### 4. People stop to think

```ts
// weak
http.get(url);
http.post(otherUrl, body);
```

```ts
// better
const page = group('open the page', () => openPage(client));
readAndDecide();
const order = group('ask for a pizza', () => askForPizza(client, randomWishes()));
```

Without a pause one virtual user acts like ten people, and the numbers say nothing about real customers.

### 5. Fast is not the same as right

```ts
// weak
check(response, { 'status is 200': (r) => r.status === 200 });
```

```ts
// better
check(pizza, { 'a vegetarian gets a vegetarian pizza': () => !wishes.mustBeVegetarian || vegetarian });
```

Under load, caches mix up answers and default values slip in. The status is still 200.

## Rules checked by a tool

`npm run validate` checks all of these and stops at the first broken one. GitHub Actions runs the same command.

| Rule                                                              | Checked by                                                           |
| ----------------------------------------------------------------- | -------------------------------------------------------------------- |
| Load goes only to an allowed host, at most 4 customers per second | `readSettings` and its unit tests                                    |
| A comment has at most 2 lines. A file or class header may have 5  | our own rule, [`comment-size.mjs`](../eslint-rules/comment-size.mjs) |
| Code and comments are at most 120 characters wide                 | ESLint `max-len` and Prettier                                        |
| No TODO or FIXME, no `console.log`                                | ESLint `no-warning-comments`, `no-console`                           |
| No unused code, strict types                                      | TypeScript and `typescript-eslint` strict                            |
| No warnings: every finding stops the build                        | `--max-warnings 0`                                                   |

A comment says **why**: a limit, a trap, a strange answer of the site. If it repeats the code, delete it. If it needs
more than two lines, the code is too hard to read, or the text belongs in `docs/`.
