export function canSearchAddress(address) {
  return typeof address === 'string' && address.trim().length >= 2;
}

export function normalizeAddressSuggestions(results) {
  return Array.isArray(results) ? results : [];
}

export function getVisibleAddressSuggestions(address, suggestions) {
  if (!canSearchAddress(address)) return [];
  return Array.isArray(suggestions) ? suggestions : [];
}

export function parseAddressSelection(result) {
  return {
    address: result?.display_name || '',
    latitude: result?.lat != null ? parseFloat(result.lat) : null,
    longitude: result?.lon != null ? parseFloat(result.lon) : null,
  };
}
