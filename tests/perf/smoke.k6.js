import { check } from 'k6'
import http from 'k6/http'

export const options = {
  vus: 10,
  duration: '30s',
  thresholds: {
    http_req_duration: ['p(95)<500', 'p(99)<1000'],
    http_req_failed: ['rate<0.01'],
    checks: ['rate>0.99']
  }
}

const BASE = __ENV.BASE_URL || 'http://127.0.0.1:5173'

export default function () {
  const spa = http.get(`${BASE}/`)
  check(spa, { 'spa 200': r => r.status === 200 })
  const ping = http.get(`${BASE}/api/ping-supabase`)
  check(ping, { 'ping 200': r => r.status === 200 })
}
