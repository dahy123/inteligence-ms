# PDR — Plan de réalisation Smart Capital MVP

**Version :** 1.0  
**Date :** 23 novembre 2026  
**Référence :** [TDR.md](./TDR.md)

## 1. Architecture retenue

- **Interface :** React 19 et Vite, mise en page mobile-first.
- **API :** Node.js et Express.
- **Développement local :** SQLite.
- **Production :** PostgreSQL Supabase derrière le pooler de sessions, API Node sur Render,
  frontend statique sur Vercel.
- **Justificatifs :** bucket Supabase Storage privé.
- **Authentification actuelle :** jeton de session dans cookie `httpOnly`, mot de passe
  haché.
- **Paiement :** demande enregistrée comme en attente, validation manuelle avant crédit.

SQLite est conservé uniquement pour le développement local. La production exige PostgreSQL,
un cookie sécurisé, un bucket privé pour les justificatifs et des sauvegardes Supabase. La
migration ne copie aucune donnée locale automatiquement.

## 2. Écrans MVP

| Écran | Route | Fonction principale |
|---|---|---|
| Accueil | `/tableau-de-bord` | Solde, VIP, raccourcis recharge/retrait, quota et activité |
| Tâches | `/taches` | Trois cadeaux animés, récompenses et état du quota |
| VIP | `/vip` | Six offres V1–V6 et confirmation d’achat |
| Profil | `/profil` | Coordonnées, gains, portefeuille et déconnexion |
| Affiliation | `/affiliation` | Lien partageable et nombre d’inscriptions parrainées |
| Portefeuille secondaire | `/portefeuille` | Demandes de recharge/retrait sur les trois opérateurs |

## 3. Modèle de données

- `users` : identité, mot de passe haché, mode, niveau et date d’expiration VIP.
- `wallets` : solde disponible, gains cumulés et retraits cumulés par membre.
- `transactions` : montant, libellé, type, statut et date.
- `daily_claims` : unicité membre + jour + identifiant de cadeau.
- `users.referred_by` : rattachement d’un nouvel inscrit au membre qui l’a invité.
- Seuls V1 à V4 sont achetables actuellement ; V5 et V6 sont visibles mais désactivés dans
  l’interface et protégés côté API.

Pour la mise en production, une table dédiée de demandes de paiement doit porter opérateur,
référence du transfert, montant, preuve, statut, dates de décision et opérateur admin.

## 4. Étapes de réalisation

### Étape 1 — Réduction de l’interface

- Supprimer la sidebar et le menu latéral mobile du parcours principal.
- Mettre en place les quatre onglets fixes demandés.
- Refaire l’accueil en résumé compact.
- Réduire la page tâches à trois cadeaux animés quotidiens.
- Afficher uniquement les six niveaux VIP payants.
- Ajouter le lien d’affiliation au profil et préremplir le code du parrain à l’inscription.
- Garder portefeuille accessible depuis le profil et les boutons de l’accueil.

### Étape 2 — Règles quotidiennes côté serveur

- Retourner le niveau VIP et les tâches disponibles.
- Valider quota, unicité quotidienne, niveau requis et récompense côté API.
- Enregistrer chaque mouvement dans l’historique.
- Contrôler l’expiration VIP lors de chaque requête.
- Tester les doubles soumissions et les soldes insuffisants.

### Étape 3 — Paiements Mobile Money

- Paramétrer les identifiants marchands vérifiés MVola, Orange Money et Airtel Money.
- Recueillir montant, opérateur, numéro/référence de transfert et justificatif.
- Créer des demandes en attente sans modifier le solde.
- Exiger et vérifier le mot de passe du membre avant d’enregistrer un retrait.
- Retraits de 9h à 14h (heure de Madagascar), minimum 5 000 Ar, frais de 10 % retenus sur le montant demandé.
- Annoncer un délai de traitement de 72 heures et le contact administrateur au-delà.
- Ajouter un écran d’administration protégé pour approuver/refuser.
- Créditer le solde une seule fois dans une transaction atomique.
- Traiter les retraits avec un statut et une trace de paiement.

