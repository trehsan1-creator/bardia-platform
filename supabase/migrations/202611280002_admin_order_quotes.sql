-- Add explicit, audited quote confirmation for guest orders.
-- Prices remain NULL until an authorized admin confirms a real lab quote.
create or replace function public.admin_confirm_order_quote(
  p_order_id uuid,
  p_total_price_toman bigint,
  p_note text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor_id uuid;
  v_old_price bigint;
  v_old_confirmed boolean;
  v_payment_status text;
begin
  select id into v_actor_id
  from public.admin_users
  where auth_user_id = auth.uid() and is_active = true;
  if v_actor_id is null then raise exception 'administrator required'; end if;
  if p_total_price_toman is null or p_total_price_toman < 0 then
    raise exception 'invalid quote amount';
  end if;

  select total_price_toman, price_confirmed, payment_status
  into v_old_price, v_old_confirmed, v_payment_status
  from public.orders where id = p_order_id for update;
  if not found then raise exception 'order not found'; end if;
  if v_payment_status = 'paid' then raise exception 'cannot change a paid order quote'; end if;

  update public.orders set
    total_price_toman = p_total_price_toman,
    price_confirmed = true,
    internal_note = case when nullif(trim(p_note), '') is null then internal_note
      else concat_ws(E'\\n', nullif(internal_note, ''), to_char(now() at time zone 'Asia/Tehran', 'YYYY-MM-DD HH24:MI'), trim(p_note)) end,
    updated_at = now()
  where id = p_order_id;

  update public.payments set amount_toman = p_total_price_toman
  where order_id = p_order_id and status in ('pending', 'initiated');

  insert into public.admin_audit_logs (actor_id, action, entity_type, entity_id, details)
  values (v_actor_id, 'quote_confirmed', 'order', p_order_id::text,
    jsonb_build_object('old_total_price_toman', v_old_price, 'was_price_confirmed', v_old_confirmed,
      'total_price_toman', p_total_price_toman));

  return jsonb_build_object('order_id', p_order_id, 'total_price_toman', p_total_price_toman, 'price_confirmed', true);
end;
$$;
revoke all on function public.admin_confirm_order_quote(uuid, bigint, text) from public, anon;
grant execute on function public.admin_confirm_order_quote(uuid, bigint, text) to authenticated;
