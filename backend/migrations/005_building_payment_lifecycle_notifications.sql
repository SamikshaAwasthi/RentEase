-- Keep one charge record for every building, including before an owner submits proof.
ALTER TABLE public.building_payments
  ALTER COLUMN utr_number DROP NOT NULL,
  ALTER COLUMN submitted_at DROP NOT NULL,
  ALTER COLUMN submitted_at DROP DEFAULT,
  ADD COLUMN IF NOT EXISTS transaction_id VARCHAR(100),
  ADD COLUMN IF NOT EXISTS transaction_date DATE;

-- Backfill a pending intent for any existing building that has no payment record.
INSERT INTO public.building_payments (building_id, owner_id, amount)
SELECT b.id, b.owner_id, b.registration_charge
FROM public.buildings b
WHERE NOT EXISTS (
  SELECT 1 FROM public.building_payments p WHERE p.building_id = b.id
);

CREATE UNIQUE INDEX IF NOT EXISTS building_payments_transaction_id_unique_idx
  ON public.building_payments (transaction_id) WHERE transaction_id IS NOT NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'building_payments_transaction_metadata_check'
      AND conrelid = 'public.building_payments'::regclass
  ) THEN
    ALTER TABLE public.building_payments
      ADD CONSTRAINT building_payments_transaction_metadata_check CHECK (
        (transaction_id IS NULL AND transaction_date IS NULL)
        OR (transaction_id IS NOT NULL AND transaction_date IS NOT NULL)
      );
  END IF;
END;
$$;

CREATE TABLE IF NOT EXISTS public.owner_notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  building_id UUID NOT NULL REFERENCES public.buildings(id) ON DELETE CASCADE,
  payment_id UUID REFERENCES public.building_payments(id) ON DELETE SET NULL,
  notification_type VARCHAR(30) NOT NULL CHECK (notification_type IN (
    'PAYMENT_APPROVED', 'PAYMENT_REJECTED', 'BUILDING_DISABLED', 'BUILDING_REENABLED'
  )),
  title VARCHAR(120) NOT NULL,
  message VARCHAR(500) NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS owner_notifications_owner_created_idx
  ON public.owner_notifications (owner_id, created_at DESC);
CREATE INDEX IF NOT EXISTS owner_notifications_owner_unread_idx
  ON public.owner_notifications (owner_id, created_at DESC) WHERE NOT is_read;

CREATE TABLE IF NOT EXISTS public.building_status_audits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  building_id UUID NOT NULL REFERENCES public.buildings(id) ON DELETE RESTRICT,
  admin_id UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
  action VARCHAR(20) NOT NULL CHECK (action IN ('DISABLED', 'REENABLED')),
  reason VARCHAR(500) NOT NULL CHECK (length(trim(reason)) > 0),
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS building_status_audits_building_created_idx
  ON public.building_status_audits (building_id, created_at DESC);
