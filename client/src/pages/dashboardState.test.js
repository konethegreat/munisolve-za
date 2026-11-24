import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeReportStats,
  extractReportsPayload,
  filterReportsByStatus,
} from './dashboardState.js';

const SAMPLE_REPORTS = [
  { id: '1', status: 'PENDING' },
  { id: '2', status: 'IN_PROGRESS' },
  { id: '3', status: 'RESOLVED' },
  { id: '4', status: 'PENDING' },
];

test('computeReportStats counts total and each lifecycle status', () => {
  assert.deepEqual(computeReportStats(SAMPLE_REPORTS), {
    total: 4,
    pending: 2,
    inProgress: 1,
    resolved: 1,
  });
  assert.deepEqual(computeReportStats(null), {
    total: 0,
    pending: 0,
    inProgress: 0,
    resolved: 0,
  });
});

test('filterReportsByStatus returns all reports for ALL and filters specific statuses', () => {
  assert.equal(filterReportsByStatus(SAMPLE_REPORTS, 'ALL').length, 4);
  assert.deepEqual(
    filterReportsByStatus(SAMPLE_REPORTS, 'PENDING').map((r) => r.id),
    ['1', '4'],
  );
  assert.deepEqual(
    filterReportsByStatus(SAMPLE_REPORTS, 'RESOLVED').map((r) => r.id),
    ['3'],
  );
});

test('extractReportsPayload returns array on success and null otherwise', () => {
  assert.deepEqual(extractReportsPayload({ success: true, data: SAMPLE_REPORTS }), SAMPLE_REPORTS);
  assert.equal(extractReportsPayload({ success: false, data: SAMPLE_REPORTS }), null);
  assert.equal(extractReportsPayload({ success: true, data: null }), null);
  assert.equal(extractReportsPayload(null), null);
});
