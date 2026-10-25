-- Phone alerts server job (spec T-163). One read gives, for each person with
-- an alert switched on and a phone added, what the alert rules need. Only
-- the server job (service role) may call it.

create function public.alert_candidates(p_today date)
returns table (
  user_id uuid,
  food boolean,
  weekly boolean,
  coach boolean,
  log_time text,
  logged_today boolean,
  logged_yesterday boolean,
  weekly_due boolean,
  coach_unread int,
  sent_today text[]
)
language sql stable security definer set search_path = public as $$
  select
    s.user_id, s.food, s.weekly, s.coach, p.log_time,
    exists (select 1 from food_logs f where f.user_id = s.user_id and f.logged_on = p_today),
    exists (select 1 from food_logs f where f.user_id = s.user_id and f.logged_on = p_today - 1),
    -- A weekly check is due every 7 days on a suggested step the person set.
    coalesce((
      select t.source = 'suggested' and t.set_by = s.user_id
        and p_today - t.starts_on >= 7 and (p_today - t.starts_on) % 7 = 0
      from diet_targets t
      where t.user_id = s.user_id and t.starts_on <= p_today
      order by t.starts_on desc, t.created_at desc
      limit 1
    ), false),
    -- Unread messages from their coach since the last coach alert.
    (select count(*)::int from chat_messages m
      join coach_clients c on c.id = m.link_id and c.status = 'active' and c.client_id = s.user_id
      where m.sender_id = c.coach_id and m.read_at is null
        and m.created_at > coalesce((select max(a.sent_at) from alerts_sent a where a.user_id = s.user_id and a.kind = 'coach'), '-infinity')),
    coalesce((select array_agg(a.kind order by a.sent_at) from alerts_sent a where a.user_id = s.user_id and a.sent_on = p_today), '{}')
  from alert_settings s
  join profiles p on p.id = s.user_id
  where (s.food or s.weekly or s.coach)
    and exists (select 1 from push_subscriptions ps where ps.user_id = s.user_id)
$$;
revoke all on function public.alert_candidates(date) from public, anon, authenticated;
grant execute on function public.alert_candidates(date) to service_role;
grant select, insert, delete on public.alerts_sent, public.push_subscriptions to service_role;
grant select on public.alert_settings to service_role;
