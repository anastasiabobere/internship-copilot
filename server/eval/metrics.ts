export interface AdResult {
  expected: string[];
  found: string[];
}

export const missing = ({ expected, found }: AdResult) => expected.filter((s) => !found.includes(s));
export const extra = ({ expected, found }: AdResult) => found.filter((s) => !expected.includes(s));

const ratio = (part: number, whole: number) => (whole === 0 ? null : part / whole);

/**
 * Precision: of the skills the AI found, how many are correct.
 * Recall: of the correct skills, how many the AI found.
 * Counted over all ads together. Null means there was nothing to measure.
 */
export function measure(results: AdResult[]) {
  const count = (pick: (result: AdResult) => string[]) =>
    results.reduce((sum, result) => sum + pick(result).length, 0);
  const found = count((result) => result.found);
  const expected = count((result) => result.expected);
  const correct = found - count(extra);
  return {
    correct,
    found,
    expected,
    precision: ratio(correct, found),
    recall: ratio(correct, expected),
  };
}
