# Sécurité des URL et des requêtes réseau

La validation des URL du moteur se trouve dans
[`packages/core/src/engine/safe-url.ts`](../../packages/core/src/engine/safe-url.ts), et ses
tests dans [`src/tests/safe-url.test.ts`](../../src/tests/safe-url.test.ts). Le code et les tests
font foi ; ce document explique les règles à préserver lors d'une modification.

1. **Aucune URL brute dans une requête.** Les fournisseurs ChessDB et API distante construisent
   leurs URL avec `buildSafeChessDbUrl()` et `buildSafeRemoteEvaluateUrl()` avant `fetch()`.
   Valider localement juste avant l'appel réseau, sans compter sur le suivi automatique des
   données à travers plusieurs fonctions.
2. **Liste d'autorisation, pas liste d'interdiction.** Accepter `http:` et `https:`, refuser les
   identifiants intégrés et `..` dans les chemins. Pour ChessDB, limiter les hôtes à `chessdb.cn`
   et `www.chessdb.cn` ; `localhost` et `127.0.0.1` sont admis pour les tests.
3. **Refuser les adresses de métadonnées et locales au lien** dans les adresses fournies par
   l'utilisateur. La garde rejette actuellement `169.254.*` ; si elle est modifiée, étendre les
   tests à `[::ffff:169.254.169.254]`, `0.0.0.0` et aux plages privées RFC1918. Ce sont des cas
   à couvrir lors d'un changement, pas une affirmation qu'ils sont déjà tous refusés.
4. **Valider la structure avant l'encodage.** Vérifier les valeurs dynamiques comme la FEN par
   une liste de caractères autorisés et une limite de longueur, puis les encoder avec
   `URLSearchParams`. Ne jamais concaténer une entrée brute dans une chaîne de requête.
5. **Valider avec Zod aux frontières de confiance** : réglages, langue, son et cadence. Une URL
   fournie par l'utilisateur est vérifiée dans le schéma et de nouveau avant utilisation.
6. **Éviter les expressions régulières coûteuses.** Préférer les méthodes natives de chaînes,
   en particulier pour supprimer les barres finales. Lorsqu'une expression régulière est
   nécessaire, la garder linéaire : classes de caractères exclusives, bornes `^…$`, aucune
   répétition imbriquée ni répétitions optionnelles qui se chevauchent (règle SonarQube S5852).
7. **Listes positives pour l'analyse de sécurité.** SonarQube S8476 ne reconnaît pas les classes
   négatives comme assainissement : utiliser des classes positives pour les données non fiables
   aux points d'appel réseau. Ce n'est pas une règle générale pour toutes les expressions
   régulières.
8. La configuration SonarCloud est dans l'interface SonarCloud : l'analyse automatique ignore les
   fichiers de propriétés. Les valeurs à reporter sont dans
   [`sonarcloud-automatic-analysis.md`](./sonarcloud-automatic-analysis.md). Garder les nouvelles
   sources dans `src/` ou `packages/core/src/` pour qu'elles soient analysées.
