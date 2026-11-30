import test from 'node:test';
import assert from 'node:assert/strict';
import {
  OPEN_STATUSES,
  formatDueDate,
  formatDuration,
  isOpenReport,
  slaDeadline,
  slaState,
} from './sla.js';

const NOW = new Date('2026-03-01T12:00:00.000Z').getTime();
const iso = (offsetMs) => new Date(NOW + offsetMs).toISOString();
const HOUR = 60 * 60 * 1000;

test('pending unassigned reports use the response deadline', () => {
  const deadline = slaDeadline({
    status: 'PENDING',
    createdAt: iso(-HOUR),
    responseDueAt: iso(2 * HOUR),
    resolutionDueAt: iso(10 * HOUR),
  });

  assert.equal(deadline.kind, 'response');
});

test('assigned reports use the resolution deadline', () => {
  const deadline = slaDeadline({
    status: 'ASSIGNED',
    assignedAt: iso(-HOUR),
    responseDueAt: iso(-2 * HOUR),
    resolutionDueAt: iso(4 * HOUR),
    slaCycleStartedAt: iso(-HOUR),
  });

  assert.equal(deadline.kind, 'resolution');
});

test('resolved reports have no SLA badge', () => {
  assert.equal(slaState({ status: 'RESOLVED', resolutionDueAt: iso(HOUR) }, NOW), null);
});

test('overdue reports report the amount overdue', () => {
  const state = slaState(
    {
      status: 'IN_PROGRESS',
      createdAt: iso(-10 * HOUR),
      slaCycleStartedAt: iso(-10 * HOUR),
      resolutionDueAt: iso(-3 * HOUR),
    },
    NOW,
  );

  assert.equal(state.tone, 'overdue');
  assert.equal(state.text, 'Resolution overdue by 3h');
});

test('deadlines inside the final 20 percent are warnings', () => {
  const state = slaState(
    {
      status: 'PENDING',
      createdAt: iso(-9 * HOUR),
      responseDueAt: iso(1 * HOUR),
    },
    NOW,
  );

  assert.equal(state.tone, 'warning');
  assert.equal(state.text, 'Response due in 1h');
});

test('comfortable deadlines stay ok', () => {
  const state = slaState(
    {
      status: 'IN_PROGRESS',
      createdAt: iso(-HOUR),
      slaCycleStartedAt: iso(-HOUR),
      resolutionDueAt: iso(48 * HOUR),
    },
    NOW,
  );

  assert.equal(state.tone, 'ok');
  assert.equal(state.text, 'Resolution due in 2d');
});

test('invalid dates do not produce a badge', () => {
  assert.equal(
    slaState({ status: 'PENDING', responseDueAt: 'not-a-date' }, NOW),
    null,
  );
});

test('formatDuration is compact and human readable', () => {
  assert.equal(formatDuration(0), '0m');
  assert.equal(formatDuration(10 * 1000), '0m');
  assert.equal(formatDuration(30 * 60 * 1000), '30m');
  assert.equal(formatDuration(59 * 60 * 1000), '59m');
  assert.equal(formatDuration(5 * HOUR), '5h');
  assert.equal(formatDuration(24 * HOUR), '1d');
  assert.equal(formatDuration(26 * HOUR), '1d 2h');
  assert.equal(formatDuration(-1), '0m');
});

test('isOpenReport matches only open lifecycle statuses', () => {
  assert.deepEqual(OPEN_STATUSES, ['PENDING', 'ASSIGNED', 'IN_PROGRESS']);
  for (const status of OPEN_STATUSES) {
    assert.equal(isOpenReport({ status }), true);
  }
  assert.equal(isOpenReport({ status: 'RESOLVED' }), false);
  assert.equal(isOpenReport({ status: 'REJECTED' }), false);
  assert.equal(isOpenReport({}), false);
  assert.equal(isOpenReport(null), false);
  assert.equal(isOpenReport(undefined), false);
});

test('slaDeadline handles nullish reports, assigned pending fallback, and startedAt precedence', () => {
  assert.equal(slaDeadline(null), null);
  assert.equal(slaDeadline(undefined), null);
  assert.equal(slaDeadline({ status: 'RESOLVED', resolutionDueAt: iso(HOUR) }), null);
  assert.equal(slaDeadline({ status: 'PENDING' }), null);

  const pendingAssigned = slaDeadline({
    status: 'PENDING',
    assignedAt: iso(-2 * HOUR),
    createdAt: iso(-5 * HOUR),
    responseDueAt: iso(HOUR),
    resolutionDueAt: iso(8 * HOUR),
  });
  assert.equal(pendingAssigned.kind, 'resolution');
  assert.equal(pendingAssigned.label, 'Resolution');
  assert.equal(pendingAssigned.startedAt, NOW - 2 * HOUR);

  const fromCreated = slaDeadline({
    status: 'IN_PROGRESS',
    createdAt: iso(-6 * HOUR),
    resolutionDueAt: iso(6 * HOUR),
  });
  assert.equal(fromCreated.kind, 'resolution');
  assert.equal(fromCreated.startedAt, NOW - 6 * HOUR);
});

test('slaState handles zero remaining, missing startedAt, and non-positive window', () => {
  const exactZero = slaState(
    {
      status: 'PENDING',
      createdAt: iso(-10 * HOUR),
      responseDueAt: iso(0),
    },
    NOW,
  );
  assert.equal(exactZero.tone, 'overdue');
  assert.equal(exactZero.text, 'Response overdue by 0m');

  const defaultWindow = slaState(
    {
      status: 'IN_PROGRESS',
      resolutionDueAt: iso(2 * HOUR),
    },
    NOW,
  );
  assert.equal(defaultWindow.tone, 'warning');
  assert.equal(defaultWindow.text, 'Resolution due in 2h');

  const nonPositiveWindow = slaState(
    {
      status: 'IN_PROGRESS',
      slaCycleStartedAt: iso(4 * HOUR),
      resolutionDueAt: iso(2 * HOUR),
    },
    NOW,
  );
  assert.equal(nonPositiveWindow.tone, 'warning');
});

test('formatDueDate returns empty string for invalid or missing inputs and formats valid dates', () => {
  assert.equal(formatDueDate(null), '');
  assert.equal(formatDueDate(undefined), '');
  assert.equal(formatDueDate(''), '');
  assert.equal(formatDueDate('not-a-date'), '');

  const value = '2026-03-15T10:30:00.000Z';
  const expected = new Date(value).toLocaleString('en-ZA', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
  assert.equal(formatDueDate(value), expected);
  assert.ok(formatDueDate(value, 'en-US').includes('2026'));
});
