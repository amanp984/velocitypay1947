-- Banks master table (text PK = slug to match app)
CREATE TABLE public.banks (
  id text PRIMARY KEY,
  bank_name text NOT NULL,
  short text NOT NULL DEFAULT '',
  color text NOT NULL DEFAULT '#1B4F8B',
  category text NOT NULL DEFAULT 'Other',
  logo_url text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.banks TO anon, authenticated;
GRANT ALL ON public.banks TO service_role;
ALTER TABLE public.banks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "banks readable by all" ON public.banks FOR SELECT USING (true);

CREATE TABLE public.accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id text NOT NULL,
  bank_id text NOT NULL REFERENCES public.banks(id),
  holder_name text NOT NULL,
  account_number text NOT NULL,
  ifsc text,
  available_balance numeric(14,2) NOT NULL DEFAULT 0,
  is_primary boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX accounts_owner_idx ON public.accounts(owner_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.accounts TO anon, authenticated;
GRANT ALL ON public.accounts TO service_role;
ALTER TABLE public.accounts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "accounts open demo" ON public.accounts FOR ALL USING (true) WITH CHECK (true);

CREATE TABLE public.beneficiaries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id text NOT NULL,
  bank_id text NOT NULL REFERENCES public.banks(id),
  account_holder text NOT NULL,
  account_number text NOT NULL,
  ifsc text,
  nickname text,
  mobile text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(owner_id, account_number)
);
CREATE INDEX beneficiaries_owner_idx ON public.beneficiaries(owner_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.beneficiaries TO anon, authenticated;
GRANT ALL ON public.beneficiaries TO service_role;
ALTER TABLE public.beneficiaries ENABLE ROW LEVEL SECURITY;
CREATE POLICY "beneficiaries open demo" ON public.beneficiaries FOR ALL USING (true) WITH CHECK (true);

CREATE TABLE public.transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id text NOT NULL,
  sender_account_id uuid REFERENCES public.accounts(id) ON DELETE SET NULL,
  beneficiary_id uuid REFERENCES public.beneficiaries(id) ON DELETE SET NULL,
  sender_bank_id text,
  sender_bank_name text,
  sender_account_masked text,
  receiver_name text NOT NULL,
  receiver_bank_id text,
  receiver_bank text,
  receiver_account text,
  receiver_upi_id text,
  amount numeric(14,2) NOT NULL,
  utr text NOT NULL,
  transaction_id text NOT NULL,
  status text NOT NULL DEFAULT 'success',
  type text NOT NULL DEFAULT 'sent',
  note text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX transactions_owner_idx ON public.transactions(owner_id, created_at DESC);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.transactions TO anon, authenticated;
GRANT ALL ON public.transactions TO service_role;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "transactions open demo" ON public.transactions FOR ALL USING (true) WITH CHECK (true);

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
) RETURNS public.transactions
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_sender public.accounts;
  v_txn public.transactions;
  v_utr text;
  v_txnid text;
BEGIN
  SELECT * INTO v_sender FROM public.accounts WHERE id = p_sender_account_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Sender account not found';
  END IF;
  IF v_sender.available_balance < p_amount THEN
    RAISE EXCEPTION 'Insufficient balance';
  END IF;
  UPDATE public.accounts SET available_balance = available_balance - p_amount WHERE id = p_sender_account_id;
  v_utr := lpad((floor(random() * 9000000000) + 1000000000)::bigint::text, 10, '0');
  v_txnid := lpad((floor(random() * 900000000000) + 100000000000)::bigint::text, 12, '0');
  INSERT INTO public.transactions(
    owner_id, sender_account_id, beneficiary_id, sender_bank_id, sender_bank_name, sender_account_masked,
    receiver_name, receiver_bank_id, receiver_bank, receiver_account, receiver_upi_id,
    amount, utr, transaction_id, status, type, note
  ) VALUES (
    p_owner_id, p_sender_account_id, p_beneficiary_id, v_sender.bank_id,
    (SELECT bank_name FROM public.banks WHERE id = v_sender.bank_id),
    'xx' || right(v_sender.account_number, 4),
    p_receiver_name, p_receiver_bank_id, p_receiver_bank, p_receiver_account, p_receiver_upi_id,
    p_amount, v_utr, v_txnid, 'success', 'sent', p_note
  ) RETURNING * INTO v_txn;
  RETURN v_txn;
END;
$$;
GRANT EXECUTE ON FUNCTION public.process_payment TO anon, authenticated;

INSERT INTO public.banks (id, bank_name, short, color, category) VALUES
  ('state-bank-of-india', 'State Bank of India', 'SBI', '#22409A', 'Public Sector'),
  ('bank-of-baroda', 'Bank of Baroda', 'BOB', '#F26522', 'Public Sector'),
  ('punjab-national-bank', 'Punjab National Bank', 'PNB', '#A6192E', 'Public Sector'),
  ('canara-bank', 'Canara Bank', 'CNB', '#00573F', 'Public Sector'),
  ('union-bank-of-india', 'Union Bank of India', 'UBI', '#E03A3E', 'Public Sector'),
  ('indian-bank', 'Indian Bank', 'INDB', '#1B4F8B', 'Public Sector'),
  ('bank-of-india', 'Bank of India', 'BOI', '#F58220', 'Public Sector'),
  ('central-bank-of-india', 'Central Bank of India', 'CBI', '#9B1B30', 'Public Sector'),
  ('indian-overseas-bank', 'Indian Overseas Bank', 'IOB', '#1F3A93', 'Public Sector'),
  ('uco-bank', 'UCO Bank', 'UCO', '#1D5C9E', 'Public Sector'),
  ('bank-of-maharashtra', 'Bank of Maharashtra', 'BOM', '#FBB034', 'Public Sector'),
  ('punjab-and-sind-bank', 'Punjab & Sind Bank', 'PSB', '#1E5BA8', 'Public Sector'),
  ('hdfc-bank', 'HDFC Bank', 'HDFC', '#004C8F', 'Private Sector'),
  ('icici-bank', 'ICICI Bank', 'ICICI', '#B02A30', 'Private Sector'),
  ('axis-bank', 'Axis Bank', 'AXIS', '#97144D', 'Private Sector'),
  ('kotak-mahindra-bank', 'Kotak Mahindra Bank', 'KOTAK', '#ED1C24', 'Private Sector'),
  ('indusind-bank', 'IndusInd Bank', 'INDS', '#7B2D8E', 'Private Sector'),
  ('yes-bank', 'Yes Bank', 'YES', '#00518F', 'Private Sector'),
  ('idfc-first-bank', 'IDFC FIRST Bank', 'IDFC', '#9B1B30', 'Private Sector'),
  ('federal-bank', 'Federal Bank', 'FED', '#1E5BA8', 'Private Sector'),
  ('rbl-bank', 'RBL Bank', 'RBL', '#0F2C5F', 'Private Sector'),
  ('south-indian-bank', 'South Indian Bank', 'SIB', '#C1272D', 'Private Sector'),
  ('karur-vysya-bank', 'Karur Vysya Bank', 'KVB', '#1B4F8B', 'Private Sector'),
  ('city-union-bank', 'City Union Bank', 'CUB', '#0F4C81', 'Private Sector'),
  ('tamilnad-mercantile-bank', 'Tamilnad Mercantile Bank', 'TMB', '#1B4F8B', 'Private Sector'),
  ('karnataka-bank', 'Karnataka Bank', 'KBL', '#A6192E', 'Private Sector'),
  ('dcb-bank', 'DCB Bank', 'DCB', '#0F4C81', 'Private Sector'),
  ('csb-bank', 'CSB Bank', 'CSB', '#0B6E4F', 'Private Sector'),
  ('nainital-bank', 'Nainital Bank', 'NTB', '#1B4F8B', 'Private Sector'),
  ('jammu-and-kashmir-bank', 'Jammu & Kashmir Bank', 'JKB', '#7A1F3D', 'Private Sector'),
  ('au-small-finance-bank', 'AU Small Finance Bank', 'AU', '#E40046', 'Small Finance'),
  ('ujjivan-small-finance-bank', 'Ujjivan Small Finance Bank', 'UJSF', '#7B2D8E', 'Small Finance'),
  ('equitas-small-finance-bank', 'Equitas Small Finance Bank', 'EQSF', '#1D5C9E', 'Small Finance'),
  ('jana-small-finance-bank', 'Jana Small Finance Bank', 'JNSF', '#0F2C5F', 'Small Finance'),
  ('suryoday-small-finance-bank', 'Suryoday Small Finance Bank', 'SRSF', '#F58220', 'Small Finance'),
  ('utkarsh-small-finance-bank', 'Utkarsh Small Finance Bank', 'UTSF', '#1E5BA8', 'Small Finance'),
  ('esaf-small-finance-bank', 'ESAF Small Finance Bank', 'ESAF', '#0B6E4F', 'Small Finance'),
  ('capital-small-finance-bank', 'Capital Small Finance Bank', 'CPSF', '#1B4F8B', 'Small Finance'),
  ('fincare-small-finance-bank', 'Fincare Small Finance Bank', 'FCSF', '#9B1B30', 'Small Finance'),
  ('north-east-small-finance-bank', 'North East Small Finance Bank', 'NESF', '#00573F', 'Small Finance'),
  ('shivalik-small-finance-bank', 'Shivalik Small Finance Bank', 'SHSF', '#1F3A93', 'Small Finance'),
  ('unity-small-finance-bank', 'Unity Small Finance Bank', 'UNSF', '#A6192E', 'Small Finance'),
  ('hsbc-india', 'HSBC India', 'HSBC', '#DB0011', 'Foreign'),
  ('standard-chartered-bank', 'Standard Chartered Bank', 'SCB', '#0473EA', 'Foreign'),
  ('citibank-india', 'Citibank India', 'CITI', '#1A4480', 'Foreign'),
  ('deutsche-bank-india', 'Deutsche Bank India', 'DB', '#0018A8', 'Foreign'),
  ('dbs-bank-india', 'DBS Bank India', 'DBS', '#E60012', 'Foreign'),
  ('bank-of-america', 'Bank of America', 'BOA', '#012169', 'Foreign'),
  ('jpmorgan-chase-bank', 'JPMorgan Chase Bank', 'JPMC', '#1B4F8B', 'Foreign'),
  ('bnp-paribas', 'BNP Paribas', 'BNPP', '#00915A', 'Foreign'),
  ('barclays-bank', 'Barclays Bank', 'BARC', '#00AEEF', 'Foreign'),
  ('saraswat-bank', 'Saraswat Bank', 'SRSW', '#0F4C81', 'Cooperative'),
  ('cosmos-bank', 'Cosmos Bank', 'CSMS', '#A6192E', 'Cooperative'),
  ('bassein-catholic-cooperative-bank', 'Bassein Catholic Cooperative Bank', 'BCCB', '#1B4F8B', 'Cooperative'),
  ('abhyudaya-cooperative-bank', 'Abhyudaya Cooperative Bank', 'ABHY', '#0B6E4F', 'Cooperative'),
  ('bharat-cooperative-bank', 'Bharat Cooperative Bank', 'BRTC', '#F58220', 'Cooperative'),
  ('nkgsb-cooperative-bank', 'NKGSB Cooperative Bank', 'NKGSB', '#1E5BA8', 'Cooperative'),
  ('thane-bharat-sahakari-bank', 'Thane Bharat Sahakari Bank', 'TBSB', '#9B1B30', 'Cooperative'),
  ('kalupur-commercial-cooperative-bank', 'Kalupur Commercial Cooperative Bank', 'KCCB', '#1F3A93', 'Cooperative'),
  ('mehsana-urban-cooperative-bank', 'Mehsana Urban Cooperative Bank', 'MUCB', '#00573F', 'Cooperative'),
  ('rajkot-nagarik-sahakari-bank', 'Rajkot Nagarik Sahakari Bank', 'RNSB', '#7A1F3D', 'Cooperative'),
  ('bandhan-bank', 'Bandhan Bank', 'BDHN', '#E03A3E', 'Payments & Other'),
  ('idbi-bank', 'IDBI Bank', 'IDBI', '#0F4C81', 'Payments & Other'),
  ('paytm-payments-bank', 'Paytm Payments Bank', 'PPB', '#00BAF2', 'Payments & Other'),
  ('india-post-payments-bank', 'India Post Payments Bank', 'IPPB', '#A6192E', 'Payments & Other'),
  ('airtel-payments-bank', 'Airtel Payments Bank', 'APB', '#ED1C24', 'Payments & Other'),
  ('nsdl-payments-bank', 'NSDL Payments Bank', 'NSDL', '#1B4F8B', 'Payments & Other'),
  ('fino-payments-bank', 'Fino Payments Bank', 'FINO', '#F58220', 'Payments & Other'),
  ('dhanlaxmi-bank', 'Dhanlaxmi Bank', 'DLB', '#7A1F3D', 'Payments & Other'),
  ('catholic-syrian-bank', 'Catholic Syrian Bank', 'CSYB', '#0B6E4F', 'Payments & Other')
ON CONFLICT (id) DO NOTHING;