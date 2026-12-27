/**
 * Interactive comparison lab (`#comparaisons`) showing initial layout/color decisions.
 *
 * @packageDocumentation
 */
import React, { useState } from 'react';
import { BookOpen, Bot, Users } from 'lucide-react';

type ComparisonTab = 'spacing' | 'action' | 'background';

interface ComparisonOption {
  readonly value: string;
  readonly title: string;
  readonly detail: string;
  readonly phoneClass: string;
}

interface ComparisonConfig {
  readonly description: string;
  readonly acceptedValue: string;
  readonly options: readonly ComparisonOption[];
}

const CONFIGURATIONS: Readonly<Record<ComparisonTab, ComparisonConfig>> = {
  spacing: {
    description:
      'Compare l’espace à l’intérieur des cartes, entre les cartes et entre les groupes. Les autres paramètres sont identiques.',
    acceptedValue: 'compact',
    options: [
      {
        value: 'compact',
        title: 'Compacts',
        detail: '12 px dans la carte · 10 px entre cartes · 16 px entre groupes',
        phoneClass: 'compact',
      },
      {
        value: 'airy',
        title: 'Aérés',
        detail: '16 px dans la carte · 16 px entre cartes · 24 px entre groupes',
        phoneClass: 'airy',
      },
    ],
  },
  action: {
    description:
      'Compare le fond du bouton principal. Sa taille, son texte et le reste de l’écran ne changent pas.',
    acceptedValue: 'gradient',
    options: [
      {
        value: 'gradient',
        title: 'Dégradé rouge',
        detail: 'Le dégradé reprend celui du bouton principal de l’accueil.',
        phoneClass: 'airy',
      },
      {
        value: 'solid',
        title: 'Rouge uni',
        detail: 'Un rouge uniforme pour une action principale plus sobre.',
        phoneClass: 'airy plain-button',
      },
    ],
  },
  background: {
    description:
      'Cet écran fictif représente une page de navigation après l’accueil. Compare un fond uni avec la reprise du paysage.',
    acceptedValue: 'entry',
    options: [
      {
        value: 'home',
        title: 'Accueil uniquement',
        detail: 'Les autres écrans de navigation utilisent un fond uni.',
        phoneClass: 'airy',
      },
      {
        value: 'entry',
        title: 'Accueil et écrans d’entrée',
        detail: 'Le paysage peut aussi apparaître sur une page de navigation.',
        phoneClass: 'airy illustrated',
      },
    ],
  },
} as const;

const TABS: readonly { readonly id: ComparisonTab; readonly label: string }[] = [
  { id: 'spacing', label: 'Espacements' },
  { id: 'action', label: 'Action principale' },
  { id: 'background', label: 'Fond illustré' },
] as const;

const MOCK_CARDS = [
  {
    key: 'bot',
    title: 'Jouer contre un robot',
    description: 'Choisir un adversaire',
    Icon: Bot,
  },
  {
    key: 'study',
    title: 'Étudier une position',
    description: 'Explorer librement',
    Icon: BookOpen,
  },
  {
    key: 'local',
    title: 'Jouer à deux',
    description: 'Sur le même écran',
    Icon: Users,
  },
] as const;

/** Side-by-side comparison tabs documenting the three initial validated design choices. */
export const ComparisonsLab: React.FC = () => {
  const [activeTab, setActiveTab] = useState<ComparisonTab>('spacing');
  const config = CONFIGURATIONS[activeTab];

  return (
    <section id="comparaisons" className="comparison-lab">
      <h4>Comparaisons initiales</h4>
      <p>
        Ces écrans fictifs permettent de revoir les comparaisons initiales. Les choix validés sont
        les espacements compacts, le dégradé rouge et le paysage à l’accueil et sur les écrans
        d’entrée. Les autres variantes ne sont pas des règles validées.
      </p>
      <div className="tabs" aria-label="Critère à comparer">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            className="tab"
            type="button"
            data-tab={tab.id}
            aria-pressed={activeTab === tab.id}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>
      <p className="explanation" id="explanation">
        {config.description}
      </p>
      <div className="comparison" id="comparison" aria-label="Comparaison des deux exemples">
        {config.options.map((option) => (
          <article key={option.value} className="option">
            <h5>{option.title}</h5>
            <p className="decision-label">
              {config.acceptedValue === option.value ? '✓ Choix retenu' : 'Variante non retenue'}
            </p>
            <p className="detail">{option.detail}</p>
            <div className={`phone ${option.phoneClass}`}>
              <div className="phone-header">
                <span className="back">← Accueil</span>
              </div>
              <div className="phone-content">
                <div className="brand">
                  {/* `?v=` mirrors LOGO_SVG_URL (see App.tsx) — bump together. */}
                  <img src="/images/logo_circle.svg?v=20261226" alt="" /> XIANGQI FORGE
                </div>
                <h3 className="page-title" style={{ marginTop: 'var(--group-gap)' }}>
                  Choisir une activité
                </h3>
                <p className="lead">Comment souhaites-tu commencer ?</p>
                <div className="cards">
                  {MOCK_CARDS.map(({ key, title, description, Icon }) => (
                    <div key={key} className="card">
                      <span className="card-icon">
                        <Icon aria-hidden="true" />
                      </span>
                      <span className="card-text">
                        <span className="card-title">{title}</span>
                        <br />
                        <span className="card-description">{description}</span>
                      </span>
                      <span className="arrow" aria-hidden="true">
                        ›
                      </span>
                    </div>
                  ))}
                </div>
                <button className="primary" type="button">
                  Continuer
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>
      <p className="small">
        Les écrans représentés sont fictifs ; les variantes non retenues sont montrées uniquement
        pour comparaison.
      </p>
    </section>
  );
};
