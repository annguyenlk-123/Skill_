/** Sign-in URL that brings the visitor back to `next` afterwards. */
export function loginHref(next: string) {
  return `/login?next=${encodeURIComponent(next)}`;
}
