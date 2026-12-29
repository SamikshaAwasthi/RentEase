CREATE TABLE IF NOT EXISTS public.buildings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  building_name VARCHAR(120) NOT NULL,
  property_type VARCHAR(20) NOT NULL CHECK (property_type IN ('RESIDENTIAL', 'COMMERCIAL')),
  address VARCHAR(250) NOT NULL,
  city VARCHAR(100) NOT NULL,
  state VARCHAR(100) NOT NULL,
  pincode VARCHAR(6) NOT NULL CHECK (pincode ~ '^[0-9]{6}$'),
  total_floors INTEGER NOT NULL CHECK (total_floors > 0),
  total_units INTEGER NOT NULL CHECK (total_units > 0),
  registration_charge INTEGER NOT NULL DEFAULT 1000 CHECK (registration_charge = 1000),
  payment_status VARCHAR(10) NOT NULL DEFAULT 'PENDING' CHECK (payment_status IN ('PENDING', 'PAID', 'FAILED', 'REFUNDED')),
  building_status VARCHAR(20) NOT NULL DEFAULT 'PENDING_ACTIVATION' CHECK (building_status IN ('PENDING_ACTIVATION', 'ACTIVE', 'INACTIVE')),
  request_key UUID NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT buildings_owner_request_key_unique UNIQUE (owner_id, request_key)
);

CREATE INDEX IF NOT EXISTS buildings_owner_created_idx ON public.buildings (owner_id, created_at DESC);
CREATE INDEX IF NOT EXISTS buildings_owner_status_idx ON public.buildings (owner_id, building_status, payment_status);
