// Change this list to your college's email domain(s).
export const CAMPUS_DOMAINS = ["rvu.edu.in"];

export const CAMPUS_HINT = `@${CAMPUS_DOMAINS[0]}`;

export function isCampusEmail(email: string): boolean {
  const e = email.trim().toLowerCase();
  const at = e.lastIndexOf("@");
  if (at < 1) return false;
  return CAMPUS_DOMAINS.includes(e.slice(at + 1));
}
