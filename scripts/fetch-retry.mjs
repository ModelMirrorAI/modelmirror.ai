// fetch() for the build's data fetches, retrying what a second try can fix: a
// network error, a 429, or a 5xx from the host. Any other status is returned at
// once, so a missing file still fails the build on the first answer. After the
// last attempt the error or the response is handed back as it came, and the
// caller fails closed on it.
const ATTEMPTS = 4;
// Waits double from this base: 2 s, 4 s, 8 s. A test may shorten it.
const BASE_DELAY_MS = Number(process.env.FETCH_RETRY_BASE_MS ?? 2000);

const transient = (status) => status === 429 || status >= 500;

export async function fetchRetry(url, init) {
  for (let attempt = 1; ; attempt++) {
    let failure;
    try {
      const r = await fetch(url, init);
      if (!transient(r.status) || attempt === ATTEMPTS) return r;
      failure = `${r.status}`;
      await r.body?.cancel();
    } catch (err) {
      if (attempt === ATTEMPTS) throw err;
      failure = err.cause?.code ?? err.message;
    }
    const delay = BASE_DELAY_MS * 2 ** (attempt - 1);
    console.warn(`retrying ${url} in ${delay} ms after ${failure} (attempt ${attempt} of ${ATTEMPTS})`);
    await new Promise((resolve) => setTimeout(resolve, delay));
  }
}
