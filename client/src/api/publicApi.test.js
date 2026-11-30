import test, { afterEach, mock } from 'node:test';
import assert from 'node:assert/strict';
import api from './axios.js';
import { ApiError } from './errors.js';
import { fetchAirQuality, fetchHolidays, fetchStats } from './publicApi.js';

afterEach(() => {
  mock.restoreAll();
});

test('fetchStats returns data payload when response succeeds', async () => {
  const getMock = mock.method(api, 'get', async () => ({
    data: { success: true, data: { totalReports: 42 } },
  }));

  const result = await fetchStats();
  assert.deepEqual(result, { totalReports: 42 });
  assert.equal(getMock.mock.callCount(), 1);
  assert.deepEqual(getMock.mock.calls[0].arguments, ['/public/stats']);
});

test('fetchStats returns null when response success is false', async () => {
  mock.method(api, 'get', async () => ({
    data: { success: false, data: { totalReports: 42 } },
  }));

  const result = await fetchStats();
  assert.equal(result, null);
});

test('fetchAirQuality returns null without calling API when lat or lon is nullish', async () => {
  const getMock = mock.method(api, 'get', async () => ({
    data: { success: true, data: { aqi: 10 } },
  }));

  assert.equal(await fetchAirQuality(null, 28.0), null);
  assert.equal(await fetchAirQuality(-26.2, undefined), null);
  assert.equal(getMock.mock.callCount(), 0);
});

test('fetchAirQuality passes lat and lon params including zero coordinates', async () => {
  const getMock = mock.method(api, 'get', async () => ({
    data: { success: true, data: { aqi: 18 } },
  }));

  const result = await fetchAirQuality(0, 0);
  assert.deepEqual(result, { aqi: 18 });
  assert.equal(getMock.mock.callCount(), 1);
  assert.deepEqual(getMock.mock.calls[0].arguments, ['/public/air-quality', { params: { lat: 0, lon: 0 } }]);
});

test('fetchAirQuality returns null when response success is false', async () => {
  mock.method(api, 'get', async () => ({
    data: { success: false },
  }));

  assert.equal(await fetchAirQuality(-26.2, 28.0), null);
});

test('fetchHolidays returns holidays array on success and null otherwise', async () => {
  const getMock = mock.method(api, 'get', async () => ({
    data: { success: true, data: [{ date: '2026-12-16', name: 'Day of Reconciliation' }] },
  }));

  const result = await fetchHolidays();
  assert.deepEqual(result, [{ date: '2026-12-16', name: 'Day of Reconciliation' }]);
  assert.deepEqual(getMock.mock.calls[0].arguments, ['/public/holidays']);

  mock.restoreAll();
  mock.method(api, 'get', async () => ({ data: { success: false } }));
  assert.equal(await fetchHolidays(), null);
});

test('public API helpers propagate ApiError rejections', async () => {
  mock.method(api, 'get', async () => {
    throw new ApiError('Service unavailable', { status: 503, errorCode: 'UPSTREAM_DOWN' });
  });

  await assert.rejects(() => fetchStats(), { name: 'ApiError', status: 503 });
  await assert.rejects(() => fetchAirQuality(-26.2, 28.0), { name: 'ApiError', status: 503 });
  await assert.rejects(() => fetchHolidays(), { name: 'ApiError', status: 503 });
});
