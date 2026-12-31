// Gregorian MMDD for Seollal, Buddha's Birthday and Chuseok.
// Generated with KoreanLunisolarCalendar, skipping lunar leap months.
const lunar: Record<number, string> = {
  2024: "0210 0515 0917", 2025: "0129 0505 1006", 2026: "0217 0524 0925",
  2027: "0207 0513 0915", 2028: "0127 0502 1003", 2029: "0213 0520 0922",
  2030: "0203 0509 0912", 2031: "0123 0528 1001", 2032: "0211 0516 0919",
  2033: "0131 0506 0908", 2034: "0219 0525 0927", 2035: "0208 0515 0916",
  2036: "0128 0503 1004", 2037: "0215 0522 0924", 2038: "0204 0511 0913",
  2039: "0124 0430 1002", 2040: "0212 0518 0921",
};
const special: Record<string, string> = {
  "2024-04-10": "국회의원 선거", "2024-10-01": "임시공휴일",
  "2025-01-27": "임시공휴일", "2025-06-03": "대통령 선거",
  "2026-06-03": "지방선거", "2028-04-12": "국회의원 선거",
};
const years = new Map<number, Map<string, string>>();
function build(year: number) {
  const result = new Map<string, string>();
  const substitutes = new Set<string>();
  const at = (mmdd: string, offset = 0) =>
    new Date(Date.UTC(year, +mmdd.slice(0, 2) - 1, +mmdd.slice(2) + offset));
  function add(mmdd: string, name: string, rule = "weekend", offset = 0) {
    const date = at(mmdd, offset);
    const key = date.toISOString().slice(0, 10);
    const dow = date.getUTCDay();
    const old = result.get(key);
    result.set(key, old ? old + " · " + name : name);
    if (rule !== "none" && (dow === 0 || (dow === 6 ? rule === "weekend" : !!old)))
      substitutes.add(key);
  }
  add("0101", "신정", "none");
  add("0301", "삼일절");
  if (year >= 2026) add("0501", "노동절");
  add("0505", "어린이날");
  add("0606", "현충일", "none");
  if (year >= 2026) add("0717", "제헌절");
  add("0815", "광복절");
  add("1003", "개천절");
  add("1009", "한글날");
  add("1225", "성탄절");
  if (lunar[year]) {
    const [newYear, buddha, harvest] = lunar[year].split(" ");
    add(buddha, "부처님오신날");
    for (const n of [-1, 0, 1]) {
      add(newYear, n ? "설 연휴" : "설날", "sunday", n);
      add(harvest, n ? "추석 연휴" : "추석", "sunday", n);
    }
  }
  for (const [key, name] of Object.entries(special))
    if (key.startsWith(year + "-")) result.set(key, name);
  for (const key of [...substitutes].sort()) {
    const date = new Date(key + "T00:00:00Z");
    do {
      date.setUTCDate(date.getUTCDate() + 1);
    } while (date.getUTCDay() % 6 === 0 || result.has(date.toISOString().slice(0, 10)));
    result.set(date.toISOString().slice(0, 10), result.get(key) + " 대체공휴일");
  }
  years.set(year, result);
  return result;
}
export function holiday(day: string) {
  const year = Number(day.slice(0, 4));
  if (!lunar[year]) return undefined;
  return (years.get(year) ?? build(year)).get(day);
}
