-- ═══════════════════════════════════════════════════════════════════════════
-- 20261223_device_daily_nur_plausibel.sql — NICHT angewandt (Stand 23.12.2026)
--
-- Voraussetzung: 20260903_oekosystem_v1_geraete.sql und 20260905_device_daily.sql.
-- Drei Dinge, alle fuer den dauerhaften Speicher der Sensordaten:
--   1. Das Tagesaggregat zaehlte Werte ausserhalb des Messbereichs mit (quality 1):
--      EIN Ausreisser verschob das Tagesmittel. Jetzt zaehlt nur quality 2.
--   2. Die App liest neue Werte nach ihrer ANKUNFT (received_at), damit ein nach
--      einem Funkloch nachgelieferter Wert nicht verloren geht. Dafuer der Index.
--   3. `stunden`: abgedeckte Stunden je Tag (eine Luecke bis drei Stunden zaehlt als
--      abgedeckt), dieselbe Rechnung wie _gsSensorRohTage in der App. Die App liest die
--      Spalte: ohne diese Migration kommen keine Tageswerte vom Server.
-- Idempotent. Aendert keine Rohwerte. Ein Tag, fuer den nur Ausreisser vorliegen,
-- behaelt eine bereits geschriebene Zeile; die App liest quality_min = 2.
-- ═══════════════════════════════════════════════════════════════════════════
do $$
begin
  if to_regclass('public.device_readings') is null or to_regclass('public.device_daily') is null then
    raise exception 'Zuerst 20260903_oekosystem_v1_geraete.sql und 20260905_device_daily.sql anwenden.';
  end if;
end $$;

-- Wie viele Stunden des Tages gemessen wurden. Ein Abend mit 24 Werten ist kein ganzer Tag.
alter table public.device_daily add column if not exists stunden numeric;

create index if not exists idx_device_readings_device_received on public.device_readings(device_id, received_at);

create or replace function public.fn_device_daily_aggregate(p_seit date default null)
  returns integer language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  insert into public.device_daily (device_id, user_id, metric, tag, value, min_value, max_value, n, quality_min, stunden, computed_at)
  with w as (
    select x.*, x.std - coalesce(lag(x.std) over f, 0) as luecke, max(x.std) over g as letzte
      from (select r.*, (r.ts at time zone 'Europe/Zurich')::date as tag,
                   extract(epoch from (r.ts at time zone 'Europe/Zurich')::time) / 3600.0 as std
              from public.device_readings r where r.quality = 2) x
     where p_seit is null or x.tag >= p_seit
    window g as (partition by x.device_id, x.metric, x.tag), f as (partition by x.device_id, x.metric, x.tag order by x.std)
  )
  select r.device_id, r.user_id, r.metric,
         r.tag,
         case c.aggregation
           when 'sum'  then sum(r.value)
           when 'min'  then min(r.value)
           when 'max'  then max(r.value)
           when 'last' then (array_agg(r.value order by r.ts desc))[1]
           else avg(r.value)
         end,
         min(r.value), max(r.value), count(*), min(r.quality),
         round((24 - coalesce(sum(r.luecke) filter (where r.luecke > 3), 0) - case when 24 - max(r.letzte) > 3 then 24 - max(r.letzte) else 0 end)::numeric, 1), now()
    from w r
    join public.metric_catalog c on c.key = r.metric
   group by r.device_id, r.user_id, r.metric, r.tag, c.aggregation
  on conflict (device_id, metric, tag) do update
     set value = excluded.value, min_value = excluded.min_value, max_value = excluded.max_value,
         n = excluded.n, quality_min = excluded.quality_min, stunden = excluded.stunden, computed_at = now();
  get diagnostics n = row_count;
  return n;
end;
$$;
revoke execute on function public.fn_device_daily_aggregate(date) from public, anon, authenticated;