**Blocage actuel :** aucun numéro marchand réel, contrat/API opérateur ni espace
d’administration n’est fourni. Ne pas traiter les numéros de démonstration comme des
coordonnées de paiement et ne pas autoriser les recharges en libre-validation.

### Étape 4 — Parrainage simple

- Générer un lien personnel contenant le code d’invitation du membre.
- Préremplir et transmettre ce code lors de l’inscription.
- Refuser un code fourni mais inexistant et afficher le nombre réel de membres rattachés.
- Commission de parrainage : 10 % du prix du niveau VIP, créditée au parrain direct à chaque
  achat VIP du filleul (activation, amélioration, réactivation). Un seul niveau de parrainage.

### Étape 5 — Vérification, sécurité et lancement

- Ajouter tests API et tests du parcours mobile.
- Vérifier validation serveur, autorisations, limitation des requêtes et journal d’audit.
- Exécuter la migration PostgreSQL Supabase et créer le bucket privé de justificatifs.
- Configurer `DATABASE_URL` (pooler Supabase), `JWT_SECRET`, `CLIENT_ORIGIN`, `SUPABASE_URL`
  et la clé serveur Supabase dans les secrets Render.
- Configurer `VITE_API_URL` dans Vercel, puis vérifier l’API, les cookies inter-domaines,
  l’inscription, l’authentification et le stockage des justificatifs.
- Ne pas migrer les utilisateurs ou transactions SQLite sans demande et procédure de transfert
  validées.
- Mettre en place sauvegardes, restauration et surveillance des erreurs.
- Tester sur plusieurs tailles de téléphones et navigateurs.

## 5. Environnements et démarrage local

Dans deux terminaux :

```powershell
npm run dev:server
npm run dev
```

Le serveur API utilise `http://localhost:3001` et Vite `http://localhost:5173`.
Les données locales SQLite se trouvent sous `data/` et ne doivent pas être publiées dans Git.
La procédure de déploiement est détaillée dans le README.

## 6. Tests de recette minimum

1. Authentification persistante et déconnexion.
2. Affichage exact des six VIP payants et de leurs prix.
3. Cadeau de niveau supérieur refusé à un niveau insuffisant.
4. Quatrième cadeau quotidien refusé après trois cadeaux.
5. Double réclamation du même cadeau refusée sans double crédit.
6. VIP expiré ramené au niveau gratuit.
7. Achat VIP refusé quand le solde est insuffisant.
8. V5 et V6 visibles mais floutés, non achetables et refusés par l’API.
9. Demande de recharge pour chacun des trois opérateurs.
10. Recharge en attente sans augmentation du solde.
11. Mot de passe erroné refusé avant la création d’une demande de retrait.
12. Approbation admin créditant une seule fois et refus laissant le solde inchangé.
13. Inscription par lien d’invitation et décompte du filleul sur le compte parrain.
14. Code d’invitation invalide refusé.
15. Navigation mobile avec les quatre boutons visibles et utilisables.
16. Vérification du contenu sur petit écran et prise en compte des zones système.

## 7. Risques et mesures

| Risque | Mesure |
|---|---|
| Crédit de recharge sans transfert vérifié | Statut en attente et approbation admin obligatoire |
| Double envoi d’une tâche ou d’un paiement | Contraintes uniques et transactions SQL |
| Faux numéro marchand | N’utiliser que des numéros appartenant à l’entreprise et validés |
| Règles VIP ambiguës | Faire signer/valider la grille du TDR avant activation |
| Perte de données SQLite | Sauvegardes et test régulier de restauration |
| Code d’invitation invalide ou utilisé abusivement | Vérifier le code à l’inscription et conserver le rattachement côté serveur |

## 8. Définition de « prêt MVP »

Le MVP est prêt à être testé par des utilisateurs lorsque les étapes 1 et 2 passent leurs
tests de recette. Il n’est prêt à recevoir de l’argent réel qu’après l’étape 3, la fourniture
des coordonnées marchandes vérifiées, la mise en place de l’administration et la validation
des obligations applicables.

