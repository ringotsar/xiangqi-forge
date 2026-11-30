/**
 * Defines the semantic interface tokens (light/dark) for the warm charte palette.
 *
 * @remarks
 * Option B2 of the tokens plan (`C-09` / issue #207): the semantic interface
 * tokens (`surface.*`, `text.*`, `border.*`, `brand.*`) are described in pure
 * TypeScript so the charter (`docs/reference/design-system.html`, §3.1–§3.5),
 * `src/index.css` (`@theme` + `.dark`) and this catalog cannot drift apart.
 * `src/tests/design-tokens.test.ts` verifies that every token below has both
 * appearances and that the CSS variables published in `src/index.css` match
 * these names and values exactly.
 *
 * Values tagged `home-existing` come from `src/modules/app-shell/HomeScreen.tsx`
 * and are not yet published in the charter; they are ratified here so the lot 4
 * migration can drop every arbitrary `bg-[#…]` from the reference screen. The
 * charter keeps its final say: adjust the value together with the charter when
 * it is ratified (lot 5). Opacities currently applied at call sites
 * (`/90`, `/85`, `/80`, …) are intentionally not part of the token: `@theme`
 * stores the opaque colour and components apply the opacity modifier.
 *
 * The cold `slate` surfaces of the app shell (`index.html`, `App.tsx`, setup and
 * board screens) are deliberately out of scope (decision A1): they stay on
 * Tailwind's built-in `slate-*` palette until their own migration is decided.
 *
 * @packageDocumentation
 */

/** Canonical dotted name of an interface token, mirroring the charter (`surface.card`). */
export type UiInterfaceTokenName =
  | 'brand.accent'
  | 'brand.cinnabar'
  | 'brand.cinnabar.end'
  | 'brand.cinnabar.start'
  | 'brand.highlight'
  | 'brand.ink'
  | 'border.badge.warm'
  | 'border.warm'
  | 'border.warm.muted'
  | 'border.warm.strong'
  | 'surface.badge.warm'
  | 'surface.card'
  | 'surface.card.hover'
  | 'surface.card.muted'
  | 'surface.card.muted.hover'
  | 'surface.paper'
  | 'surface.paper.end'
  | 'surface.sheet'
  | 'surface.sheet.item'
  | 'surface.sheet.item.hover'
  | 'text.accroche'
  | 'text.primary'
  | 'text.secondary';

/** A single interface token with its light and dark appearance. */
export interface UiInterfaceToken {
  /** Canonical dotted name from the charter (e.g. `surface.card`). */
  readonly name: UiInterfaceTokenName;
  /** CSS custom property emitted by `src/index.css` (e.g. `--color-surface-card`). */
  readonly cssVariable: `--color-${string}`;
  /** Opaque hex value for the light appearance. */
  readonly light: string;
  /** Opaque hex value for the dark appearance. */
  readonly dark: string;
  /** Intended usage, as documented in the charter. */
  readonly usage: string;
  /** Charter section that publishes the value(s), or `home-existing` for unpublished HomeScreen values. */
  readonly source: string;
}

const cssVariableFor = (name: UiInterfaceTokenName): `--color-${string}` =>
  `--color-${name.replaceAll('.', '-')}`;

const defineToken = (
  name: UiInterfaceTokenName,
  light: string,
  dark: string,
  usage: string,
  source: string,
): UiInterfaceToken => ({ name, cssVariable: cssVariableFor(name), light, dark, usage, source });

/**
 * Interface semantic tokens for the warm charte palette.
 *
 * @remarks
 * `brand.*` steps are identical in both appearances because the principal
 * action gradient is the same in light and dark (charter §3.5). `brand.accent`
 * carries the appearance-dependent brand ornament (losange/points): `#C81D24`
 * in light, `#EF4444` in dark (charter §3.3 « Accueil sombre »).
 */
