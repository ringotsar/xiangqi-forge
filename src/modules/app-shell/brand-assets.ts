/**
 * Brand asset URLs shared by the application shell.
 *
 * @remarks
 * The version query on the logo URL is the manual cache-busting version of
 * the asset (see `_headers`: the SVG is cached a day with stale-while-
 * revalidate, so a logo change must bump the version, not just overwrite the
 * file). Runtime components import {@link LOGO_SVG_URL} instead of repeating
 * the literal; static HTML and design-system sources cannot import from `src/`
 * (`index.html`, `apps/design-system/index.html`, `apps/design-system/src/App.tsx`,
 * `apps/design-system/src/sections/BrandSection.tsx`,
 * `apps/design-system/src/sections/ComparisonsLab.tsx`), so they keep the
 * literal URL and must be bumped together with this constant (guarded by
 * `src/tests/design-system-build.test.ts`).
 *
 * @packageDocumentation
 */

/** Versioned logo URL rendered by every shell header (home, sidebar, mobile). */
export const LOGO_SVG_URL = '/images/logo_circle.svg?v=20261226';
