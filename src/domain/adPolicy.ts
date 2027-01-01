// One in-memory budget shared by weekly and monthly reports.
export function createAdBudget() {
  let attempts = 0;
  let next = 0;
  return (now: number, adFree: boolean) => {
    if (adFree || attempts >= 3 || now < next) return false;
    attempts++;
    next = now + 10 * 60_000;
    return true;
  };
}
export const reserveBanner = createAdBudget();
