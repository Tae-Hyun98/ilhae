export function useReportAds(_adFree: boolean) {
  return { available: false, enabled: false, busy: false, privacy: false,
    error: false, choose: async (_options = false) => {}, unitId: undefined };
}
