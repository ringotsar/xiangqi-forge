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

const EMPTY_TOC_ITEMS: readonly TocItem[] = [];

function findActiveElementId(ids: readonly string[]): string {
  const elements = ids
    .map((id) => document.getElementById(id))
    .filter((element): element is HTMLElement => element !== null);
  if (elements.length === 0) return '';

  let bestAbove: { id: string; top: number } | null = null;
  let firstBelow: { id: string; top: number } | null = null;

  for (const element of elements) {
    const top = element.getBoundingClientRect().top;
    if (top <= 140) {
      if (bestAbove === null || top > bestAbove.top) {
        bestAbove = { id: element.id, top };
      }
    } else if (firstBelow === null || top < firstBelow.top) {
      firstBelow = { id: element.id, top };
    }
  }

  return bestAbove?.id ?? firstBelow?.id ?? '';
}

function findActiveExampleId(ids: readonly string[]): string {
  let best: { id: string; top: number } | null = null;

  for (const id of ids) {
    const element = document.getElementById(id);
    if (!element) continue;
    const rect = element.getBoundingClientRect();
    if (rect.top <= 140 && rect.bottom > 0 && (best === null || rect.top > best.top)) {
      best = { id: element.id, top: rect.top };
    }
  }

  return best?.id ?? '';
}

/** Sticky navigation sidebar matching the charter TOC accessibility contract. */
export const CharterSidebar: React.FC<CharterSidebarProps> = ({
  groups,
  examples = EMPTY_TOC_ITEMS,
}) => {
  const [activeId, setActiveId] = useState<string>(groups[0]?.id ?? '');
  const [activeExampleId, setActiveExampleId] = useState<string>('');
  const [expanded, setExpanded] = useState<Readonly<Record<string, boolean>>>({});

  useEffect(() => {
    const groupIds = collectIds(groups);
    const exampleIds = examples.map((example) => example.id);
    let frameId: number | null = null;
    const updateActive = (): void => {
      const currentId = findActiveElementId(groupIds);
      if (currentId) setActiveId(currentId);
      setActiveExampleId(findActiveExampleId(exampleIds));
    };
    // Coalesce bursty scroll/resize events into one layout read per animation frame.
    const scheduleUpdate = (): void => {
      if (frameId !== null) return;
      frameId = requestAnimationFrame(() => {
        frameId = null;
        updateActive();
      });
    };

    updateActive();
    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate, { passive: true });
    window.addEventListener('hashchange', scheduleUpdate);
    return () => {
      if (frameId !== null) {
        cancelAnimationFrame(frameId);
      }
      window.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', scheduleUpdate);
      window.removeEventListener('hashchange', scheduleUpdate);
    };
  }, [groups, examples]);

  const autoExpanded = new Set(ancestorPanelIds(groups, activeId));

  const togglePanel = (panelId: string): void => {
    setExpanded((prev) => {
      const current = prev[panelId] ?? autoExpanded.has(panelId);
      return { ...prev, [panelId]: !current };
    });
  };

  const renderItem = (item: TocGroup | TocItem): React.ReactElement => {
    const hasChildren = Boolean(item.panelId && item.children && item.children.length > 0);
    const isOpen = item.panelId
      ? (expanded[item.panelId] ?? autoExpanded.has(item.panelId))
      : false;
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

    const panelId = item.panelId;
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
            aria-controls={panelId}
            aria-label={`Afficher les sous-sections de ${item.label}`}
            onClick={() => togglePanel(panelId)}
          >
            <ChevronDown className="toc-chevron" aria-hidden="true" />
          </button>
        </div>
        <ul className="toc-sublist" id={panelId} hidden={!isOpen}>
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
                      aria-current={activeExampleId === example.id ? 'location' : undefined}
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
