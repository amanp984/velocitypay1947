INSERT INTO public.banks (id, bank_name, short, color, category, is_active)
VALUES ('upi', 'UPI', 'UPI', '#1f6e57', 'Payments & Other', true)
ON CONFLICT (id) DO UPDATE SET
  bank_name = EXCLUDED.bank_name,
  short = EXCLUDED.short,
  color = EXCLUDED.color,
  category = EXCLUDED.category,
  is_active = true;
