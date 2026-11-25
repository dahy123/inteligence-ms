CREATE TABLE IF NOT EXISTS public.users (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  phone TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  mode TEXT NOT NULL DEFAULT 'worker',
  vip_level INTEGER NOT NULL DEFAULT 0,
  vip_expires_at TEXT,
  socials TEXT NOT NULL DEFAULT '{}',
  referral_code TEXT NOT NULL UNIQUE,
  referred_by INTEGER REFERENCES public.users(id),
  joined_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS public.wallets (
  user_id INTEGER PRIMARY KEY REFERENCES public.users(id),
  balance INTEGER NOT NULL DEFAULT 0,
  total_earned INTEGER NOT NULL DEFAULT 0,
  total_withdrawn INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS public.transactions (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES public.users(id),
  type TEXT NOT NULL,
  label TEXT NOT NULL,
  amount INTEGER NOT NULL,
  status TEXT NOT NULL,
  date TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS public.payment_requests (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES public.users(id),
  direction TEXT NOT NULL,
  operator TEXT NOT NULL,
  phone TEXT NOT NULL,
  amount INTEGER NOT NULL,
  proof_path TEXT,
  status TEXT NOT NULL DEFAULT 'En attente',
  created_at TEXT NOT NULL,
  processed_at TEXT
);

CREATE TABLE IF NOT EXISTS public.campaigns (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES public.users(id),
  network TEXT NOT NULL,
  action TEXT NOT NULL,
  url TEXT NOT NULL,
  quantity INTEGER NOT NULL,
  budget INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'En cours',
  progress INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS public.campaign_claims (
  campaign_id INTEGER NOT NULL REFERENCES public.campaigns(id),
  user_id INTEGER NOT NULL REFERENCES public.users(id),
  proof_url TEXT,
  status TEXT NOT NULL DEFAULT 'En attente',
  created_at TEXT NOT NULL,
  PRIMARY KEY (campaign_id, user_id)
);

CREATE TABLE IF NOT EXISTS public.daily_claims (
  user_id INTEGER NOT NULL REFERENCES public.users(id),
  claim_date TEXT NOT NULL,
  task_id TEXT NOT NULL,
  created_at TEXT NOT NULL,
  PRIMARY KEY (user_id, claim_date, task_id)
);

CREATE TABLE IF NOT EXISTS public.social_verifications (
  user_id INTEGER NOT NULL REFERENCES public.users(id),
  provider TEXT NOT NULL,
  provider_account_id TEXT NOT NULL UNIQUE,
  display_name TEXT,
  profile_url TEXT,
  verified_at TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'verified',
  verification_code TEXT,
  PRIMARY KEY (user_id, provider)
);

CREATE INDEX IF NOT EXISTS transactions_user_id_id_idx
  ON public.transactions (user_id, id DESC);
CREATE INDEX IF NOT EXISTS payment_requests_user_id_idx
  ON public.payment_requests (user_id);
CREATE INDEX IF NOT EXISTS campaigns_user_id_idx
  ON public.campaigns (user_id);
CREATE INDEX IF NOT EXISTS users_referred_by_idx
  ON public.users (referred_by);

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wallets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campaign_claims ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_claims ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.social_verifications ENABLE ROW LEVEL SECURITY;

INSERT INTO storage.buckets (id, name, public, file_size_limit)
VALUES ('payment-proofs', 'payment-proofs', false, 5242880)
ON CONFLICT (id) DO UPDATE SET
  public = false,
  file_size_limit = 5242880;
