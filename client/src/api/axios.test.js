import test, { afterEach, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import api, { ApiError } from './axios.js';

function createMemoryStorage(initial = {}) {
  const store = new Map(Object.entries(initial));
  return {
    getItem(key) {
      return store.has(key) ? store.get(key) : null;
    },
    setItem(key, value) {
      store.set(key, String(value));
    },
    removeItem(key) {
      store.delete(key);
    },
    clear() {
      store.clear();
    },
  };
}

const originalLocalStorage = globalThis.localStorage;
const originalWindow = globalThis.window;
const originalAdapter = api.defaults.adapter;

let dispatchedEvents;
let assignedLocations;

beforeEach(() => {
  dispatchedEvents = [];
  assignedLocations = [];
  globalThis.localStorage = createMemoryStorage();
  globalThis.window = {
    location: {
      pathname: '/',
      assign(url) {
        assignedLocations.push(url);
      },
    },
    dispatchEvent(event) {
      dispatchedEvents.push(event.type);
      return true;
    },
  };
});

afterEach(() => {
  api.defaults.adapter = originalAdapter;
  if (originalLocalStorage === undefined) {
    delete globalThis.localStorage;
  } else {
    globalThis.localStorage = originalLocalStorage;
  }
  if (originalWindow === undefined) {
    delete globalThis.window;
  } else {
    globalThis.window = originalWindow;
  }
});

test('exports configured axios instance and ApiError', () => {
  assert.equal(api.defaults.baseURL, 'http://localhost:5000/api');
  assert.equal(api.defaults.headers['Content-Type'], 'application/json');
  assert.equal(typeof ApiError, 'function');
});

test('request interceptor injects Bearer token from localStorage when present', async () => {
  globalThis.localStorage.setItem('token', 'jwt-token-123');
  let seenAuthHeader = null;

  api.defaults.adapter = async (config) => {
    seenAuthHeader = config.headers.Authorization ?? config.headers.get?.('Authorization') ?? null;
    return {
      data: { success: true },
      status: 200,
      statusText: 'OK',
      headers: {},
      config,
    };
  };

  const response = await api.get('/reports');
  assert.equal(response.status, 200);
  assert.equal(seenAuthHeader, 'Bearer jwt-token-123');
});

test('request interceptor omits Authorization header when token is absent', async () => {
  let seenAuthHeader = 'unexpected';

  api.defaults.adapter = async (config) => {
    seenAuthHeader = config.headers.Authorization ?? config.headers.get?.('Authorization');
    return {
      data: { success: true },
      status: 200,
      statusText: 'OK',
      headers: {},
      config,
    };
  };

  await api.get('/public/stats');
  assert.equal(seenAuthHeader, undefined);
});

test('request error interceptor normalizes errors into ApiError', async () => {
  const requestHandler = api.interceptors.request.handlers[0];
  await assert.rejects(
    () => requestHandler.rejected({ message: 'Request setup failed' }),
    (error) => {
      assert.ok(error instanceof ApiError);
      assert.equal(error.errorCode, 'NETWORK_ERROR');
      return true;
    },
  );
});

test('response 401 clears token, emits auth-expired, and redirects on protected pages', async () => {
  globalThis.localStorage.setItem('token', 'expired-token');
  globalThis.window.location.pathname = '/dashboard';

  api.defaults.adapter = async (config) => {
    const err = new Error('Unauthorized');
    err.isAxiosError = true;
    err.config = config;
    err.response = {
      status: 401,
      headers: {},
      data: {
        success: false,
        errorCode: 'UNAUTHORIZED',
        message: 'Session expired',
      },
    };
    throw err;
  };

  await assert.rejects(
    () => api.get('/auth/me'),
    (error) => {
      assert.ok(error instanceof ApiError);
      assert.equal(error.status, 401);
      assert.equal(error.errorCode, 'UNAUTHORIZED');
      assert.equal(error.message, 'Session expired');
      return true;
    },
  );

  assert.equal(globalThis.localStorage.getItem('token'), null);
  assert.deepEqual(dispatchedEvents, ['munisolve:auth-expired']);
  assert.deepEqual(assignedLocations, ['/login']);
});

test('response 401 redirects for nested protected paths such as /reports/42', async () => {
  globalThis.localStorage.setItem('token', 'expired-token');
  globalThis.window.location.pathname = '/reports/42';

  api.defaults.adapter = async (config) => {
    const err = new Error('Unauthorized');
    err.isAxiosError = true;
    err.config = config;
    err.response = {
      status: 401,
      headers: {},
      data: { success: false, errorCode: 'UNAUTHORIZED', message: 'Expired' },
    };
    throw err;
  };

  await assert.rejects(() => api.get('/reports/42'), ApiError);
  assert.deepEqual(assignedLocations, ['/login']);
});

test('response 401 clears token and emits event without redirecting on public or login routes', async () => {
  globalThis.localStorage.setItem('token', 'expired-token');
  globalThis.window.location.pathname = '/login';

  api.defaults.adapter = async (config) => {
    const err = new Error('Unauthorized');
    err.isAxiosError = true;
    err.config = config;
    err.response = {
      status: 401,
      headers: {},
      data: { success: false, errorCode: 'UNAUTHORIZED', message: 'Invalid credentials' },
    };
    throw err;
  };

  await assert.rejects(() => api.post('/auth/login', {}), ApiError);
  assert.equal(globalThis.localStorage.getItem('token'), null);
  assert.deepEqual(dispatchedEvents, ['munisolve:auth-expired']);
  assert.deepEqual(assignedLocations, []);
});

test('non-401 errors keep stored token, skip auth-expired event, and reject with ApiError', async () => {
  globalThis.localStorage.setItem('token', 'valid-token');
  globalThis.window.location.pathname = '/dashboard';

  api.defaults.adapter = async (config) => {
    const err = new Error('Server error');
    err.isAxiosError = true;
    err.config = config;
    err.response = {
      status: 500,
      headers: { 'x-request-id': 'req_500' },
      data: { success: false, errorCode: 'INTERNAL_ERROR', message: 'Internal failure' },
    };
    throw err;
  };

  await assert.rejects(
    () => api.get('/reports'),
    (error) => {
      assert.ok(error instanceof ApiError);
      assert.equal(error.status, 500);
      assert.equal(error.requestId, 'req_500');
      return true;
    },
  );

  assert.equal(globalThis.localStorage.getItem('token'), 'valid-token');
  assert.deepEqual(dispatchedEvents, []);
  assert.deepEqual(assignedLocations, []);
});
