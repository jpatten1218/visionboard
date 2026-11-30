/** PostgREST caps a response at a thousand rows; history outgrows that. */
const PAGE = 1000;

/**
 * Every row of a query, fetched a page at a time. The query must have a
 * stable order — a date alone is not enough, since many rows share one — so
 * callers sort by their date and then by id.
 */
export async function allRows<T>(
  context: string,
  page: (
    from: number,
    to: number,
  ) => PromiseLike<{ data: unknown; error: { message: string } | null }>,
): Promise<T[]> {
  const rows: T[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await page(from, from + PAGE - 1);
    if (error) throw new Error(`${context}: ${error.message}`);
    const batch = (data ?? []) as T[];
    rows.push(...batch);
    if (batch.length < PAGE) return rows;
  }
}
