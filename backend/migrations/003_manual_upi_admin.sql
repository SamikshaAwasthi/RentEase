ALTER TYPE public.user_role ADD VALUE IF NOT EXISTS 'ADMIN';

CREATE TABLE IF NOT EXISTS public.building_payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  building_id UUID NOT NULL REFERENCES public.buildings(id) ON DELETE CASCADE,
  owner_id UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
  amount INTEGER NOT NULL CHECK (amount = 1000),
  currency VARCHAR(3) NOT NULL DEFAULT 'INR' CHECK (currency = 'INR'),
  payment_method VARCHAR(20) NOT NULL DEFAULT 'UPI_MANUAL' CHECK (payment_method = 'UPI_MANUAL'),
  utr_number VARCHAR(30) NOT NULL UNIQUE CHECK (utr_number ~ '^[A-Za-z0-9/-]{6,30}$'),
  payment_status VARCHAR(10) NOT NULL DEFAULT 'PENDING' CHECK (payment_status IN ('PENDING', 'PAID', 'REJECTED')),
  submitted_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  verified_at TIMESTAMP,
  verified_by UUID REFERENCES public.users(id) ON DELETE RESTRICT,
  rejection_reason VARCHAR(500),
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT building_payments_review_fields_check CHECK (
    (payment_status = 'PENDING' AND verified_at IS NULL AND verified_by IS NULL AND rejection_reason IS NULL)
    OR (payment_status = 'PAID' AND verified_at IS NOT NULL AND verified_by IS NOT NULL AND rejection_reason IS NULL)
    OR (payment_status = 'REJECTED' AND verified_at IS NOT NULL AND verified_by IS NOT NULL AND rejection_reason IS NOT NULL)
  )
);

CREATE UNIQUE INDEX IF NOT EXISTS building_payments_one_pending_per_building_idx
  ON public.building_payments (building_id) WHERE payment_status = 'PENDING';
CREATE UNIQUE INDEX IF NOT EXISTS building_payments_one_approved_per_building_idx
  ON public.building_payments (building_id) WHERE payment_status = 'PAID';
CREATE INDEX IF NOT EXISTS building_payments_status_submitted_idx
  ON public.building_payments (payment_status, submitted_at DESC);
CREATE INDEX IF NOT EXISTS building_payments_owner_submitted_idx
  ON public.building_payments (owner_id, submitted_at DESC);

CREATE TABLE IF NOT EXISTS public.building_payment_audits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  payment_id UUID NOT NULL REFERENCES public.building_payments(id) ON DELETE RESTRICT,
  admin_id UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
  decision VARCHAR(10) NOT NULL CHECK (decision IN ('APPROVED', 'REJECTED')),
  rejection_reason VARCHAR(500),
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT building_payment_audits_reason_check CHECK (
    (decision = 'APPROVED' AND rejection_reason IS NULL)
    OR (decision = 'REJECTED' AND rejection_reason IS NOT NULL)
  )
);

CREATE INDEX IF NOT EXISTS building_payment_audits_payment_created_idx
  ON public.building_payment_audits (payment_id, created_at DESC);
