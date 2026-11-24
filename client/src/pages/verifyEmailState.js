export function createEmptyDigits() {
  return ['', '', '', '', '', ''];
}

export function applyDigitInput(digits, index, value) {
  const cleaned = String(value ?? '').replace(/\D/g, '');
  const nextDigits = [...digits];

  if (cleaned.length > 1) {
    cleaned.split('').slice(0, 6).forEach((d, offset) => {
      if (index + offset < 6) {
        nextDigits[index + offset] = d;
      }
    });
    return {
      nextDigits,
      nextFocusIndex: Math.min(index + cleaned.length, 5),
    };
  }

  nextDigits[index] = cleaned;
  return {
    nextDigits,
    nextFocusIndex: cleaned && index < 5 ? index + 1 : null,
  };
}

export function isOtpComplete(digits) {
  return Array.isArray(digits) && digits.length === 6 && digits.every((d) => d !== '');
}

export function shouldAutoSubmitOtp({ digits, loading, verified }) {
  return isOtpComplete(digits) && !loading && !verified;
}
