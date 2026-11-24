import test from 'node:test';
import assert from 'node:assert/strict';
import {
  countActiveFilters,
  filterMapReports,
  getReportsWithCoords,
  getUniqueCategories,
  toggleCategoryFilter,
  toggleStatusFilter,
} from './mapPageState.js';

const SAMPLE_REPORTS = [
  { id: '1', status: 'PENDING', category: 'WATER', latitude: -26.2, longitude: 28.0 },
  { id: '2', status: 'IN_PROGRESS', category: 'ROADS', latitude: '-26.1', longitude: '28.1' },
  { id: '3', status: 'RESOLVED', category: 'WATER', latitude: null, longitude: 28.2 },
  { id: '4', status: 'PENDING', category: '', latitude: 'invalid', longitude: 28.3 },
];

test('getUniqueCategories returns sorted non-empty unique categories', () => {
  assert.deepEqual(getUniqueCategories(SAMPLE_REPORTS), ['ROADS', 'WATER']);
  assert.deepEqual(getUniqueCategories(null), []);
});

test('filterMapReports filters by status and category', () => {
  assert.equal(filterMapReports(SAMPLE_REPORTS, ['ALL'], []).length, 4);
  assert.deepEqual(
    filterMapReports(SAMPLE_REPORTS, ['PENDING'], ['WATER']).map((r) => r.id),
    ['1'],
  );
  assert.deepEqual(
    filterMapReports(SAMPLE_REPORTS, ['IN_PROGRESS', 'RESOLVED'], []).map((r) => r.id),
    ['2', '3'],
  );
});

test('getReportsWithCoords keeps only reports with finite numeric coordinates', () => {
  assert.deepEqual(
    getReportsWithCoords(SAMPLE_REPORTS).map((r) => r.id),
    ['1', '2'],
  );
});

test('toggleStatusFilter switches between ALL and specific statuses', () => {
  assert.deepEqual(toggleStatusFilter(['ALL'], 'PENDING'), ['PENDING']);
  assert.deepEqual(toggleStatusFilter(['PENDING'], 'IN_PROGRESS'), ['PENDING', 'IN_PROGRESS']);
  assert.deepEqual(toggleStatusFilter(['PENDING'], 'PENDING'), ['ALL']);
  assert.deepEqual(toggleStatusFilter(['PENDING', 'IN_PROGRESS'], 'ALL'), ['ALL']);
});

test('toggleCategoryFilter adds and removes categories', () => {
  assert.deepEqual(toggleCategoryFilter([], 'WATER'), ['WATER']);
  assert.deepEqual(toggleCategoryFilter(['WATER'], 'WATER'), []);
});

test('countActiveFilters excludes ALL and sums active status and category selections', () => {
  assert.equal(countActiveFilters(['ALL'], []), 0);
  assert.equal(countActiveFilters(['ALL'], ['WATER']), 1);
  assert.equal(countActiveFilters(['PENDING', 'IN_PROGRESS'], ['WATER']), 3);
});
