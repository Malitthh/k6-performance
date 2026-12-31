import http, { type RefinedResponse } from 'k6/http';
import type { Wishes } from '../data/wishes.ts';

export interface Recommendation {
  pizza: { id: number; name: string; tool: string };
  calories: number;
  vegetarian: boolean;
}

type JsonResponse = RefinedResponse<'text'>;

/**
 * One method per endpoint of QuickPizza. It sends the request and gives back the answer, it does not judge it.
 * The `name` tag groups the results, so a goal can be set for one endpoint.
 */
export class PizzaClient {
  private readonly baseUrl: string;
  private readonly token: string;

  constructor(baseUrl: string, token: string) {
    this.baseUrl = baseUrl;
    this.token = token;
  }

  /** The page asks for these two at the same moment, so the test does too. */
  openPage(): { quotes: JsonResponse; tools: JsonResponse } {
    return http.batch({
      quotes: { method: 'GET', url: `${this.baseUrl}/api/quotes`, params: { tags: { name: 'quotes' } } },
      tools: { method: 'GET', url: `${this.baseUrl}/api/tools`, params: this.params('tools') }
    }) as { quotes: JsonResponse; tools: JsonResponse };
  }

  recommend({ who, ...wishes }: Wishes): JsonResponse {
    const body = { ...wishes, excludedIngredients: [], minNumberOfToppings: 2, maxNumberOfToppings: 5 };
    return http.post(`${this.baseUrl}/api/pizza`, JSON.stringify(body), this.params('recommend', { who }));
  }

  rate(pizzaId: number, stars: number): JsonResponse {
    const body = { pizza_id: pizzaId, stars };
    return http.post(`${this.baseUrl}/api/ratings`, JSON.stringify(body), this.params('rate'));
  }

  private params(name: string, tags: Record<string, string> = {}) {
    const headers = { 'Content-Type': 'application/json', Authorization: `Token ${this.token}` };
    return { headers, tags: { name, ...tags } };
  }
}

/** Signs in once, before the test starts, and stops the test when that fails. */
export function login(baseUrl: string, username: string, password: string): string {
  const response = http.post(`${baseUrl}/api/users/token/login`, JSON.stringify({ username, password }), {
    headers: { 'Content-Type': 'application/json' },
    tags: { name: 'login' }
  });
  if (response.status !== 200) throw new Error(`Login failed: ${response.status} ${response.error || response.body}`);
  return response.json('token') as string;
}
