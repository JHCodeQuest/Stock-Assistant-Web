const GITHUB_PAGES_BASENAME = '/Stock-Assistant-Web';

export function getRouterBasename(pathname: string): string {
  if (
    pathname === GITHUB_PAGES_BASENAME ||
    pathname.startsWith(`${GITHUB_PAGES_BASENAME}/`)
  ) {
    return GITHUB_PAGES_BASENAME;
  }
  return '/';
}
