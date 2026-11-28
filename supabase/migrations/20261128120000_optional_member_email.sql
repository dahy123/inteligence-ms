-- Les membres s'inscrivent avec leur numéro de téléphone seulement : l'e-mail devient facultatif.
-- Les comptes admin gardent leur e-mail. Idempotent : l'API l'applique aussi au démarrage (server/db.js).

ALTER TABLE public.users ALTER COLUMN email DROP NOT NULL;
