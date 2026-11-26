-- Commission de parrainage : 10 % du prix du niveau VIP, versée au parrain direct à chaque
-- achat VIP du filleul. Idempotent : l'API l'applique aussi au démarrage (server/db.js).

CREATE TABLE IF NOT EXISTS public.referral_commissions (
  id SERIAL PRIMARY KEY,
  referrer_id INTEGER NOT NULL REFERENCES public.users(id),
  referred_id INTEGER NOT NULL REFERENCES public.users(id),
  vip_level INTEGER NOT NULL,
  base_amount INTEGER NOT NULL,
  amount INTEGER NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS referral_commissions_referrer_idx
  ON public.referral_commissions (referrer_id, id);

ALTER TABLE public.referral_commissions ENABLE ROW LEVEL SECURITY;
