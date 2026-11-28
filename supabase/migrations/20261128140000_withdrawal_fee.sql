-- Frais de retrait (10 % du montant demandé) : le membre est débité du montant demandé,
-- l'administrateur lui envoie le montant moins ces frais. Idempotent : l'API l'applique aussi
-- au démarrage (server/db.js).

ALTER TABLE public.payment_requests ADD COLUMN IF NOT EXISTS fee INTEGER NOT NULL DEFAULT 0;
