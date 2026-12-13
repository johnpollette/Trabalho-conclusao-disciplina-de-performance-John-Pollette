import http from 'k6/http';
import { check, sleep } from 'k6';
import { SharedArray } from 'k6/data';
import { Counter, Rate, Trend } from 'k6/metrics';

/**
 * Arquivo criado por AI copilot
 */

const baseUrl = (__ENV.BASE_URL || 'http://localhost:3000').replace(/\/+$/, '');
const users = new SharedArray('users', () =>
  JSON.parse(open('../../fixtures/massaDeDadosUsuarios.json'))
);

export const applicationErrors = new Rate('application_errors');
export const registerDuration = new Trend('register_duration');
export const registerRequests = new Counter('register_requests');
export const registerFailed = new Rate('register_failed');

function trackApplicationError(response) {
  applicationErrors.add(response.status === 0 || response.status >= 500);
}

export function setup() {
  const response = http.post(
    `${baseUrl}/auth/login`,
    JSON.stringify({
      email: __ENV.AUTH_EMAIL || 'admin@ecommerce.local',
      password: __ENV.AUTH_PASSWORD || '123456',
    }),
    { headers: { 'Content-Type': 'application/json' } }
  );

  trackApplicationError(response);
  check(response, {
    'login returns 200': (res) => res.status === 200,
  });

  return { token: response.json('token') };
}

export function runScenario(data) {
  const statusResponse = http.get(`${baseUrl}/status`);
  trackApplicationError(statusResponse);
  check(statusResponse, {
    'GET /status returns 200': (response) => response.status === 200,
  });

  const user = users[Math.floor(Math.random() * users.length)];
  const uniqueId = `${__VU}-${__ITER}-${Date.now()}`;
  const registerResponse = http.post(
    `${baseUrl}/auth/register`,
    JSON.stringify({
      name: `${user.name} ${uniqueId}`,
      email: `k6-${uniqueId}@example.com`,
      password: user.password || '654321',
    }),
    {
      headers: { 'Content-Type': 'application/json' },
      tags: { name: 'register_user' },
    }
  );

  trackApplicationError(registerResponse);
  registerDuration.add(registerResponse.timings.duration);
  registerRequests.add(1);
  registerFailed.add(registerResponse.status !== 201);
  check(registerResponse, {
    'POST /auth/register returns 201': (response) => response.status === 201,
  });

  const authenticatedResponse = http.get(`${baseUrl}/auth/me`, {
    headers: { Authorization: `Bearer ${data.token}` },
  });
  trackApplicationError(authenticatedResponse);
  check(authenticatedResponse, {
    'GET /auth/me returns 200': (response) => response.status === 200,
  });

  sleep(1);
}