export const UI_INTERFACE_TOKENS: readonly UiInterfaceToken[] = [
  defineToken(
    'brand.accent',
    '#c81d24',
    '#ef4444',
    'Losange et points du nom de marque sur accueil sombre (identique à brand.cinnabar en clair)',
    '§3.1 / §3.3',
  ),
  defineToken(
    'brand.cinnabar',
    '#c81d24',
    '#c81d24',
    'Losange et points du nom de marque en clair ; étape centrale du dégradé de l’action principale',
    '§3.1',
  ),
  defineToken(
    'brand.cinnabar.end',
    '#b80d14',
    '#b80d14',
    'Fin du dégradé de l’action principale',
    '§3.1',
  ),
  defineToken(
    'brand.cinnabar.start',
    '#dc2626',
    '#dc2626',
    'Début du dégradé de l’action principale',
    '§3.1',
  ),
  defineToken(
    'brand.highlight',
    '#ef4444',
    '#ef4444',
    'Début du dégradé de l’action principale au survol',
    'home-existing',
  ),
  defineToken(
    'brand.ink',
    '#0f172a',
    '#f8fafc',
    'Nom de marque et textes principaux de l’accueil (texte clair en sombre)',
    '§3.1 / §3.3 / §3.5',
  ),
  defineToken(
    'border.badge.warm',
    '#f3dfbe',
    '#f5d6a7',
    'Bordure de la pastille d’icône des cartes secondaires',
    'home-existing',
  ),
  defineToken(
    'border.warm',
    '#e6ddd0',
    '#263145',
    'Bordures fines des cartes secondaires et des capsules (1 px)',
    '§3.2 / §3.3 / §3.5',
  ),
  defineToken(
    'border.warm.muted',
    '#ddd3c3',
    '#283449',
    'Bordure du bouton « Plus » (1 px)',
    '§3.2 / §3.3',
  ),
  defineToken(
    'border.warm.strong',
    '#e6ddd0',
    '#2a3548',
    'Bordure des capsules de thème et de langue (identique à border.warm en clair)',
    '§3.2 / §3.3',
  ),
  defineToken(
    'surface.badge.warm',
    '#fdf0da',
    '#fde6c4',
    'Pastille circulaire des icônes des cartes secondaires',
    '§3.2 / §3.3',
  ),
  defineToken(
    'surface.card',
    '#fffdf9',
    '#141c2b',
    'Cartes d’actions secondaires et capsules d’en-tête',
    '§3.2 / §3.3 / §3.5',
  ),
  defineToken(
    'surface.card.hover',
    '#ffffff',
    '#1a2436',
    'Fond au survol des cartes secondaires et des capsules',
    '§3.2 / §3.3',
  ),
  defineToken(
    'surface.card.muted',
    '#ede6da',
    '#1e293b',
    'Bouton tertiaire (••• Plus) et action discrète ou indisponible',
    '§3.2 / §3.5',
  ),
  defineToken(
    'surface.card.muted.hover',
    '#e5ddd0',
    '#1b2538',
    'Fond au survol du bouton tertiaire (••• Plus)',
    'home-existing / §3.3',
  ),
  defineToken(
    'surface.paper',
    '#faf6ee',
    '#0b111e',
    'Fond général parchemin / papier de riz (premier arrêt du dégradé de repli)',
    '§3.2 / §3.3',
  ),
  defineToken(
    'surface.paper.end',
    '#f4ede0',
    '#070b14',
    'Fin du dégradé du fond général',
    '§3.2 / §3.3',
  ),
  defineToken(
    'surface.sheet',
    '#fffdf9',
    '#0f172a',
    'Fenêtre / tiroir « Plus » (même surface que les cartes en clair)',
    '§3.2 / §3.3',
  ),
  defineToken(
    'surface.sheet.item',
    '#faf6ee',
    '#141c2b',
    'Éléments de la fenêtre « Plus »',
    '§3.2 / §3.3',
  ),
  defineToken(
    'surface.sheet.item.hover',
    '#f4ede0',
    '#1c273b',
    'Fond au survol des éléments de la fenêtre « Plus »',
    '§3.2 / home-existing',
  ),
  defineToken(
    'text.accroche',
    '#3f4652',
    '#cbd5e1',
    'Accroche sous le nom de marque (slate-300 en sombre)',
    '§3.2 / §3.3',
  ),
  defineToken(
    'text.primary',
    '#0f172a',
    '#f8fafc',
    'Titres de cartes, nom de l’application',
    '§3.2 / §3.5',
  ),
  defineToken(
    'text.secondary',
    '#475569',
    '#cbd5e1',
    'Descriptions des cartes secondaires (slate-300 en sombre)',
    '§3.2 / §3.5',
  ),
];

/** Lookup table for the interface tokens, keyed by canonical name. */
export const UI_INTERFACE_TOKEN_MAP: Readonly<Record<UiInterfaceTokenName, UiInterfaceToken>> =
  Object.fromEntries(UI_INTERFACE_TOKENS.map((token) => [token.name, token])) as Record<
    UiInterfaceTokenName,
    UiInterfaceToken
  >;
