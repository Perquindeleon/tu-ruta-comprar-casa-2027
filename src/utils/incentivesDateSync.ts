import {
  FLORIDA_BUILDERS_DATA,
  getLiveIncentivesReferenceDate,
} from '../data/floridaBuildersData';
import { parseGoogleSheetBuildersCSV } from './csvParser';

export const SHARED_GOOGLE_SHEET_CSV_URL =
  'https://docs.google.com/spreadsheets/d/e/2PACX-1vTKIAYEGhmhU_UycNE7Xmg9oyVHy12018Va_2CMveWOG7Ri7EijZwpB0ix1NYyXfu6Nahhr6u0SoFUj/pub?gid=0&single=true&output=csv';

let cachedLiveDate: Date | null = null;
let inflightPromise: Promise<Date> | null = null;

export function setCachedLiveIncentivesDate(date: Date): void {
  cachedLiveDate = date;
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent('incentives-month-sync', {
        detail: { timestamp: date.getTime() },
      })
    );
  }
}

export function getInitialIncentivesDate(): Date {
  return cachedLiveDate || getLiveIncentivesReferenceDate(FLORIDA_BUILDERS_DATA, new Date());
}

export async function fetchSharedLiveIncentivesDate(): Promise<Date> {
  if (cachedLiveDate) return cachedLiveDate;
  if (typeof fetch !== 'function') {
    return getInitialIncentivesDate();
  }
  if (!inflightPromise) {
    inflightPromise = fetch(SHARED_GOOGLE_SHEET_CSV_URL, { cache: 'no-cache' })
      .then((res) => (res.ok ? res.text() : ''))
      .then((csvText) => {
        if (!csvText) return getInitialIncentivesDate();
        const parsed = parseGoogleSheetBuildersCSV(csvText);
        if (parsed && parsed.length > 0) {
          const liveDate = getLiveIncentivesReferenceDate(parsed, new Date());
          setCachedLiveIncentivesDate(liveDate);
          return liveDate;
        }
        return getInitialIncentivesDate();
      })
      .catch(() => getInitialIncentivesDate())
      .finally(() => {
        inflightPromise = null;
      });
  }
  return inflightPromise;
}
