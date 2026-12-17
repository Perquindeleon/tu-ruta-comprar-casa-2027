export interface ZipLookupResult {
  valid: boolean;
  jurisdiction: string | null;
  reason?: 'invalid_format' | 'unknown_zip';
}

const ZIP_RANGE_TABLE: Array<[number, number, string]> = [
  [6, 7, 'PR'],
  [9, 9, 'PR'],
  [10, 27, 'MA'],
  [28, 29, 'RI'],
  [30, 38, 'NH'],
  [39, 49, 'ME'],
  [50, 59, 'VT'],
  [60, 69, 'CT'],
  [70, 89, 'NJ'],
  [100, 149, 'NY'],
  [150, 196, 'PA'],
  [197, 199, 'DE'],
  [200, 200, 'DC'],
  [201, 201, 'VA'],
  [202, 205, 'DC'],
  [206, 219, 'MD'],
  [220, 246, 'VA'],
  [247, 268, 'WV'],
  [270, 289, 'NC'],
  [290, 299, 'SC'],
  [300, 319, 'GA'],
  [320, 349, 'FL'],
  [350, 369, 'AL'],
  [370, 385, 'TN'],
  [386, 397, 'MS'],
  [398, 399, 'GA'],
  [400, 427, 'KY'],
  [430, 459, 'OH'],
  [460, 479, 'IN'],
  [480, 499, 'MI'],
  [500, 528, 'IA'],
  [530, 549, 'WI'],
  [550, 567, 'MN'],
  [569, 569, 'DC'],
  [570, 577, 'SD'],
  [580, 588, 'ND'],
  [590, 599, 'MT'],
  [600, 629, 'IL'],
  [630, 658, 'MO'],
  [660, 679, 'KS'],
  [680, 693, 'NE'],
  [700, 714, 'LA'],
  [716, 729, 'AR'],
  [733, 733, 'TX'],
  [730, 749, 'OK'],
  [750, 799, 'TX'],
  [800, 816, 'CO'],
  [820, 831, 'WY'],
  [832, 838, 'ID'],
  [840, 847, 'UT'],
  [850, 865, 'AZ'],
  [870, 884, 'NM'],
  [885, 885, 'TX'],
  [889, 898, 'NV'],
  [900, 961, 'CA'],
  [967, 968, 'HI'],
  [970, 979, 'OR'],
  [980, 994, 'WA'],
  [995, 999, 'AK'],
];

/**
 * Resolves a 5-digit US/DC/PR ZIP code (preserving leading zeros) to its USPS code.
 * Rejects malformed inputs ('abc', '123') and unassigned codes ('00000', '99999').
 */
export function resolveJurisdictionFromZip(rawZip: string): ZipLookupResult {
  const clean = rawZip.trim();
  if (!/^\d{5}$/.test(clean)) {
    return { valid: false, jurisdiction: null, reason: 'invalid_format' };
  }
  if (clean === '00000' || clean === '99999') {
    return { valid: false, jurisdiction: null, reason: 'unknown_zip' };
  }

  const prefix3 = Number.parseInt(clean.slice(0, 3), 10);
  for (const [min, max, code] of ZIP_RANGE_TABLE) {
    if (prefix3 >= min && prefix3 <= max) {
      return { valid: true, jurisdiction: code };
    }
  }

  return { valid: false, jurisdiction: null, reason: 'unknown_zip' };
}

export interface AgeValidationResult {
  valid: boolean;
  age: number | null;
}

export function validateAgeInput(rawAge: string): AgeValidationResult {
  const clean = rawAge.trim();
  if (!clean) return { valid: true, age: null };
  if (!/^\d+$/.test(clean)) return { valid: false, age: null };
  const num = Number.parseInt(clean, 10);
  if (num < 18 || num > 115) return { valid: false, age: null };
  return { valid: true, age: num };
}
