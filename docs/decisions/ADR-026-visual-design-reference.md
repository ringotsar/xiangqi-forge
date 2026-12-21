# Decision ADR-026 — Visual design reference and validated direction

**Date**: 2026-11-24 (recorded; the dates of the individual choices were not captured) ·
**Status**: ✅ Accepted (visual direction); ↩️ Access choice (§2) superseded by [`ADR-028`](./ADR-028-design-system-online-publication.md) and static HTML format superseded by [`ADR-030`](./ADR-030-design-system-compiled-app.md) · **Supersedes**: nothing.

## 1. Decision

Maintain a single interactive HTML design reference, readable locally by designers and as source
text by agents. It describes the existing application separately from rules validated for new
designs; those rules do not by themselves change the application. The detailed values and uses
belong to the design reference (`docs/reference/design-system.html`, migrated to `apps/design-system/` by [`ADR-030`](./ADR-030-design-system-compiled-app.md)), not this record.

The owner selected a warm palette, Outfit for ordinary interface text and JetBrains Mono for
fixed-width data, compact card spacing, the landing page's red gradient for the primary action, and
the illustrated background on the landing page and other entry screens, but not behind the board
or forms. The owner also validated the logo, colour, type, component, interaction state, layout,
shadow and motion rules recorded in the reference. The chevron rotates around its own centre in
200 ms. The owner accepted the corrected example's 12 px right padding between the chevron's
bounding box and the inside of the dropdown border.

## 2. What was not chosen, and why

The comparisons presented airy instead of compact spacing, a solid red primary action instead of
the gradient, and a background restricted to the landing page instead of allowing it on entry
screens. The owner selected the alternatives stated above. No separate reason for rejecting each
other option was recorded, so one is not reconstructed here.

Local access was chosen for the interactive reference rather than also publishing it online.
The comparison presented the trade-off: local access needs the project files, whereas publishing
would make sharing easier but require publication and access settings. No additional reason for
the choice was recorded.

## 3. Revision condition

No separate reopening criterion was recorded. A change to an accepted direction requires an
explicit new decision; the reference must then be updated.

## 4. What this decision does not settle

* Whether the corrected example of the rotation has been visually accepted by the owner.
* Deployment of the interactive reference or changes to the existing application.
* The fictional settings page in the reference: it is an example, not an approved product feature.

## 5. References

* Design reference (`docs/reference/design-system.html`, migrated to `apps/design-system/` by [`ADR-030`](./ADR-030-design-system-compiled-app.md)): the current rules and examples.
* Owner's review of the interactive proposals and subsequent correction about the chevron's pivot:
  the decisions were communicated in the project conversation; the full exchange is not recorded
  in this repository.
