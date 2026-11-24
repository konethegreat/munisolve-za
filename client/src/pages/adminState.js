export function shouldLazyLoadTab({ itemsLength, loading, error }) {
  return itemsLength === 0 && !loading && !error;
}

export function resolveCollectionResponse(data, fallbackMessage) {
  if (data?.success) {
    const items = Array.isArray(data.data) ? data.data : [];
    const count = typeof data.count === 'number' ? data.count : items.length;
    return { ok: true, items, count, error: '' };
  }
  return {
    ok: false,
    items: null,
    count: null,
    error: data?.message || fallbackMessage,
  };
}
