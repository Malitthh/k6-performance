# Test strategy

What we test, why, and what we leave out. Read this before you change a goal or a profile.

## The product and its users

QuickPizza recommends a pizza. A hungry person opens the page on a phone, sets a few wishes and wants an answer now. They
do not care about servers. They care about two things: is it the right pizza, and how long do I wait?

## Risks

| Risk                             | What could go wrong                                                           | How bad                                    | Test                         |
| -------------------------------- | ----------------------------------------------------------------------------- | ------------------------------------------ | ---------------------------- |
| **R1** Wrong answers             | Under load the wrong pizza is returned, or an old one. A vegetarian gets meat | High: trust, health                        | all five, through the checks |
| **R2** Open door                 | A pizza is given without a login                                              | High: security, cost                       | smoke                        |
| **R3** Slow on a normal busy day | Customers wait and leave                                                      | High: lost sales every day                 | load                         |
| **R4** Breaks past the plan      | A little more traffic than expected and everything stops                      | High: nobody is served                     | stress                       |
| **R5** Does not recover          | The crowd is gone but the site stays slow                                     | Medium: a short problem becomes a long one | spike                        |
| **R6** Slowly gets worse         | Memory or connections run out after some hours                                | Medium: failures at night                  | soak                         |

## Goals

A goal is a promise to the user, written as a number before the test runs. Without it, every result can be explained away.

| Goal                                  | Normal traffic      | Under pressure      | Where it comes from                                                                                                                  |
| ------------------------------------- | ------------------- | ------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| Waiting for a pizza (`time_to_pizza`) | p(95) below 1500 ms | p(95) below 4000 ms | After about 1 second people notice the wait, after some seconds they leave. The customer waits twice: for the page and for the pizza |
| One recommendation                    | p(95) below 1000 ms |                     | The part of the wait that the kitchen service owns                                                                                   |
| Quotes and tools                      | p(95) below 500 ms  |                     | Small lists, no reason to be slow                                                                                                    |
| Failed requests                       | below 1%            | below 5%            | One in a hundred is the most we accept                                                                                               |
| Right answers (`checks`)              | above 99%           |                     | A fast wrong answer is still wrong                                                                                                   |
| Complete journeys                     | above 99%           | above 95%           | What the customer remembers                                                                                                          |

These numbers are for practice. For a real product, take them from its owner and from real measurements, then write them in
[`src/config/goals.ts`](../src/config/goals.ts).

## The traffic model

**One journey.** Open the page (two calls at once), read for 1 to 2 seconds, ask for a pizza with one of five sets of
wishes, read again, and one in five customers rates it.

**How many.** We imagine 3,600 customers in a normal hour and 7,200 in the busiest one. That is 1 and 2 per second.
Stress and spike go to 4 per second, twice the busiest hour.

**Open, not closed.** Customers arrive at a fixed rate, whether the site is fast or slow. In a closed model a fixed number
of users wait for each other's answers: when the site slows down, they send less, and the test hides the problem.

**How many virtual users.** Arrivals per second times seconds per journey (Little's law). 2 per second x 4 seconds = 8
busy users. We reserve 6 seconds, enough for a slow journey, and never use more than 20.

## Techniques

| Technique         | Example in this repo                                                                  |
| ----------------- | ------------------------------------------------------------------------------------- |
| Goal per endpoint | The tag `name:recommend` separates the slow endpoint from the fast ones               |
| Goal per phase    | The spike test has the normal goals again for the scenario `recovery`                 |
| Compare over time | The soak test measures its first and second half separately                           |
| Check the content | A vegetarian must get a vegetarian pizza, an excluded tool must not come back         |
| Expected refusal  | `401` without a login is the right answer, so it is not counted as a failure          |
| Unit tests        | The safety limits and the result text are plain functions, tested without any traffic |

## Not tested, and why

- **The limit of quickpizza.grafana.com.** It is shared and free. Finding a limit means breaking something, so use your
  own copy.
- **The time to draw the page.** We measure the API. For the browser, see the
  [k6 browser module](https://grafana.com/docs/k6/latest/using-k6-browser/).
- **The calorie wish.** The product ignores it when no pizza fits. That is a fault in the rules, not in the speed, and it
  is reported as KI-1 in [cypress-automation](https://github.com/Malitthh/cypress-automation).

## Known limits of the numbers

- The time includes the way from your computer to the server. Compare only runs from the same place.
- QuickPizza runs on several servers that do not share their pizzas. A cookie keeps each customer on one server. k6 keeps
  cookies during one journey, so rating works, but a pizza id from one journey may be unknown in the next.

## Exit rule

- **Every change:** `npm run quality-gate` is green (format, code rules, types, unit tests, smoke test).
- **Before a release:** load, stress and spike meet all goals, and one soak test ran for its full length.
- A missed goal is a finding. Run again to rule out your own network. Then fix the product, or let its owner change the
  goal. The tester never moves a goal alone.
