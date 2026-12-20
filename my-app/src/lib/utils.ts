// Utility function for conditional classNames
export function cn(...classes: (string | undefined | false | null)[]): string {
  return classes.filter(Boolean).join(' ');
}

/**
 * Derive compact avatar initials from a person or team display name,
 * taking the first letter of each named person when joined with `&`.
 */
export function getInitials(name: string): string {
  if (name.includes('&')) {
    return name
      .split('&')
      .map((person) => person.trim().split(/\s+/)[0]?.[0]?.toUpperCase() ?? '')
      .filter(Boolean)
      .slice(0, 3)
      .join('');
  }
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 3)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}
