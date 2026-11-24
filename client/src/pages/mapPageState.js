export function getUniqueCategories(reports) {
  const list = Array.isArray(reports) ? reports : [];
  return [...new Set(list.map((r) => r.category).filter(Boolean))].sort();
}

export function filterMapReports(reports, statusFilter, categoryFilter) {
  const list = Array.isArray(reports) ? reports : [];
  return list.filter((r) => {
    const statusOk =
      statusFilter.includes('ALL') || statusFilter.includes(r.status);
    const categoryOk =
      categoryFilter.length === 0 || categoryFilter.includes(r.category);
    return statusOk && categoryOk;
  });
}

export function getReportsWithCoords(reports) {
  const list = Array.isArray(reports) ? reports : [];
  return list.filter(
    (r) =>
      r.latitude != null &&
      r.longitude != null &&
      Number.isFinite(Number(r.latitude)) &&
      Number.isFinite(Number(r.longitude)),
  );
}

export function toggleStatusFilter(prev, value) {
  if (value === 'ALL') {
    return ['ALL'];
  }
  const next = prev.filter((s) => s !== 'ALL');
  if (next.includes(value)) {
    const remaining = next.filter((s) => s !== value);
    return remaining.length ? remaining : ['ALL'];
  }
  return [...next, value];
}

export function toggleCategoryFilter(prev, category) {
  return prev.includes(category)
    ? prev.filter((c) => c !== category)
    : [...prev, category];
}

export function countActiveFilters(statusFilter, categoryFilter) {
  const statusCount = statusFilter.includes('ALL') ? 0 : statusFilter.length;
  return statusCount + categoryFilter.length;
}
