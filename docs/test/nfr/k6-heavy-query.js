
import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE_URL = (__ENV.BASE_URL || '').replace(/\/+$/, '');

const CAMPUS_IDS = (__ENV.CAMPUS_IDS || '')
  .split(',')
  .filter(Boolean);

const CATEGORY_IDS = (__ENV.CATEGORY_IDS || '')
  .split(',')
  .filter(Boolean);

const VUS = Number(__ENV.VUS || 100);
const DURATION = __ENV.DURATION || '5m';

const KEYWORDS = [
  'ví',
  'thẻ sinh viên',
  'tai nghe',
  'chìa khóa',
  'bình nước',
  'ba lô',
  'sạc điện thoại',
  'áo khoác',
  'ô dù',
  'hộp bút',
  'máy tính',
  'chuột không dây',
  'tai nghe bluetooth',
  'giấy tờ',
  'móc khóa',
  'bình giữ nhiệt',
  'ví da',
  'thẻ xe',
  'USB',
  'đồng hồ'
];

export const options = {
  scenarios: {
    search: {
      executor: 'constant-vus',
      vus: VUS,
      duration: DURATION,
      gracefulStop: '30s'
    }
  },

  thresholds: {
    'http_req_duration{name:search}': [
      'p(95)<=2000'
    ],
    'http_req_failed{name:search}': [
      'rate<0.01'
    ],
    checks: [
      'rate>0.99'
    ]
  }
};

function randomItem(items) {
  return items[Math.floor(Math.random() * items.length)];
}

function pair(key, value) {
  return `${encodeURIComponent(key)}=${encodeURIComponent(value)}`;
}

function dateRange() {
  // Use the Vietnam calendar date (UTC+7).
  const now = new Date(Date.now() + 7 * 60 * 60 * 1000);
  const end = now.toISOString().slice(0, 10);

  const start = new Date(
    now.getTime() - 89 * 24 * 60 * 60 * 1000
  ).toISOString().slice(0, 10);

  return { start, end };
}

function searchQuery() {
  const base = [
    'page=1',
    'limit=20'
  ];

  const keyword = randomItem(KEYWORDS);
  const type = randomItem(['LOST', 'FOUND']);
  const campus = randomItem(CAMPUS_IDS);
  const category = randomItem(CATEGORY_IDS);
  const dates = dateRange();

  const chance = Math.random();

  // 30%: Latest posts
  if (chance < 0.30) {
    return base.join('&');
  }

  // 30%: Keyword only
  if (chance < 0.60) {
    base.push(pair('q', keyword));
    return base.join('&');
  }

  // 25%: One or two filters
  if (chance < 0.85) {
    const filters = [
      pair('campus_id', campus),
      pair('category_id', category),
      pair('post_type', type),
      pair('start_date', dates.start) +
        '&' + pair('end_date', dates.end)
    ];

    // Randomly select one or two filter groups.
    const shuffled = filters.sort(() => Math.random() - 0.5);
    const count = Math.random() < 0.5 ? 1 : 2;

    base.push(...shuffled.slice(0, count));
    return base.join('&');
  }

  // 15%: Keyword + all four filter groups
  base.push(
    pair('q', keyword),
    pair('campus_id', campus),
    pair('category_id', category),
    pair('post_type', type),
    pair('start_date', dates.start),
    pair('end_date', dates.end)
  );

  return base.join('&');
}

export default function () {
  if (!BASE_URL) {
    throw new Error('Missing BASE_URL');
  }

  if (!CAMPUS_IDS.length || !CATEGORY_IDS.length) {
    throw new Error('Missing CAMPUS_IDS or CATEGORY_IDS');
  }

  const url = __ENV.HEAVY_URL;

  if (!url) {
    throw new Error('Missing HEAVY_URL');
  }

  const response = http.get(url, {
    tags: {
      name: 'search'
    },
    timeout: '30s'
  });

  let items = null;

  try {
    const body = JSON.parse(response.body);
    if (Array.isArray(body.data)) {
      items = body.data;
    }
  } catch (_) {
    items = null;
  }

  check(response, {
    'HTTP status is 200': (r) => r.status === 200,

    'Response contains JSON array': () =>
      Array.isArray(items),

    'Maximum 20 posts per page': () =>
      Array.isArray(items) && items.length > 0 && items.length <= 20,

    'No REPORTED or CLOSED posts': () =>
      Array.isArray(items) &&
      items.every(p =>
        !['REPORTED', 'CLOSED'].includes(p.status)
      ),

    'No private contact fields': (r) =>
      !/contact_value|private_identifier|storage_location/i
        .test(r.body)
  });

  // Think time: 1 second between requests.
  sleep(1);
}

