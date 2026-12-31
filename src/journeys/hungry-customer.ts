import { check, group, sleep } from 'k6';
import { Rate, Trend } from 'k6/metrics';
import type { PizzaClient, Recommendation } from '../api/pizza-client.ts';
import { type Wishes, randomWishes } from '../data/wishes.ts';

/** One in five customers rates the pizza. */
const SHARE_THAT_RATES = 0.2;
const LOVE_IT = 5;

/** All waiting of one customer until the first pizza is there, without the time to read and decide. */
const timeToPizza = new Trend('time_to_pizza', true);
const successfulJourneys = new Rate('successful_journeys');

/** A person reads and decides between two clicks. Without this pause one user would act like ten. */
const readAndDecide = () => sleep(1 + Math.random());

/**
 * What one customer does: open the page, set wishes, get a pizza, and sometimes rate it.
 * The checks look at the content too, because a fast wrong answer is still wrong.
 */
export function hungryCustomer(client: PizzaClient): void {
  const page = group('open the page', () => openPage(client));
  readAndDecide();
  const order = group('ask for a pizza', () => askForPizza(client, randomWishes()));
  timeToPizza.add(page.waited + order.waited);
  readAndDecide();

  let isRatingOk = true;
  if (order.pizzaId && Math.random() < SHARE_THAT_RATES) {
    isRatingOk = group('rate the pizza', () => ratePizza(client, order.pizzaId as number));
  }

  successfulJourneys.add(page.isOk && order.pizzaId !== undefined && isRatingOk);
}

function openPage(client: PizzaClient): { isOk: boolean; waited: number } {
  const { quotes, tools } = client.openPage();
  const isOk = check(null, {
    'the page has quotes': () => quotes.status === 200 && quotes.body.includes('"quotes"'),
    'the page has tools to choose from': () => tools.status === 200 && tools.body.includes('Knife')
  });
  return { isOk, waited: Math.max(quotes.timings.duration, tools.timings.duration) };
}

function askForPizza(client: PizzaClient, wishes: Wishes): { pizzaId?: number; waited: number } {
  const response = client.recommend(wishes);
  const waited = response.timings.duration;
  if (!check(response, { 'a pizza is recommended': ({ status }) => status === 200 })) return { waited };

  const { pizza, vegetarian } = response.json() as unknown as Recommendation;
  const isWished = check(pizza, {
    'a vegetarian gets a vegetarian pizza': () => !wishes.mustBeVegetarian || vegetarian,
    'an excluded tool is not used': ({ tool }) => !wishes.excludedTools.includes(tool)
  });
  return { waited, pizzaId: isWished ? pizza.id : undefined };
}

function ratePizza(client: PizzaClient, pizzaId: number): boolean {
  return check(client.rate(pizzaId, LOVE_IT), { 'the rating is stored': ({ status }) => status === 201 });
}
