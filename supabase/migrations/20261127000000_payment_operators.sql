-- Numéros marchands Mobile Money modifiables depuis l'espace admin.
-- Idempotent : l'API l'applique aussi au démarrage (server/db.js, ensureSchema).

CREATE TABLE IF NOT EXISTS public.payment_operators (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  merchant_number TEXT NOT NULL DEFAULT '',
  account_name TEXT NOT NULL DEFAULT '',
  enabled INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT,
  updated_by INTEGER REFERENCES public.users(id)
);

INSERT INTO public.payment_operators (id, name) VALUES
  ('mvola', 'MVola'),
  ('orange', 'Orange Money'),
  ('airtel', 'Airtel Money')
ON CONFLICT (id) DO NOTHING;

ALTER TABLE public.payment_operators ENABLE ROW LEVEL SECURITY;

-- Numéro marchand utilisé au moment de chaque recharge (trace pour la vérification).
ALTER TABLE public.payment_requests
  ADD COLUMN IF NOT EXISTS merchant_number TEXT;
