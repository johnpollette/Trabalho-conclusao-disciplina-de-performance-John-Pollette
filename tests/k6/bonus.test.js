import http from 'k6/http';
import { check } from 'k6';
import { Rate } from 'k6/metrics';
import autenticarUsuario from '../../helpers/requests/login.js';


/**
 * Arquivo criado por AI copilot
 */
const baseUrl = (__ENV.BASE_URL || 'http://localhost:3000').replace(/\/+$/, '');
const applicationErrors = new Rate('application_errors');

export const options = {
  scenarios: {
    products_latency: {
      executor: 'ramping-arrival-rate',
      exec: 'testProducts',
      startRate: 1,
      timeUnit: '1s',
      preAllocatedVUs: 25,
      maxVUs: 60,
      stages: [
        { duration: '5s', target: 22 },
        { duration: '20s', target: 22 },
        { duration: '3s', target: 0 },
      ],
    },
    search_latency: {
      executor: 'ramping-arrival-rate',
      exec: 'testSearch',
      startRate: 1,
      timeUnit: '1s',
      preAllocatedVUs: 50,
      maxVUs: 100,
      stages: [
        { duration: '5s', target: 22 },
        { duration: '20s', target: 22 },
        { duration: '3s', target: 0 },
      ],
    },
    orders_errors: {
      executor: 'ramping-arrival-rate',
      exec: 'testOrders',
      startRate: 1,
      timeUnit: '1s',
      preAllocatedVUs: 10,
      maxVUs: 20,
      stages: [
        { duration: '5s', target: 22 },
        { duration: '20s', target: 22 },
        { duration: '3s', target: 0 },
      ],
    },
  },
  thresholds: {
    'http_req_duration{endpoint:products}': ['avg<=400'],
    'http_req_duration{endpoint:search_products}': ['avg<=400'],
    'application_errors{endpoint:orders}': ['rate<=0.01'],
  },
};

export function setup() {
  const login = autenticarUsuario(
    __ENV.AUTH_EMAIL || 'admin@ecommerce.local',
    __ENV.AUTH_PASSWORD || '123456'
  );

  applicationErrors.add(
    login.status === 0 || login.status >= 500,
    { endpoint: 'auth_login' }
  );
  check(login, {
    'POST /auth/login returns 200': (response) => response.status === 200,
  });
  if (login.status !== 200) {
    throw new Error(`Login failed with status ${login.status}`);
  }

  return { token: login.json('token') };
}

export function testProducts() {
  const response = http.get(`${baseUrl}/products`, {
    tags: { endpoint: 'products' },
  });

  applicationErrors.add(
    response.status === 0 || response.status >= 500,
    { endpoint: 'products' }
  );
  check(response, {
    'GET /products returns 200': (res) => res.status === 200,
  });
}

export function testSearch() {
  const response = http.get(`${baseUrl}/search/products?q=Notebook`, {
    tags: { endpoint: 'search_products' },
  });

  applicationErrors.add(
    response.status === 0 || response.status >= 500,
    { endpoint: 'search_products' }
  );
  check(response, {
    'GET /search/products returns 200': (res) => res.status === 200,
  });
}

export function testOrders(data) {
  const response = http.get(`${baseUrl}/orders`, {
    headers: { Authorization: `Bearer ${data.token}` },
    tags: { endpoint: 'orders' },
  });

  applicationErrors.add(
    response.status === 0 || response.status >= 500,
    { endpoint: 'orders' }
  );
  check(response, {
    'GET /orders returns 200': (res) => res.status === 200,
  });
}
