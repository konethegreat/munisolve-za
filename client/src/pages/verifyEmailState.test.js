import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyDigitInput,
  createEmptyDigits,
  isOtpComplete,
  shouldAutoSubmitOtp,
} from './verifyEmailState.js';

test('createEmptyDigits returns a fresh 6-element empty string array', () => {
  const first = createEmptyDigits();
  const second = createEmptyDigits();
  assert.deepEqual(first, ['', '', '', '', '', '']);
  assert.notEqual(first, second);
});

test('applyDigitInput handles single digit entry and advances focus', () => {
  const result = applyDigitInput(createEmptyDigits(), 0, '4a');
  assert.deepEqual(result, {
    nextDigits: ['4', '', '', '', '', ''],
    nextFocusIndex: 1,
  });

  const lastResult = applyDigitInput(['1', '2', '3', '4', '5', ''], 5, '6');
  assert.deepEqual(lastResult, {
    nextDigits: ['1', '2', '3', '4', '5', '6'],
    nextFocusIndex: null,
  });

  const clearResult = applyDigitInput(['1', '', '', '', '', ''], 0, '');
  assert.deepEqual(clearResult, {
    nextDigits: ['', '', '', '', '', ''],
    nextFocusIndex: null,
  });
});

test('applyDigitInput fills multi-digit paste from target index and clamps focus', () => {
  const fullPaste = applyDigitInput(createEmptyDigits(), 0, '12-34 56');
  assert.deepEqual(fullPaste, {
    nextDigits: ['1', '2', '3', '4', '5', '6'],
    nextFocusIndex: 5,
  });

  const offsetPaste = applyDigitInput(['9', '', '', '', '', ''], 2, '78901');
  assert.deepEqual(offsetPaste, {
    nextDigits: ['9', '', '7', '8', '9', '0'],
    nextFocusIndex: 5,
  });
});

test('shouldAutoSubmitOtp returns true only when all 6 digits are filled and idle', () => {
  const full = ['1', '2', '3', '4', '5', '6'];
  const partial = ['1', '2', '3', '', '5', '6'];

  assert.equal(isOtpComplete(full), true);
  assert.equal(isOtpComplete(partial), false);
  assert.equal(shouldAutoSubmitOtp({ digits: full, loading: false, verified: false }), true);
  assert.equal(shouldAutoSubmitOtp({ digits: partial, loading: false, verified: false }), false);
  assert.equal(shouldAutoSubmitOtp({ digits: full, loading: true, verified: false }), false);
  assert.equal(shouldAutoSubmitOtp({ digits: full, loading: false, verified: true }), false);
});
