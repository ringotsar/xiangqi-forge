/**
 * Common command rules of §6.5: stability, the thirteen states table and
 * their visual rules.
 *
 * @remarks
 * Extracted from `CommandStatesSection.tsx` (issue #347, lot 11); markup
 * unchanged, rendered by the section above its interactive preview.
 *
 * @packageDocumentation
 */
import React from 'react';
import { HexSwatch } from '../components/HexSwatch';

/** Renders the §6.5 common command rules and thirteen-state table. */
export const CommandStatesRules: React.FC = () => (
  <>
    <h4>Règles communes des commandes</h4>
    <p>
      <strong>Stabilité :</strong> à largeur d&apos;écran identique, un changement d&apos;état ou de
      valeur ne doit pas redimensionner une commande ni déplacer ses voisines par accident. Réserver
      la place des libellés, coches et bordures nécessaires. Les ouvertures et fermetures voulues,
      comme un accordéon, restent possibles.
    </p>

    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            <th>État</th>
            <th>Apparence et comportement</th>
          </tr>
        </thead>
        <tbody id="command-states-table">
          <tr>
            <td>Repos</td>
            <td>Appliquer les couleurs et la composition de la fiche du composant.</td>
          </tr>
          <tr>
            <td>Survol</td>
            <td>
              Bouton principal : voile noir à 9 %, contour intérieur <HexSwatch hex="#FFE2E2" /> à
              50 %, ombre renforcée (<code>120 ms</code>). Secondaire clair :{' '}
              <HexSwatch hex="#F6EFE3" />, bordure <HexSwatch hex="#D5C8B5" /> ; sombre : voile{' '}
              <HexSwatch hex="#A5BEE1" /> à 12 %, contour <HexSwatch hex="#AFC6E7" /> à 55 %.
              Discret clair : <HexSwatch hex="#E3D9C8" />, bordure <HexSwatch hex="#CBBDA7" />. Le
              survol n&apos;existe pas au doigt : aucune information ni action essentielle ne doit y
              être enfermée.
            </td>
          </tr>
          <tr>
            <td>Pressé</td>
            <td>
              Bouton principal : voile noir à 22 %, ombre intérieure à 45 %, translation{' '}
              <code>1 px</code>. Secondaire clair : <HexSwatch hex="#ECE2D2" />, bordure{' '}
              <HexSwatch hex="#C7B8A1" /> ; discret clair : <HexSwatch hex="#D8CCB8" />, bordure{' '}
              <HexSwatch hex="#BCA98F" /> ; sombre : bordure inversée (<HexSwatch hex="#070E1B" /> →{' '}
              <HexSwatch hex="#0B1424" /> / <HexSwatch hex="#182234" /> →{' '}
              <HexSwatch hex="#263752" /> → <HexSwatch hex="#3B4D6D" /> ; discret{' '}
              <HexSwatch hex="#060C18" /> → <HexSwatch hex="#091322" /> /{' '}
              <HexSwatch hex="#162030" /> → <HexSwatch hex="#202E46" /> →{' '}
              <HexSwatch hex="#2F405D" />
              ).
            </td>
          </tr>
          <tr>
            <td>Sélectionné</td>
            <td>
              Bordure de <code>2 px</code> <HexSwatch hex="#B91C1C" /> en clair ou{' '}
              <HexSwatch hex="#F87171" /> en sombre, accompagnée d&apos;une coche et d&apos;un
              libellé. Préserver les dimensions extérieures.
            </td>
          </tr>
          <tr>
            <td>Ouvert</td>
            <td>
              Pour une liste, tourner le chevron vers le haut et afficher les options sans masquer
              la valeur choisie.
            </td>
          </tr>
          <tr>
            <td>Sélection au clavier</td>
            <td>
              Ajouter le contour extérieur de §3.6, y compris à une commande déjà sélectionnée ou
              ouverte.
            </td>
          </tr>
          <tr>
            <td>Indisponible</td>
            <td>
              Appliquer les couleurs discrètes de §3.5, conserver le libellé et expliquer la raison
              à proximité si nécessaire.
            </td>
          </tr>
          <tr>
            <td>Erreur de saisie</td>
            <td>
              Appliquer la bordure et le texte d&apos;erreur de §3.5 ; afficher un message explicite
              sous le champ, à <code>8 px</code>.
            </td>
          </tr>
          <tr>
            <td>Occupé</td>
            <td>
              <strong>Proposition</strong> (<code>ScreenFallback.tsx</code>,{' '}
              <code>EngineBanner.tsx</code>). Exposer <code>aria-busy=&quot;true&quot;</code>,
              bloquer toute double activation, texte <HexSwatch hex="#0F172A" /> sur{' '}
              <HexSwatch hex="#EDE6DA" /> (clair) ; <HexSwatch hex="#F8FAFC" /> sur{' '}
              <HexSwatch hex="#1E293B" /> (sombre).
            </td>
          </tr>
          <tr>
            <td>Succès transitoire</td>
            <td>
              <strong>Proposition</strong> (<code>EngineSettingsModal.tsx</code>). Retour positif
              bref <HexSwatch hex="#166534" /> sur <HexSwatch hex="#FFFDF9" /> (clair) ;{' '}
              <HexSwatch hex="#CBD5E1" /> sur <HexSwatch hex="#141C2B" /> (sombre), annoncé via{' '}
              <code>role=&quot;status&quot;</code>.
            </td>
          </tr>
          <tr>
            <td>Lecture seule</td>
            <td>
              <strong>Proposition</strong> : <code>readonly</code> et{' '}
              <code>aria-readonly=&quot;true&quot;</code>, fond <HexSwatch hex="#F4EDE0" /> /{' '}
              <HexSwatch hex="#1E293B" /> et bordure pointillée <HexSwatch hex="#64748B" /> /{' '}
              <HexSwatch hex="#94A3B8" />.
            </td>
          </tr>
          <tr>
            <td>Hors-ligne / dégradé</td>
            <td>
              <strong>Proposition</strong> : avertissement <HexSwatch hex="#78350F" /> sur{' '}
              <HexSwatch hex="#FDF8EE" /> (accent <HexSwatch hex="#B45309" />) en clair ;{' '}
              <HexSwatch hex="#FDE68A" /> sur <HexSwatch hex="#1E293B" /> (accent{' '}
              <HexSwatch hex="#FBBF24" />) en sombre.
            </td>
          </tr>
          <tr>
            <td>Indéterminé</td>
            <td>
              <strong>Proposition</strong> : <code>aria-busy=&quot;true&quot;</code> et{' '}
              <code>role=&quot;progressbar&quot;</code> sans <code>aria-valuenow</code>, sans faux
              pourcentage, lisible sous <code>prefers-reduced-motion</code>.
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <p>
      La bordure chaude des cartes est décorative. Un état ne se transmet jamais par la couleur
      seule. <strong>Tactile :</strong> le survol n&apos;existe pas au doigt ; aucune information
      utile, aide ou commande ne doit dépendre du seul survol.
    </p>
  </>
);
