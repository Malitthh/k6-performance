import { PizzaClient, login } from '../api/pizza-client.ts';
import { readSettings } from '../config/settings.ts';
import { hungryCustomer } from './hungry-customer.ts';

export const settings = readSettings(__ENV);

/** k6 runs this once, before the load starts, and hands the result to every journey. */
export const setup = () => login(settings.baseUrl, settings.username, settings.password);

/** k6 runs this again and again: one call is one customer. */
export const journey = (token: string) => hungryCustomer(new PizzaClient(settings.baseUrl, token));
