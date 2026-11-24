import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveCollectionResponse, shouldLazyLoadTab } from './adminState.js';

test('shouldLazyLoadTab returns true only when empty, idle, and error-free', () => {
  assert.equal(shouldLazyLoadTab({ itemsLength: 0, loading: false, error: '' }), true);
  assert.equal(shouldLazyLoadTab({ itemsLength: 2, loading: false, error: '' }), false);
  assert.equal(shouldLazyLoadTab({ itemsLength: 0, loading: true, error: '' }), false);
  assert.equal(shouldLazyLoadTab({ itemsLength: 0, loading: false, error: 'Failed' }), false);
});

test('resolveCollectionResponse extracts items and explicit count on success', () => {
  const result = resolveCollectionResponse(
    { success: true, data: [{ id: 1 }, { id: 2 }], count: 5 },
    'Fallback',
  );

  assert.deepEqual(result, {
    ok: true,
    items: [{ id: 1 }, { id: 2 }],
    count: 5,
    error: '',
  });
});

test('resolveCollectionResponse falls back to items length when count is missing', () => {
  const result = resolveCollectionResponse(
    { success: true, data: [{ id: 1 }] },
    'Fallback',
  );

  assert.deepEqual(result, {
    ok: true,
    items: [{ id: 1 }],
    count: 1,
    error: '',
  });
});

test('resolveCollectionResponse returns API message or fallback on failure', () => {
  assert.deepEqual(
    resolveCollectionResponse({ success: false, message: 'Forbidden' }, 'Fallback'),
    { ok: false, items: null, count: null, error: 'Forbidden' },
  );
  assert.deepEqual(
    resolveCollectionResponse(null, 'Fallback'),
    { ok: false, items: null, count: null, error: 'Fallback' },
  );
});
