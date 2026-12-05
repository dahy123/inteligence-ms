# Smart Capital

Application React/Vite avec API Express, SQLite pour le développement local et MySQL
pour la production (hébergement 02switch).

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

Le compte doit déjà exister (inscrivez-vous d’abord dans l’application). En production, la
même commande `npm run make-admin` peut être lancée sur le serveur, ou la requête SQL
équivalente dans phpMyAdmin :

```sql
UPDATE users SET role = 'admin' WHERE email = 'vous@exemple.mg';
```

Les colonnes nécessaires sont ajoutées automatiquement au démarrage de l’API.

## Déploiement sur 02switch

Hébergement cible : 02switch (offre mutualisée Node.js) avec base de données MySQL.
Les justificatifs de paiement sont stockés localement sur le serveur, dans `data/uploads/`
(dossier persistant à créer et à sauvegarder).

### 1. Base de données MySQL

1. Créer une base de données MySQL depuis le panneau 02switch (cPanel → Bases de données
   MySQL) et un utilisateur avec tous les privilèges sur cette base.
2. Importer le schéma initial : créer les tables (`users`, `wallets`, `transactions`,
   `payment_requests`, `campaigns`, `campaign_claims`, `daily_claims`,
   `social_verifications`, `payment_operators`, `referral_commissions`) via phpMyAdmin
   (export SQL depuis l’environnement de développement, ou script fourni par le projet).
   Les colonnes d’administration sont ajoutées automatiquement au démarrage de l’API via
   `ensureSchema()`.
3. Renseigner les variables `MYSQL_HOST`, `MYSQL_PORT`, `MYSQL_USER`, `MYSQL_PASSWORD` et
   `MYSQL_DATABASE` dans le fichier `.env` du serveur (voir `.env.example`).

### 2. Application Node.js

1. Uploader le dépôt (sans `node_modules`, `dist`, `data`) sur le compte 02switch.
2. Lancer `npm ci` puis `npm run build` pour générer `dist/`.
3. Configurer le point d’entrée Node.js sur `server/app.js` (ou `npm run start:server`)
   et le port fourni par 02switch (`PORT`).
4. Définir les variables d’environnement dans le panneau 02switch :
   `NODE_ENV=production`, `JWT_SECRET` (32 caractères minimum), `CLIENT_ORIGIN` et
   `BASE_URL` (domaine du site), `MYSQL_*`. **Ne pas définir `VITE_API_URL`** : le
   frontend et l’API partagent le même domaine.
5. Créer le dossier `data/uploads` et lui donner les droits d’écriture pour l’utilisateur
   Node.js.
6. Vérifier `https://<domaine>/api/health`.

### 3. Comptes administrateurs

Les comptes admin par défaut sont créés au premier démarrage (voir section
« Comptes admin par défaut »). Pour désigner un autre admin :

```powershell
npm run make-admin -- vous@exemple.mg
```

ou dans phpMyAdmin :

```sql
UPDATE users SET role = 'admin' WHERE email = 'vous@exemple.mg';
```

### Notes

- Ne jamais publier ni envoyer dans le chat le mot de passe MySQL ou la clé JWT.
  Ces valeurs ne doivent être définies que dans les secrets 02switch ou dans un fichier
  `.env` local ignoré par Git.
- V5/V6 ne sont pas encore disponibles à l’achat.
- Aucun compte ni historique SQLite local n’est copié automatiquement vers MySQL.
- En production, le serveur refuse de démarrer sans `MYSQL_HOST`, `MYSQL_USER`,
  `MYSQL_DATABASE`, un `JWT_SECRET` d’au moins 32 caractères et `CLIENT_ORIGIN`.
