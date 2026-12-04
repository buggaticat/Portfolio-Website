// The resume PDF travels beyond the site, so it must never carry an email address or a phone
// number: contact is GitHub and LinkedIn only (PLAN.md §9).

const email = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g;
// A run of digits, spaces, hyphens and brackets on one line. Dots end a run, so decimals like
// "0.86 0.77" are not joined into one long number.
const digitRun = /[+(]*\d[\d ()-]{6,}\d/g;
// Eight-digit runs that are dates or year ranges, not phone numbers.
const dateLike = /^\d{4}-\d{2}-\d{2}$|^\d{4} ?- ?\d{4}$/;

/** Every email address or phone-like number in `text`, in order of appearance. */
export function findContactLeaks(text: string): string[] {
  const phones = [...text.matchAll(digitRun)]
    .map((m) => m[0].trim())
    .filter((run) => run.replace(/\D/g, '').length >= 8 && !dateLike.test(run));
  const emails = [...text.matchAll(email)].map((m) => m[0]);
  return [...emails, ...phones];
}
