import http from 'k6/http';
import { check } from 'k6';

/** The rules that must hold before it makes sense to measure speed. Runs in the smoke test only. */
export function accessRules(baseUrl: string): void {
  // k6 counts every 4xx as a failed request. Here 401 is the right answer, so we say so.
  const params = { tags: { name: 'no-login' }, responseCallback: http.expectedStatuses(401) };

  check(http.post(`${baseUrl}/api/pizza`, '{}', params), {
    'no pizza without a login': ({ status }) => status === 401
  });
}
