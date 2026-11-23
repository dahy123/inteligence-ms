# Smart Capital

Application React/Vite avec API Express et base SQLite locale.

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

## Compte de démonstration

- E-mail : demo@smartcapital.mg
- Mot de passe : demo123

## Production

Définir les variables d’environnement suivantes :

- `JWT_SECRET` : secret long et aléatoire
- `CLIENT_ORIGIN` : origine autorisée du frontend
- `PORT` : port de l’API
- `NODE_ENV=production`
- `BASE_URL` : URL publique de l’API, par exemple `https://api.smartcapital.mg`

La base SQLite est créée dans `data/smart-capital.sqlite`. Les fichiers téléversés sont
stockés dans `data/uploads`.
