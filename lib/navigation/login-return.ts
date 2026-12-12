/**
 * Where to go after the next successful login. Set just before opening login, read by the route
 * guard in `app/_layout.tsx`, and cleared there once the user leaves the (auth) group, whether
 * they signed in or backed out. In memory only: a restart falls back to the normal home tab.
 */
let returnPath: string | null = null;

export function setLoginReturnPath(path: string | null): void {
  returnPath = path;
}

export function getLoginReturnPath(): string | null {
  return returnPath;
}
