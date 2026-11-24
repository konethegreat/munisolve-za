export function computeReportStats(reports) {
  const list = Array.isArray(reports) ? reports : [];
  return {
    total: list.length,
    pending: list.filter((r) => r.status === 'PENDING').length,
    inProgress: list.filter((r) => r.status === 'IN_PROGRESS').length,
    resolved: list.filter((r) => r.status === 'RESOLVED').length,
  };
}

export function filterReportsByStatus(reports, activeTab) {
  const list = Array.isArray(reports) ? reports : [];
  if (!activeTab || activeTab === 'ALL') {
    return list;
  }
  return list.filter((r) => r.status === activeTab);
}

export function extractReportsPayload(data) {
  if (data?.success && Array.isArray(data.data)) {
    return data.data;
  }
  return null;
}
