/**
 * Small, dependency-free string helpers shared by the app, the core package and
 * the CI scripts.
 *
 * @remarks
 * Pure ES2022: no DOM, no Node builtin, no React. The web bundle, the native
 * shells and the deployment verifier all import the same implementation rather
 * than growing their own copies.
 *
 * @packageDocumentation
 */

/**
 * Removes the trailing `/` characters of a string in linear time.
 *
 * @remarks
 * Deliberately not `value.replace(/\/+$/, '')`: on a long run of slashes that is
 * not at the end of the string, the regex engine restarts the match at every
 * position and the cost becomes quadratic — SonarQube reports it as S5852, a
 * "slow regular expression". A server URL pasted into a settings field is
 * attacker-controlled text, so the loop is the safe primitive.
 *
 * @param value - Any string, typically a URL or a path
 * @returns The same string without its trailing slashes (`"/"` becomes `""`)
 */
export function trimTrailingSlashes(value: string): string {
  let end = value.length;
  while (end > 0 && value.charAt(end - 1) === '/') {
    end -= 1;
  }
  return value.slice(0, end);
}
