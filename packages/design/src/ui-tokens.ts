/**
 * Defines the semantic interface tokens (light/dark) for the warm charte palette.
 *
 * @remarks
 * Option B2 of the tokens plan (`C-09` / issue #207): the semantic interface
 * tokens (`surface.*`, `text.*`, `border.*`, `brand.*`) are described in pure
 * TypeScript so the compiled design system (`apps/design-system/`, §3.1–§3.5),
 * `packages/ui/src/styles.css` (`@theme` + `.dark`) and this catalog cannot drift apart.
 * `src/tests/design-tokens.test.ts` verifies that every token below has both
 * appearances and that the CSS variables published in `packages/ui/src/styles.css` match
 * these names and values exactly.
 *
 * Opacities currently applied at call sites (`/90`, `/85`, `/80`, …) are
 * intentionally not part of the token: `@theme` stores the opaque colour and
 * components apply the opacity modifier.
 *
 * The cold `slate` surfaces of the app shell (`index.html`, `App.tsx`, setup and
 * board screens) were deliberately out of scope (decision A1) until the PMB-05
 * migration decided otherwise for the mobile board surfaces (header, action bar,
 * move strip), which now read these tokens; the remaining shell surfaces stay on
 * Tailwind's built-in `slate-*` palette until their own migration is decided.
 *
 * @packageDocumentation
 */
import rawInterfaceTokens from './data/ui-tokens.json';

/** Canonical dotted name of an interface token, mirroring the charter (`surface.card`). */
export type UiInterfaceTokenName = keyof typeof rawInterfaceTokens;

/** A single interface token with its light and dark appearance. */
export interface UiInterfaceToken {
  /** Canonical dotted name from the charter (e.g. `surface.card`). */
  readonly name: UiInterfaceTokenName;
  /** CSS custom property emitted by `packages/ui/src/styles.css` (e.g. `--color-surface-card`). */
  readonly cssVariable: `--color-${string}`;
  /** Opaque hex value for the light appearance. */
  readonly light: string;
  /** Opaque hex value for the dark appearance. */
  readonly dark: string;
  /** Intended usage, as documented in the charter. */
  readonly usage: string;
  /** Charter section(s) that publish the value(s). */
  readonly source: string;
}

const isUiInterfaceTokenName = (name: string): name is UiInterfaceTokenName =>
  Object.prototype.hasOwnProperty.call(rawInterfaceTokens, name);

const buildInterfaceTokens = (): readonly UiInterfaceToken[] => {
  const tokens: UiInterfaceToken[] = [];
  for (const name of Object.keys(rawInterfaceTokens)) {
    if (!isUiInterfaceTokenName(name)) continue;
    const spec = rawInterfaceTokens[name];
    tokens.push({
      name,
      cssVariable: `--color-${name.replaceAll('.', '-')}`,
      light: spec.light,
      dark: spec.dark,
      usage: spec.usage,
      source: spec.source,
    });
  }
  return tokens;
};

/**
 * Interface semantic tokens for the warm charte palette.
 *
 * @remarks
 * `brand.*` steps are identical in both appearances because the principal
 * action gradient is the same in light and dark (charter §3.5). `brand.accent`
 * carries the appearance-dependent brand ornament (losange/points): `#C81D24`
 * in light, `#EF4444` in dark (charter §3.3 « Accueil sombre »).
 */
export const UI_INTERFACE_TOKENS: readonly UiInterfaceToken[] = buildInterfaceTokens();

/** Lookup table for the interface tokens, keyed by canonical name. */
export const UI_INTERFACE_TOKEN_MAP: Readonly<Record<UiInterfaceTokenName, UiInterfaceToken>> =
  Object.fromEntries(UI_INTERFACE_TOKENS.map((token) => [token.name, token])) as Record<
    UiInterfaceTokenName,
    UiInterfaceToken
  >;
