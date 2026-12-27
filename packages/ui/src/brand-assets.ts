/**
 * Brand asset URLs shared by the web applications (`src/` and `apps/design-system/`).
 *
 * @remarks
 * The version query on the logo URL is the manual cache-busting version of
 * the asset (see `public/_headers`: `/images/*` is cached a day with
 * stale-while-revalidate, so a logo change must bump the version, not just
 * overwrite the file). Runtime components in both apps import
 * {@link LOGO_SVG_URL} from `@xiangqi-forge/ui` instead of repeating the
 * literal; only the two static HTML entry files (`index.html` and
 * `apps/design-system/index.html`) keep the literal URL and must be bumped
 * together with this constant (guarded by `src/tests/design-system-build.test.ts`).
 *
 * @packageDocumentation
 */

/** Versioned logo URL rendered by both the main application and the design system. */
export const LOGO_SVG_URL = '/images/logo_circle.svg?v=20261226';
