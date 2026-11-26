# Smart Capital

Application React/Vite avec API Express, SQLite pour le développement local et PostgreSQL
Supabase pour la production.

Le périmètre d’interface actuel est mobile-first : Accueil, Tâches, VIP et Profil. Les tâches
consistent à ouvrir trois cadeaux animés par jour selon le niveau VIP. Le portefeuille et les
paiements Mobile Money sont accessibles depuis l’accueil et le profil. Le profil donne aussi
accès au lien d’invitation et au suivi des membres inscrits.
Le TDR et le PDR du MVP sont disponibles dans [`docs/`](./docs/).

## Développement

Dans deux terminaux :

```powershell
npm run dev:server
npm run dev
```

- Application : http://localhost:5173
- API : http://localhost:3001

Aucun compte n’est créé automatiquement : inscrivez-vous dans l’application.

## Parrainage

Chaque membre a un lien d’invitation (**Profil → Programme d’affiliation**). Quand un filleul
achète un niveau VIP (activation, amélioration ou réactivation), son parrain direct reçoit
**10 % du prix du niveau** sur son capital, par exemple 3 000 Ar pour un V1 à 30 000 Ar. Le taux
est réglé par `REFERRAL_COMMISSION_RATE` dans `server/config.js`. Chaque commission est tracée
dans la table `referral_commissions` et dans l’historique du parrain.

## Espace admin

`/admin` (lien « Espace admin » dans le profil, visible seulement pour `role = 'admin'`), avec
un menu **Tableau de bord**, **Recharges** et **Retraits** :

- **Tableau de bord** : demandes à traiter, montants validés/payés, nombre de membres, soldes
  cumulés et dernières demandes.
- **Recharges** : le membre déclare la **référence de transaction** reçue par SMS. Vérifier
  cette référence sur le compte marchand, puis **Valider** (crédite le solde une seule fois) ou
  **Refuser** avec un motif. Une même référence ne peut pas être déclarée deux fois.
- **Retraits** : envoyer l’argent au numéro affiché, puis **Marquer payé** avec la référence du
  transfert. **Refuser** rend le montant au membre.
- Chaque décision enregistre l’admin, la date, le motif ou la référence.
- **Utilisateurs** : liste paginée de tous les comptes (recherche par nom, e-mail, téléphone
  ou code d’invitation ; filtres membres, VIP actifs, admins) et fiche de chaque compte :
  soldes, VIP, parrain, historique, recharges/retraits et filleuls. Consultation seule.
- **Numéros marchands** : saisir le numéro (et le nom du titulaire) de MVola, Orange Money et
  Airtel Money, ou désactiver un opérateur. Un opérateur sans numéro ou désactivé n’accepte pas
  de recharge. Chaque recharge garde le numéro marchand affiché au moment de la demande.

Un admin ne peut pas traiter ses propres demandes.

### Comptes admin par défaut

Au démarrage, l’API crée les comptes suivants s’ils n’existent pas (liste dans
`server/config.js`) avec le mot de passe initial `123456` :

- k-admin@gmail.com
- s-admin@gmail.com
- o-admin@gmail.com

À la première connexion, l’admin doit choisir un nouveau mot de passe (8 caractères minimum)
avant d’accéder à l’espace admin. Une adresse déjà inscrite comme membre n’est jamais promue
automatiquement.

### Changer le mot de passe

Tout compte peut changer son mot de passe : **Profil → Mot de passe** pour les membres
(6 caractères minimum), **Mot de passe** dans le menu de l’espace admin pour les admins.

### Désigner un autre admin

Le compte doit déjà exister :

```powershell
npm run make-admin -- vous@exemple.mg
```

Ou en production, dans **Supabase → SQL Editor** :

```sql
UPDATE public.users SET role = 'admin' WHERE email = 'vous@exemple.mg';
```

Les colonnes nécessaires (`supabase/migrations/20261126000000_admin_space.sql`) sont ajoutées
automatiquement au démarrage de l’API.

## Déploiement Supabase, Render et Vercel

Le dépôt contient `supabase/migrations/`, `render.yaml` et `vercel.json` pour préparer les trois
services. La base PostgreSQL et le bucket privé des justificatifs doivent être créés dans le
même projet Supabase en exécutant le script
[`20261124000000_initial_schema.sql`](./supabase/migrations/20261124000000_initial_schema.sql)
depuis **Supabase → SQL Editor**.

1. Créer le projet Supabase et exécuter la migration SQL une seule fois.
2. Dans **Database → Connect**, copier l’URI du **Session pooler** et remplacer son mot de
   passe par celui du projet. C’est cette URI qui sera la variable `DATABASE_URL` de Render
   (ne pas y ajouter `?sslmode=...`). Dans **Database → Settings → SSL Configuration**,
   télécharger le certificat CA : son contenu PEM sera la variable `DATABASE_SSL_CA`.
3. Créer le service Render depuis le Blueprint `render.yaml`. Configurer `DATABASE_URL`,
   `DATABASE_SSL_CA`, `CLIENT_ORIGIN` et `BASE_URL` (tous deux = domaine Vercel),
   `SUPABASE_URL` et `SUPABASE_SERVICE_ROLE_KEY` dans les variables secrètes du service.
   Le `JWT_SECRET` est généré par Render.
4. Si l’URL Render n’est pas `https://smart-capital-api.onrender.com`, la corriger dans
   `vercel.json`. Vercel relaie `/api` et `/uploads` vers Render : le cookie de session reste
   ainsi sur le domaine du site (indispensable pour Safari/iOS). **Ne pas définir
   `VITE_API_URL`.**
5. Importer le dépôt dans Vercel avec `npm run build` et `dist` comme répertoire de sortie,
   puis déployer.
6. Reporter le domaine de production Vercel dans `CLIENT_ORIGIN` et `BASE_URL` sur Render,
   redéployer l’API et vérifier `https://<domaine-vercel>/api/health`. Les URL de retour
   OAuth (Google, Facebook) doivent utiliser ce même domaine Vercel.

Ne jamais publier ni envoyer dans le chat le mot de passe PostgreSQL ou la clé JWT
`service_role`. Ces valeurs ne doivent être définies que dans les secrets Render ou dans un
fichier `.env` local ignoré par Git. V5/V6 ne sont pas encore disponibles à l’achat. Aucun compte ni historique SQLite local n’est
copié automatiquement vers Supabase.

En production, le serveur refuse de démarrer sans `DATABASE_URL`, un `JWT_SECRET` d’au moins
32 caractères, `CLIENT_ORIGIN` et les identifiants du stockage privé Supabase.
