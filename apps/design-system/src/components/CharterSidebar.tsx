/**
 * Collapsible sidebar table of contents tracking the currently visible section
 * with `aria-current="location"` and accessible nested disclosure controls.
 *
 * @packageDocumentation
 */
import React, { useEffect, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { FOCUS_OUTLINE_CLASS } from '@xiangqi-forge/ui';

/** One table-of-contents link item, optionally containing nested child items. */
export interface TocItem {
  /** Target element `id` without leading `#`. */
  readonly id: string;
  /** Visible French label. */
  readonly label: string;
  /** Optional nested subsection panel ID when `children` is non-empty. */
  readonly panelId?: string;
  /** Optional nested subsection links. */
  readonly children?: readonly TocItem[];
}

/** One top-level TOC section with optional collapsible subsections. */
export interface TocGroup {
  /** Target element `id` of the section heading. */
  readonly id: string;
  /** Visible French heading label. */
  readonly label: string;
  /** DOM `id` used for `aria-controls` on the child list. */
  readonly panelId?: string;
  /** Optional nested subsection links. */
  readonly children?: readonly TocItem[];
}

/** Props accepted by {@link CharterSidebar}. */
export interface CharterSidebarProps {
  /** Ordered list of sections displayed in the sidebar. */
  readonly groups: readonly TocGroup[];
  /** Quick links to interactive charter examples shown in the collapsible footer list. */
  readonly examples?: readonly TocItem[];
}

function collectIds(items: readonly (TocGroup | TocItem)[]): string[] {
  const result: string[] = [];
  for (const item of items) {
    result.push(item.id);
    if (item.children) {
      result.push(...collectIds(item.children));
    }
  }
  return result;
}

function containsId(item: TocGroup | TocItem, targetId: string): boolean {
  if (item.id === targetId) return true;
  return item.children?.some((child) => containsId(child, targetId)) ?? false;
}

function ancestorPanelIds(items: readonly (TocGroup | TocItem)[], targetId: string): string[] {
  const panels: string[] = [];
  for (const item of items) {
    if (item.panelId && item.children && containsId(item, targetId)) {
      panels.push(item.panelId);
      panels.push(...ancestorPanelIds(item.children, targetId));
    }
  }
  return panels;
}

/** Sticky navigation sidebar matching the charter TOC accessibility contract. */
export const CharterSidebar: React.FC<CharterSidebarProps> = ({ groups, examples = [] }) => {
  const [activeId, setActiveId] = useState<string>(groups[0]?.id ?? '');
  const [expanded, setExpanded] = useState<Readonly<Record<string, boolean>>>({});

  useEffect(() => {
    const ids = collectIds(groups);
    const updateActive = (): void => {
      const elements = ids
        .map((id) => document.getElementById(id))
        .filter((element): element is HTMLElement => element !== null);
      if (elements.length === 0) return;

      let currentId = elements[0]?.id ?? '';
      for (const element of elements) {
        if (element.getBoundingClientRect().top <= 140) {
          currentId = element.id;
        } else {
          break;
        }
      }
      if (!currentId) return;
      setActiveId(currentId);
      const panels = ancestorPanelIds(groups, currentId);
      if (panels.length > 0) {
        setExpanded((prev) => {
          if (panels.every((panelId) => prev[panelId])) return prev;
          const next = { ...prev };
          for (const panelId of panels) next[panelId] = true;
          return next;
        });
      }
    };

    updateActive();
    window.addEventListener('scroll', updateActive, { passive: true });
    window.addEventListener('resize', updateActive, { passive: true });
    window.addEventListener('hashchange', updateActive);
    return () => {
      window.removeEventListener('scroll', updateActive);
      window.removeEventListener('resize', updateActive);
      window.removeEventListener('hashchange', updateActive);
    };
  }, [groups]);

  const togglePanel = (panelId: string): void => {
    setExpanded((prev) => ({ ...prev, [panelId]: !prev[panelId] }));
  };

  const renderItem = (item: TocGroup | TocItem): React.ReactElement => {
    const hasChildren = Boolean(item.panelId && item.children && item.children.length > 0);
    const isOpen = item.panelId ? Boolean(expanded[item.panelId]) : false;
    const hasActiveChild = item.children?.some((child) => containsId(child, activeId)) ?? false;

    if (!hasChildren || !item.panelId || !item.children) {
      return (
        <li key={item.id}>
          <a
            href={`#${item.id}`}
            aria-current={activeId === item.id ? 'location' : undefined}
            className={FOCUS_OUTLINE_CLASS}
          >
            {item.label}
          </a>
        </li>
      );
    }

    return (
      <li key={item.id} className="toc-group">
        <div className="toc-group-header">
          <a
            href={`#${item.id}`}
            aria-current={activeId === item.id ? 'location' : undefined}
            data-active-branch={hasActiveChild ? 'true' : undefined}
            className={FOCUS_OUTLINE_CLASS}
          >
            {item.label}
          </a>
          <button
            type="button"
            className={`toc-toggle ${FOCUS_OUTLINE_CLASS}`}
            aria-expanded={isOpen}
            aria-controls={item.panelId}
            aria-label={`Afficher les sous-sections de ${item.label}`}
            onClick={() => togglePanel(item.panelId as string)}
          >
            <ChevronDown className="toc-chevron" aria-hidden="true" />
          </button>
        </div>
        <ul className="toc-sublist" id={item.panelId} hidden={!isOpen}>
          {item.children.map((child) => renderItem(child))}
        </ul>
      </li>
    );
  };

  return (
    <aside className="charter-sidebar" aria-label="Table des matières">
      <nav className="section-index" aria-label="Sections et exemples de la charte">
        <details id="charter-toc" open>
          <summary>Table des matières</summary>
          <ul id="toc-ref-list">{groups.map((group) => renderItem(group))}</ul>
          {examples.length > 0 && (
            <details className="toc-examples" id="toc-examples">
              <summary>
                <span>Exemples interactifs ({examples.length})</span>
                <ChevronDown className="toc-chevron" aria-hidden="true" />
              </summary>
              <ul id="toc-examples-list">
                {examples.map((example) => (
                  <li key={example.id}>
                    <a
                      href={`#${example.id}`}
                      aria-current={activeId === example.id ? 'location' : undefined}
                      className={FOCUS_OUTLINE_CLASS}
                    >
                      {example.label}
                    </a>
                  </li>
                ))}
              </ul>
            </details>
          )}
        </details>
      </nav>
    </aside>
  );
};
