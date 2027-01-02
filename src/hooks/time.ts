/**
 * A moment in the person's language and clock: the time, with the date when it is not today. `Intl`, so 14:35 or
 * 2:35 PM as the person is used to.
 */
export function formatMoment(date: Date, locale: string, now: Date = new Date()): string {
  const sameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();
  try {
    return new Intl.DateTimeFormat(locale, {
      ...(sameDay ? {} : { dateStyle: 'medium' as const }),
      timeStyle: 'short',
    }).format(date);
  } catch {
    // A locale tag the browser does not know
    return date.toLocaleTimeString();
  }
}
