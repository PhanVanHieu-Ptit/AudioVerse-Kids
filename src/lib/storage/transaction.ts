/** Abort on validation, synchronous API errors, quota errors, or failed requests. */
export async function commitTransaction<T>(
  transaction: { done: Promise<unknown>; abort: () => void },
  operation: () => Promise<T>,
): Promise<T> {
  // Observe rejection immediately, including when a request fails before awaiting done.
  void transaction.done.catch(() => undefined);
  try {
    const result = await operation();
    await transaction.done;
    return result;
  } catch (error) {
    try {
      transaction.abort();
    } catch {
      /* Already aborted or finished. */
    }
    await transaction.done.catch(() => undefined);
    throw error;
  }
}
