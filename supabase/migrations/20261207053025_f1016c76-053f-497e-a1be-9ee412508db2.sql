ALTER TABLE public.wallet_transactions ADD COLUMN IF NOT EXISTS balance_after numeric;
CREATE OR REPLACE FUNCTION public.tg_wallet_txn_balance_after() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.balance_after IS NULL THEN
    SELECT w.balance INTO NEW.balance_after FROM public.wallets w WHERE w.user_id = NEW.user_id;
  END IF;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.tg_wallet_txn_balance_after() FROM public, anon, authenticated;
DROP TRIGGER IF EXISTS wallet_txn_balance_after ON public.wallet_transactions;
CREATE TRIGGER wallet_txn_balance_after BEFORE INSERT ON public.wallet_transactions FOR EACH ROW EXECUTE FUNCTION public.tg_wallet_txn_balance_after();