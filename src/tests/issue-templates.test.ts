/**
 * Vérifie que les gabarits d'issue GitHub ne reprennent pas le plan.
 *
 * @remarks
 * La charte (`docs/README.md` §2, « Le plan reste ici, les symptômes vont dans les issues ») fixe une
 * frontière : le backlog et ses identifiants appartiennent à `docs/roadmap/`, et une issue porte un
 * symptôme, jamais un plan. La règle existe parce qu'une ligne de roadmap porte quatre choses — un
 * identifiant, les fichiers touchés, un critère d'acceptation, un statut mesuré — dont une issue ne
 * sait porter que le titre et un état ouvert/fermé.
 *
 * Ce fichier tient la moitié vérifiable de la règle, celle qui se lit dans les gabarits eux-mêmes :
 * le **titre** proposé à la création d'une issue ne doit pas ressembler à un identifiant de plan.
 * Le corps d'un gabarit s'écrit librement ; un titre qui s'appelle `W-19` transformerait la
 * première issue venue en ligne de roadmap déguisée, et c'est ainsi qu'un backlog se retrouve en
 * deux endroits.
 *
 * Il lit les gabarits comme du texte, faute d'analyseur YAML dans les dépendances du projet : les
 * gabarits GitHub sont du YAML plat, dont seules deux clés nous intéressent.
 *
 * @packageDocumentation
 */
import { describe, expect, it } from 'bun:test';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const ROOT = process.cwd();
const TEMPLATE_DIR = resolve(ROOT, '.github/ISSUE_TEMPLATE');

/**
 * Formes d'identifiant de plan : `W-01`, `C-07`, `P-03`, `N-02`, `R-12`, `G0`, `WA-UX-004`,
 * `PREF-07`, `ADR-022`. La charte §2 nomme ces familles ; `AGENTS.md` en donne le code complet.
 *
 * La casse est ignorée à dessein : un titre `w-01` est le même défaut qu'un titre `W-01`.
 */
const PLAN_IDENTIFIER = /\b(?:[A-Z]{1,4}-(?:\d{1,4}|[A-Z]{1,4}-\d{3})|G\d)\b/i;

/** Titres autorisés, valeur littérale de la clé `title:` d'un gabarit. */
const FORBIDDEN_IN_TITLE = [
  PLAN_IDENTIFIER,
  // Un critère d'acceptation déguisé en titre : « doit », « doit pouvoir », « acceptance ».
  /\bacceptance\b/i,
  /\bmust\b/i,
];

/** Les gabarits YAML de `.github/ISSUE_TEMPLATE/`, `config.yml` exclu (il n'a pas de titre). */
function templateFiles(): string[] {
  return readdirSync(TEMPLATE_DIR)
    .filter((name) => name.endsWith('.yml') || name.endsWith('.yaml'))
    .filter((name) => name !== 'config.yml')
    .map((name) => resolve(TEMPLATE_DIR, name));
}

/** Valeur de la clé `title:` à la racine d'un gabarit. */
function declaredTitle(content: string): string {
  const line = content.split('\n').find((entry) => entry.startsWith('title:'));
  if (line === undefined) throw new Error('le gabarit ne déclare pas de clé title: à la racine');
  const value = line.slice('title:'.length).trim();
  if (value.startsWith("'") && value.endsWith("'") && value.length >= 2) {
    return value.slice(1, -1).trim();
  }
  return value;
}

describe('gabarits d’issue : ils décrivent un symptôme, pas un plan', () => {
  it('trouve au moins un gabarit à vérifier', () => {
    // Sans gabarit, les tests suivants passeraient à vide. C'est le cas par défaut de GitHub
    // (`blank_issues_enabled`), et c'est précisément ce que la charte refuse.
    expect(templateFiles().length).toBeGreaterThan(0);
  });

  it('le config.yml existe et refuse les issues vides', () => {
    const configPath = resolve(TEMPLATE_DIR, 'config.yml');
    expect(
      existsSync(configPath),
      '.github/ISSUE_TEMPLATE/config.yml doit exister pour que le choix de gabarit soit proposé',
    ).toBe(true);
    const config = readFileSync(configPath, 'utf8');
    expect(
      /^blank_issues_enabled:\s*false\s*$/m.test(config),
      'config.yml doit poser `blank_issues_enabled: false` : une issue ouverte sans gabarit ' +
        'échappe à la règle de la charte §2.',
    ).toBe(true);
  });

  it.each(templateFiles().map((path) => [path.replace(`${ROOT}/`, ''), path] as const))(
    '%s : le titre ne porte pas d’identifiant de plan',
    (_label, path) => {
      const title = declaredTitle(readFileSync(path, 'utf8'));
      const offenders = FORBIDDEN_IN_TITLE.filter((pattern) => pattern.test(title)).map(
        (pattern) => pattern.source,
      );
      expect(
        offenders,
        `${path.replace(`${ROOT}/`, '')} propose le titre « ${title} », qui ressemble à un plan. ` +
          'La charte §2 réserve les identifiants W-/C-/P-/N-/R-, les jalons G0 et les critères ' +
          'd’acceptation à docs/roadmap/. Un titre d’issue décrit un symptôme.',
      ).toEqual([]);
    },
  );

  it('chaque gabarit déclare au moins un champ obligatoire', () => {
    // Un gabarit qui ne demande rien d'obligatoire produit des issues d'une ligne, que personne ne
    // peut reproduire : c'est le symptôme d'entrée qui doit être contraint, pas la sortie.
    for (const path of templateFiles()) {
      const content = readFileSync(path, 'utf8');
      expect(
        (content.match(/required:\s*true/g) ?? []).length,
        `${path.replace(`${ROOT}/`, '')} ne déclare aucun champ obligatoire : le minimum à ` +
          'fournir n’est alors pas dit, et l’issue n’est pas reproductible.',
      ).toBeGreaterThan(0);
    }
  });
});
