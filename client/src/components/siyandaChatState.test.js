import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialMessages, getInitialUnreadCount } from './siyandaChatState.js';

test('createInitialMessages returns empty array when initialMessage is absent', () => {
  assert.deepEqual(createInitialMessages(null), []);
  assert.deepEqual(createInitialMessages(''), []);
  assert.deepEqual(createInitialMessages(undefined), []);
});

test('createInitialMessages seeds one assistant message with timestamp', () => {
  const ts = '2026-11-24T10:00:00.000Z';
  assert.deepEqual(createInitialMessages('Hello citizen', ts), [
    {
      role: 'assistant',
      content: 'Hello citizen',
      timestamp: ts,
    },
  ]);
});

test('getInitialUnreadCount is 1 when initialMessage is present and 0 otherwise', () => {
  assert.equal(getInitialUnreadCount('Hello'), 1);
  assert.equal(getInitialUnreadCount(null), 0);
  assert.equal(getInitialUnreadCount(''), 0);
});
