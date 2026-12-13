import { runScenario, setup } from './performanceJP.scenario.js';
/**
 * Arquivo criado por AI copilot
 */

export const options = {
  scenarios: {
    open_workload: {
      executor: 'ramping-arrival-rate',
      startRate: 5,
      timeUnit: '1s',
      preAllocatedVUs: 10,
      maxVUs: 50,
      stages: [
        { duration: '5s', target: 10 },
        { duration: '10s', target: 20 },
        { duration: '3s', target: 0 },
      ],
    },
  },
  thresholds: {
    http_req_duration: ['avg<=400'],
    application_errors: ['rate<=0.01'],
    register_failed: ['rate<=0.01'],
  },
};

export { setup };

export default function (data) {
  runScenario(data);
}
