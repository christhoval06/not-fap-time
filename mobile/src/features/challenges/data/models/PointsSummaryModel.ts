export const PointsSummaryModel = {
  fromRaw(raw: Record<string, unknown> | undefined): number {
    const total = raw?.total;
    return typeof total === 'number' && Number.isFinite(total) ? total : 0;
  },
};
