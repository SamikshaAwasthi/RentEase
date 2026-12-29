DO $$
BEGIN
  CREATE TYPE public.user_role AS ENUM ('OWNER', 'TENANT');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END;
$$;

CREATE TABLE IF NOT EXISTS public.users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL,
  mobile_number VARCHAR(15) NOT NULL,
  password_hash TEXT NOT NULL,
  role public.user_role NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT users_mobile_number_key UNIQUE (mobile_number)
);

CREATE UNIQUE INDEX IF NOT EXISTS users_email_lower_unique_idx
  ON public.users (LOWER(email));

CREATE INDEX IF NOT EXISTS users_role_active_idx
  ON public.users (role, is_active);
