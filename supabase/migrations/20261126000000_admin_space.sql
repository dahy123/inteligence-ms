-- Espace admin : rôle membre/admin et traçabilité des décisions sur les paiements.
-- Idempotent : l'API l'applique aussi au démarrage (server/db.js, ensureSchema).

ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS role TEXT NOT NULL DEFAULT 'member';

ALTER TABLE public.payment_requests
  ADD COLUMN IF NOT EXISTS transaction_id INTEGER REFERENCES public.transactions(id),
  ADD COLUMN IF NOT EXISTS decided_by INTEGER REFERENCES public.users(id),
  ADD COLUMN IF NOT EXISTS decision_note TEXT,
  ADD COLUMN IF NOT EXISTS payout_reference TEXT;

CREATE INDEX IF NOT EXISTS payment_requests_status_idx
  ON public.payment_requests (status, direction, id);

-- Désigner le premier administrateur (remplacer l'e-mail) :
-- UPDATE public.users SET role = 'admin' WHERE email = 'vous@exemple.mg';
