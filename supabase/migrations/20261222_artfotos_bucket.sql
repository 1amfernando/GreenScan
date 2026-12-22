-- Bucket „art-fotos“: ein geprüftes, freies Foto je Art (docs/ARTENFOTOS-V1.md)
--
-- STAND: angewandt am 22.12.2026 (Migration „artfotos_bucket“); die Dateien liegen darin, siehe docs/ARTENFOTOS-V1.md („Stand“).
-- Öffentlich LESBAR (die Fotos sind frei: CC0 / CC BY 4.0), schreiben darf niemand ausser dem Betreiber: es gibt bewusst
-- KEINE Policy auf storage.objects für diesen Bucket. Idempotent. Berührt keinen anderen Bucket und keine Tabelle der App.
-- Zurück: erst die Dateien im Dashboard löschen, dann `delete from storage.buckets where id = 'art-fotos';`
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('art-fotos', 'art-fotos', true, 512000, array['image/webp'])
on conflict (id) do update
  set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
