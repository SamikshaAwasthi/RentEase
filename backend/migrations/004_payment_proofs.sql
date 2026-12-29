ALTER TABLE public.building_payments
  ADD COLUMN IF NOT EXISTS payment_proof_data BYTEA,
  ADD COLUMN IF NOT EXISTS payment_proof_mime_type VARCHAR(30),
  ADD COLUMN IF NOT EXISTS payment_proof_size INTEGER;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'building_payments_proof_fields_check'
      AND conrelid = 'public.building_payments'::regclass
  ) THEN
    ALTER TABLE public.building_payments
      ADD CONSTRAINT building_payments_proof_fields_check CHECK (
        (payment_proof_data IS NULL AND payment_proof_mime_type IS NULL AND payment_proof_size IS NULL)
        OR (payment_proof_data IS NOT NULL AND payment_proof_mime_type IS NOT NULL
            AND payment_proof_mime_type IN ('image/jpeg', 'image/png', 'image/webp')
            AND payment_proof_size IS NOT NULL AND payment_proof_size BETWEEN 1 AND 5242880)
      );
  END IF;
END;
$$;
