import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAP_ZOOM,
  SOUTH_AFRICA_CENTER,
  STATUS_COLORS,
  categoryIcon,
  formatDate,
  getStatusColor,
  truncate,
} from './mapUtils.js';

test('map constants match South Africa defaults', () => {
  assert.deepEqual(SOUTH_AFRICA_CENTER, [-28.4793, 24.6727]);
  assert.equal(MAP_ZOOM, 6);
  assert.deepEqual(STATUS_COLORS, {
    OPEN: '#ef4444',
    PENDING: '#ef4444',
    IN_PROGRESS: '#f97316',
    RESOLVED: '#22c55e',
  });
});

test('getStatusColor returns status color or neutral gray fallback', () => {
  assert.equal(getStatusColor('OPEN'), '#ef4444');
  assert.equal(getStatusColor('PENDING'), '#ef4444');
  assert.equal(getStatusColor('IN_PROGRESS'), '#f97316');
  assert.equal(getStatusColor('RESOLVED'), '#22c55e');
  assert.equal(getStatusColor('UNKNOWN'), '#6b7280');
  assert.equal(getStatusColor(undefined), '#6b7280');
});

test('categoryIcon returns matching emoji or OTHER fallback', () => {
  assert.equal(categoryIcon('POTHOLE'), '🚧');
  assert.equal(categoryIcon('WATER_LEAK'), '💧');
  assert.equal(categoryIcon('ELECTRICITY_OUTAGE'), '⚡');
  assert.equal(categoryIcon('REFUSE_COLLECTION'), '🗑️');
  assert.equal(categoryIcon('STREETLIGHT'), '💡');
  assert.equal(categoryIcon('SEWAGE'), '🚰');
  assert.equal(categoryIcon('ILLEGAL_DUMPING'), '🗑️');
  assert.equal(categoryIcon('GRAFFITI'), '🎨');
  assert.equal(categoryIcon('PARK_MAINTENANCE'), '🌳');
  assert.equal(categoryIcon('TRAFFIC_LIGHT'), '🚦');
  assert.equal(categoryIcon('OTHER'), '🏗️');
  assert.equal(categoryIcon('UNKNOWN_CATEGORY'), '🏗️');
  assert.equal(categoryIcon(null), '🏗️');
});

test('formatDate returns standard hyphen fallback when input is missing', () => {
  assert.equal(formatDate(null), '-');
  assert.equal(formatDate(undefined), '-');
  assert.equal(formatDate(''), '-');
});

test('formatDate formats valid date strings with en-ZA options', () => {
  const iso = '2026-03-15T10:30:00.000Z';
  const expected = new Date(iso).toLocaleDateString('en-ZA', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  assert.equal(formatDate(iso), expected);
  assert.ok(formatDate(iso).includes('2026'));
});

test('truncate handles empty values, short strings, exact length, and trimming', () => {
  assert.equal(truncate(''), '');
  assert.equal(truncate(null), '');
  assert.equal(truncate(undefined), '');
  assert.equal(truncate('Short text', 20), 'Short text');
  assert.equal(truncate('Exact', 5), 'Exact');
  assert.equal(truncate('Hello   world', 8), 'Hello…');
  const longText = 'a'.repeat(120);
  assert.equal(truncate(longText), 'a'.repeat(100) + '…');
});
