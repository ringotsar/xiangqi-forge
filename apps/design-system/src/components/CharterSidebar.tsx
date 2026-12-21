/**
 * Collapsible sidebar table of contents tracking the currently visible section
 * with `aria-current="location"` and accessible disclosure controls.
 *
 * @packageDocumentation
 */
import React, { useEffect, useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { FOCUS_OUTLINE_CLASS } from '@xiangqi-forge/ui';

/** One table-of-contents link item. */
export interface TocItem {
  /** Target element `id` without leading `#`. */
  readonly id: string;
  /** Visible French label. */
  readonly label: string;
}

/** One top-level TOC section with optional collapsible subsections. */
export interface TocGroup {
  /** Target element `id` of the section heading. */
  readonly id: string;
  /** Visible French heading label. */
  readonly label: string;
  /** DOM `id` used for `aria-controls` on the child list. */
  readonly panelId: string;
  /** Optional nested subsection links. */
  readonly children?: readonly TocItem[];
}

/** Props accepted by {@link CharterSidebar}. */
export interface CharterSidebarProps {
  /** Ordered list of sections displayed in the sidebar. */
  readonly groups: readonly TocGroup[];
}

/** Sticky navigation sidebar matching the charter TOC accessibility contract. */
export const CharterSidebar: React.FC<CharterSidebarProps> = ({ groups }) => {
  const [activeId, setActiveId] = useState<string>(groups[0]?.id ?? '');
  const [expanded, setExpanded] = useState<Readonly<Record<string, boolean>>>(() =>
    Object.fromEntries(groups.map((group) => [group.panelId, group.id === 'fondations'])),
  );

  useEffect(() => {
    if (typeof IntersectionObserver !== 'function') return;
    const ids = groups.flatMap((group) => [
      group.id,
      ...(group.children?.map((child) => child.id) ?? []),
    ]);
    const elements = ids
      .map((id) => document.getElementById(id))
      .filter((element): element is HTMLElement => element !== null);
    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.find((entry) => entry.isIntersecting);
        if (!visible) return;
        const id = visible.target.id;
        setActiveId(id);
        const owner = groups.find(
          (group) => group.id === id || group.children?.some((child) => child.id === id),
        );
        if (owner) {
          setExpanded((prev) => (prev[owner.panelId] ? prev : { ...prev, [owner.panelId]: true }));
        }
      },
      { rootMargin: '-12% 0px -70% 0px', threshold: 0 },
    );

    for (const element of elements) observer.observe(element);
    return () => observer.disconnect();
  }, [groups]);

  return (
    <aside className="charter-sidebar" aria-label="Table des matières">
      <nav
        id="charter-toc"
        className="section-index"
        aria-label="Sections et exemples de la charte"
      >
        <div className="mb-4 flex items-center gap-3">
          <img
            src="/logo_circle.svg"
            alt=""
            width={36}
            height={36}
            className="h-9 w-9 shrink-0 rounded-full"
          />
          <div className="min-w-0">
            <div className="text-sm font-bold text-text-primary">Xiangqi Forge</div>
            <div className="text-xs text-text-secondary">Charte graphique</div>
          </div>
        </div>
        <ul className="space-y-1 text-sm">
          {groups.map((group) => {
            const isOpen = Boolean(expanded[group.panelId]);
            const hasActiveChild = group.children?.some((child) => child.id === activeId) ?? false;
            return (
              <li key={group.id} className="toc-group">
                <div className="flex items-center gap-1">
                  <a
                    href={`#${group.id}`}
                    aria-current={activeId === group.id ? 'location' : undefined}
                    data-active-branch={hasActiveChild ? 'true' : undefined}
                    className={`flex-1 rounded-lg px-2 py-1.5 font-medium transition-colors hover:bg-surface-card-muted ${FOCUS_OUTLINE_CLASS} ${
                      activeId === group.id || hasActiveChild
                        ? 'text-brand-accent font-semibold'
                        : 'text-text-primary'
                    }`}
                  >
                    {group.label}
                  </a>
                  {group.children && group.children.length > 0 && (
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={group.panelId}
                      aria-label={`${isOpen ? 'Replier' : 'Déplier'} ${group.label}`}
                      onClick={() =>
                        setExpanded((prev) => ({ ...prev, [group.panelId]: !prev[group.panelId] }))
                      }
                      className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-text-secondary hover:bg-surface-card-muted ${FOCUS_OUTLINE_CLASS}`}
                    >
                      {isOpen ? (
                        <ChevronDown className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <ChevronRight className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                  )}
                </div>
                {group.children && group.children.length > 0 && (
                  <ul
                    id={group.panelId}
                    hidden={!isOpen}
                    className="mt-0.5 space-y-0.5 border-l border-border-warm pl-3 ml-2"
                  >
                    {group.children.map((child) => (
                      <li key={child.id}>
                        <a
                          href={`#${child.id}`}
                          aria-current={activeId === child.id ? 'location' : undefined}
                          className={`block rounded-md px-2 py-1 text-xs transition-colors hover:bg-surface-card-muted ${FOCUS_OUTLINE_CLASS} ${
                            activeId === child.id
                              ? 'text-brand-accent font-semibold'
                              : 'text-text-secondary'
                          }`}
                        >
                          {child.label}
                        </a>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
      </nav>
    </aside>
  );
};
