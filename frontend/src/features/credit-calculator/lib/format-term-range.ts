export function formatTermRange(terms: readonly number[]) {
  const min = Math.min(...terms);
  const max = Math.max(...terms);

  return min === max ? `${max} мес.` : `${min}–${max} мес.`;
}
