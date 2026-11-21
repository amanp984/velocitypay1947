ALTER TABLE public.transactions
  ADD COLUMN IF NOT EXISTS payment_method text;

CREATE OR REPLACE FUNCTION public.process_payment(
  p_owner_id text,
  p_sender_account_id uuid,
  p_beneficiary_id uuid,
  p_receiver_name text,
  p_receiver_bank_id text,
  p_receiver_bank text,
  p_receiver_account text,
  p_receiver_upi_id text,
  p_amount numeric,
  p_note text
)
RETURNS public.transactions
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_sender public.accounts;
  v_txn public.transactions;
  v_utr text;
  v_txnid text;
BEGIN
  IF auth.uid() IS NULL OR p_owner_id IS DISTINCT FROM auth.uid()::text THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;

  SELECT * INTO v_sender
  FROM public.accounts
  WHERE id = p_sender_account_id AND owner_id = p_owner_id
  FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Sender account not found';
  END IF;
  IF v_sender.available_balance < p_amount THEN
    RAISE EXCEPTION 'Insufficient balance';
  END IF;

  UPDATE public.accounts
  SET available_balance = available_balance - p_amount
  WHERE id = p_sender_account_id;

  LOOP
    v_utr := lpad((floor(random() * 900000000000) + 100000000000)::bigint::text, 12, '0');
    EXIT WHEN NOT EXISTS (SELECT 1 FROM public.transactions WHERE utr = v_utr);
  END LOOP;
  v_txnid := lpad((floor(random() * 900000000000) + 100000000000)::bigint::text, 12, '0');

  INSERT INTO public.transactions(
    owner_id, sender_account_id, beneficiary_id, sender_bank_id, sender_bank_name, sender_account_masked,
    receiver_name, receiver_bank_id, receiver_bank, receiver_account, receiver_upi_id, payment_method,
    amount, utr, transaction_id, status, type, note
  ) VALUES (
    p_owner_id, p_sender_account_id, p_beneficiary_id, v_sender.bank_id,
    (SELECT bank_name FROM public.banks WHERE id = v_sender.bank_id),
    'xx' || right(v_sender.account_number, 4),
    p_receiver_name, p_receiver_bank_id, p_receiver_bank, p_receiver_account, p_receiver_upi_id,
    CASE WHEN NULLIF(p_receiver_upi_id, '') IS NOT NULL THEN 'upi' ELSE 'bank_transfer' END,
    p_amount, v_utr, v_txnid, 'success', 'sent', p_note
  ) RETURNING * INTO v_txn;

  RETURN v_txn;
END;
$function$;