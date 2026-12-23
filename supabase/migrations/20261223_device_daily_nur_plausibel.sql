-- ═══════════════════════════════════════════════════════════════════════════
-- 20261223_device_daily_nur_plausibel.sql — NICHT angewandt (Stand 23.12.2026)
--
-- Voraussetzung: 20260903_oekosystem_v1_geraete.sql und 20260905_device_daily.sql.
-- Zwei Dinge, beide fuer den dauerhaften Speicher der Sensordaten:
--   1. Das Tagesaggregat zaehlte Werte ausserhalb des Messbereichs mit (quality 1):
--      EIN Ausreisser verschob das Tagesmittel. Jetzt zaehlt nur quality 2.
--   2. Die App liest neue Werte nach ihrer ANKUNFT (received_at), damit ein nach
--      einem Funkloch nachgelieferter Wert nicht verloren geht. Dafuer der Index.
-- Idempotent. Aendert keine Rohwerte. Ein Tag, fuer den nur Ausreisser vorliegen,
-- behaelt eine bereits geschriebene Zeile; die App liest quality_min = 2.
-- ═══════════════════════════════════════════════════════════════════════════
do $$
begin
  if to_regclass('public.device_readings') is null or to_regclass('public.device_daily') is null then
    raise exception 'Zuerst 20260903_oekosystem_v1_geraete.sql und 20260905_device_daily.sql anwenden.';
  end if;
end $$;

create index if not exists idx_device_readings_device_received on public.device_readings(device_id, received_at);

create or replace function public.fn_device_daily_aggregate(p_seit date default null)
  returns integer language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  insert into public.device_daily (device_id, user_id, metric, tag, value, min_value, max_value, n, quality_min, computed_at)
  select r.device_id, r.user_id, r.metric,
         (r.ts at time zone 'Europe/Zurich')::date as tag,
         case c.aggregation
           when 'sum'  then sum(r.value)
           when 'min'  then min(r.value)
           when 'max'  then max(r.value)
           when 'last' then (array_agg(r.value order by r.ts desc))[1]
           else avg(r.value)
         end,
         min(r.value), max(r.value), count(*), min(r.quality), now()
    from public.device_readings r
    join public.metric_catalog c on c.key = r.metric
   where r.quality = 2
     and (p_seit is null or (r.ts at time zone 'Europe/Zurich')::date >= p_seit)
   group by r.device_id, r.user_id, r.metric, tag, c.aggregation
  on conflict (device_id, metric, tag) do update
     set value = excluded.value, min_value = excluded.min_value, max_value = excluded.max_value,
         n = excluded.n, quality_min = excluded.quality_min, computed_at = now();
  get diagnostics n = row_count;
  return n;
end;
$$;
revoke execute on function public.fn_device_daily_aggregate(date) from public, anon, authenticated;
