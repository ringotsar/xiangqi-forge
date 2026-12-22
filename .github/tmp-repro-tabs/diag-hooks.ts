
// ---------------------------------------------------------------------------
// TEMPORARY diagnostic, appended to e2e/mobile-layout.spec.ts by
// .github/workflows/tmp-repro-tabs.yml (in the runner's checkout only). It only
// observes: the pointer, the language drawer and the dictionary downloads.
// ---------------------------------------------------------------------------
type TabsDiagHost = { tabsNetwork?: string[] };

test.beforeEach(async ({ page }, testInfo) => {
  const network: string[] = [];
  (testInfo as unknown as TabsDiagHost).tabsNetwork = network;
  const started = Date.now();
  const note = (text: string) => network.push(`+${Date.now() - started}ms ${text}`);
  const dictionary = /\/assets\/(?:fr|de|es|ru|vi|zh-CN|zh-TW)-[\w-]+\.js$/;
  const file = (url: string) => url.slice(url.lastIndexOf('/') + 1);
  page.on('request', (r) => {
    if (dictionary.test(r.url())) note(`request ${file(r.url())}`);
  });
  page.on('requestfinished', (r) => {
    if (dictionary.test(r.url())) note(`finished ${file(r.url())}`);
  });
  page.on('requestfailed', (r) => {
    if (dictionary.test(r.url()))
      note(`FAILED ${file(r.url())} ${r.failure()?.errorText ?? ''}`);
  });
  page.on('pageerror', (error) => note(`pageerror ${error.message}`));

  await page.addInitScript(() => {
    type Press = { target: string; at: number; optionTop: number | null };
    const state = {
      events: [] as string[],
      down: null as Press | null,
      up: null as Press | null,
      click: null as string | null,
      slideEnd: null as number | null,
      scrolls: 0,
    };
    const now = () => Math.round(performance.now());
    const add = (text: string) => {
      state.events.push(`${now()} ${text}`);
      if (state.events.length > 400) state.events.shift();
    };
    const listOpen = () => document.querySelector('[role=listbox]') !== null;
    const describe = (node: EventTarget | null): string => {
      if (node === document) return 'document';
      if (!(node instanceof Element)) return 'window';
      const option = node.closest('[role=option]');
      if (option) return option.getAttribute('data-testid') ?? 'option';
      if (node.closest('[role=listbox]')) return 'listbox';
      if (node.classList.contains('dropdown-popover')) return 'drawer';
      if (node.classList.contains('z-[55]')) return 'language-backdrop';
      return (
        node.closest('[data-testid]')?.getAttribute('data-testid') ?? node.tagName.toLowerCase()
      );
    };
    const optionTop = () => {
      const option = document.querySelector('[data-testid="language-option-zh-CN"]');
      return option ? Math.round(option.getBoundingClientRect().top) : null;
    };
    for (const type of ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'click']) {
      window.addEventListener(
        type,
        (event) => {
          const target = describe(event.target);
          const top = optionTop();
          add(`${type} ${target} y=${Math.round((event as MouseEvent).clientY)} zhTop=${top}`);
          if (!listOpen()) return;
          const press = { target, at: now(), optionTop: top };
          // The last press wins: an earlier one may have been blocked and retried by Playwright.
          if (type === 'pointerdown') state.down = press;
          if (type === 'pointerup') state.up = press;
          if (type === 'click') state.click = target;
        },
        { capture: true, passive: true },
      );
    }
    for (const type of ['transitionstart', 'transitionend', 'transitioncancel']) {
      window.addEventListener(
        type,
        (event) => {
          const node = event.target;
          if (!(node instanceof HTMLElement) || !node.classList.contains('dropdown-popover')) return;
          const property = (event as TransitionEvent).propertyName;
          add(`${type} drawer ${property} open=${node.dataset['open']} zhTop=${optionTop()}`);
          if (type === 'transitionend' && property === 'transform' && node.dataset['open'] === 'true')
            state.slideEnd ??= now();
        },
        { capture: true, passive: true },
      );
    }
    window.addEventListener(
      'scroll',
      (event) => {
        const node = event.target;
        const top = node instanceof Element ? node.scrollTop : window.scrollY;
        add(`scroll ${describe(node)} scrollTop=${Math.round(top)}`);
        if (listOpen()) state.scrolls += 1;
      },
      { capture: true, passive: true },
    );
    for (const type of ['mouseover', 'focusin']) {
      window.addEventListener(
        type,
        (event) => {
          const target = describe(event.target);
          if (target.startsWith('language-') || target === 'listbox') add(`${type} ${target}`);
        },
        { capture: true, passive: true },
      );
    }
    new MutationObserver((records) => {
      for (const record of records) {
        const node = record.target as HTMLElement;
        if (record.attributeName === 'lang') add(`html lang=${document.documentElement.lang}`);
        else add(`data-open=${node.dataset['open']} zhTop=${optionTop()}`);
      }
    }).observe(document, {
      subtree: true,
      attributes: true,
      attributeFilter: ['data-open', 'lang'],
    });
    Object.assign(window, {
      tabsDiag: () => ({
        events: state.events,
        summary: {
          down: state.down,
          up: state.up,
          click: state.click,
          slideEnd: state.slideEnd,
          early: state.down ? state.slideEnd === null || state.down.at < state.slideEnd : null,
          msAfterSlideEnd:
            state.down && state.slideEnd !== null ? state.down.at - state.slideEnd : null,
          scrolls: state.scrolls,
          lang: document.documentElement.lang,
        },
      }),
    });
  });
});

test.afterEach(async ({ page }, testInfo) => {
  const data = await page
    .evaluate(() => (window as unknown as { tabsDiag?: () => object }).tabsDiag?.() ?? {})
    .catch((error: Error) => ({ error: error.message }));
  await testInfo.attach('tabs-diag', {
    body: JSON.stringify({
      ...data,
      network: (testInfo as unknown as TabsDiagHost).tabsNetwork ?? [],
    }),
    contentType: 'application/json',
  });
});
