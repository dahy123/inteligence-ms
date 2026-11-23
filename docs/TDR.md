# TDR — MVP Smart Capital mobile

**Version :** 1.0  
**Date :** 23 novembre 2026  
**Objet :** cadrage fonctionnel du MVP mobile de Smart Capital

## 1. Contexte

Smart Capital est recentré sur une première version simple, conçue d’abord pour les
téléphones. Cette version permet à un membre de consulter son solde, ouvrir ses cadeaux
quotidiens selon son niveau VIP, choisir un abonnement, inviter des membres et consulter son
profil.

## 2. Objectifs

- Réduire l’interface aux fonctions nécessaires au premier lancement.
- Faciliter la navigation à une main sur mobile.
- Appliquer les règles de tâches et de VIP côté serveur.
- Préparer les paiements Mobile Money sans afficher une recharge comme payée avant contrôle.

## 3. Utilisateurs

- **Membre :** s’inscrit, choisit un niveau VIP, ouvre les cadeaux quotidiens et peut inviter
  de nouveaux membres.
- **Opérateur de gestion :** vérifie manuellement les preuves de paiement et traite les demandes.

La création de campagnes par annonceur, les commissions de parrainage et les tâches bonus ne
font pas partie du périmètre du MVP. Le suivi des inscriptions par lien d’invitation est inclus.

## 4. Périmètre fonctionnel

### Navigation mobile

L’application privée comporte quatre boutons fixes en bas de l’écran :

1. **Accueil** — solde, niveau VIP, boutons de recharge/retrait, progression du quota
   quotidien et activité récente.
2. **Tâches** — trois cadeaux animés disponibles selon le niveau VIP et le quota du jour.
3. **VIP** — présentation et achat des six niveaux payants.
4. **Profil** — informations du membre, accès au portefeuille, programme d’affiliation et
   déconnexion.

Le portefeuille est une page secondaire accessible depuis les boutons de l’accueil et le profil. Il propose
les demandes de recharge/retrait. Les boutons de navigation respectent la zone de sécurité du
téléphone (encoche et barre système).

### Niveaux VIP de référence

Les montants ci-dessous reprennent les paramètres actuellement présents dans le projet et
doivent être confirmés par le propriétaire avant tout paiement réel.

| Niveau | Prix pour 25 jours | Quota quotidien | Accès |
|---|---:|---:|---|
| V1 | 30 000 Ar | 3 cadeaux | Cadeaux de niveau 0 à 1 |
| V2 | 60 000 Ar | 3 cadeaux | Cadeaux de niveau 0 à 2 |
| V3 | 180 000 Ar | 3 cadeaux | Cadeaux de niveau 0 à 3 |
| V4 | 540 000 Ar | 3 cadeaux | Cadeaux de niveau 0 à 4 |
| V5 | 1 620 000 Ar | 3 cadeaux | Cadeaux de niveau 0 à 5 |
| V6 | 4 860 000 Ar | 3 cadeaux | Tous les cadeaux, jusqu’au niveau 6 |

Un accès gratuit de niveau 0 existe dans le code, mais n’est pas présenté comme un des six
abonnements payants. Le niveau VIP détermine les cadeaux accessibles ; dans la règle actuelle,
le quota reste de trois cadeaux par jour à chaque niveau.

Les cartes V5 et V6 restent visibles, mais sont floutées et non achetables pour le moment.
Le serveur doit également refuser toute demande d’achat de ces niveaux jusqu’à leur activation.

Les récompenses des cadeaux sont celles de `src/data/tasks.js`. Toute modification des tarifs,
des durées, des quotas ou des gains doit être validée avant lancement.

### Paiements

Les opérateurs prévus sont :

- MVola (Telma) ;
- Orange Money ;
- Airtel Money.

Une demande de recharge ou de retrait doit avoir un statut explicite. Une recharge demeure
**en attente** jusqu’à vérification effective du transfert ; elle ne doit pas augmenter le
solde avant validation. Les numéros actuellement affichés sont des exemples et ne sont pas
des coordonnées marchandes de production.

Le délai annoncé pour traiter un retrait est de 48 heures. Si le paiement n’est pas reçu après
ce délai, le membre doit contacter l’administrateur. Le mot de passe du compte est demandé et
vérifié côté serveur avant l’enregistrement d’un retrait.

### Sécurité et règles métier

- Le serveur est l’autorité pour les soldes, quotas, récompenses et achats VIP.
- Un cadeau ne peut être crédité qu’une seule fois par membre et par journée.
- Une même demande de paiement ne peut être approuvée deux fois.
- Un VIP expiré ne donne plus accès aux tâches de son niveau.
- Les données et preuves de paiement ne sont visibles que par le membre concerné et les
  personnes habilitées à les vérifier.

## 5. Hors périmètre du MVP

- Espace annonceur et création de campagnes.
- Tâches bonus et commissions de parrainage.
- Paiement Mobile Money automatique par API opérateur.
- Notifications SMS/push et application publiée sur les boutiques.
- Toute promesse de rendement financier garanti.

## 6. Livrables attendus

- Interface responsive mobile avec navigation basse à quatre destinations.
- API sécurisée et base de données persistante.
- Gestion des six niveaux VIP, cadeaux quotidiens et historique.
- Lien de parrainage prérempli à l’inscription et décompte des membres inscrits parrainés ;
  aucune commission ou prime n’est créditée dans le MVP.
- Parcours de demandes Mobile Money pour les trois opérateurs.
- Interface ou procédure d’administration pour approuver/refuser paiements.
- Tests fonctionnels mobile et documentation d’exploitation.

## 7. Critères d’acceptation

- Sur un écran mobile, les quatre destinations principales restent accessibles en bas.
- Le membre ne voit que les cadeaux accessibles à son niveau et son quota restant.
- Un membre ne peut pas réclamer deux fois le même cadeau le même jour.
- L’achat d’un niveau supérieur vérifie le solde côté serveur.
- Une recharge en attente ne modifie pas le solde disponible.
- MVola, Orange Money et Airtel Money sont proposés comme opérateurs distincts.
- Une demande approuvée est créditée une seule fois ; une demande refusée ne l’est pas.
- Le profil ouvre le programme d’affiliation et fournit un lien partageable qui rattache le
  nouvel inscrit au parrain.

## 8. Points à confirmer avant mise en production

1. Confirmer les prix, la durée de 25 jours, le quota de trois tâches et les gains.
2. Fournir les vrais numéros marchands et les justificatifs opérateur.
3. Définir les règles de validation, les délais, les frais et les remboursements.
4. Définir les données de retrait requises (opérateur et numéro du membre).
5. Valider les obligations légales, fiscales et de protection des données applicables.

