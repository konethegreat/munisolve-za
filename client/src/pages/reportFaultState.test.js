import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canSearchAddress,
  getVisibleAddressSuggestions,
  normalizeAddressSuggestions,
  parseAddressSelection,
} from './reportFaultState.js';

test('canSearchAddress requires at least 2 non-whitespace characters', () => {
  assert.equal(canSearchAddress(''), false);
  assert.equal(canSearchAddress(' '), false);
  assert.equal(canSearchAddress('a'), false);
  assert.equal(canSearchAddress(' a '), false);
  assert.equal(canSearchAddress('ab'), true);
  assert.equal(canSearchAddress('Main Rd'), true);
  assert.equal(canSearchAddress(null), false);
});

test('normalizeAddressSuggestions returns arrays as-is and falls back to empty array', () => {
  const items = [{ display_name: '1 Main Rd' }];
  assert.deepEqual(normalizeAddressSuggestions(items), items);
  assert.deepEqual(normalizeAddressSuggestions(null), []);
  assert.deepEqual(normalizeAddressSuggestions(undefined), []);
  assert.deepEqual(normalizeAddressSuggestions('invalid'), []);
});

test('getVisibleAddressSuggestions hides stale suggestions when query is shorter than 2 chars', () => {
  const suggestions = [{ display_name: '100 Adderley St, Cape Town' }];
  assert.deepEqual(getVisibleAddressSuggestions('', suggestions), []);
  assert.deepEqual(getVisibleAddressSuggestions('a', suggestions), []);
  assert.deepEqual(getVisibleAddressSuggestions('Adderley', suggestions), suggestions);
  assert.deepEqual(getVisibleAddressSuggestions('Adderley', null), []);
});

test('parseAddressSelection extracts display_name and numeric coordinates', () => {
  assert.deepEqual(
    parseAddressSelection({
      display_name: '100 Adderley St, Cape Town',
      lat: '-33.9249',
      lon: '18.4241',
    }),
    {
      address: '100 Adderley St, Cape Town',
      latitude: -33.9249,
      longitude: 18.4241,
    },
  );

  assert.deepEqual(parseAddressSelection({}), {
    address: '',
    latitude: null,
    longitude: null,
  });
});
