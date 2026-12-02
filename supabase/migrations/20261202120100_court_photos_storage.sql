-- Faz 2: kort fotoğrafları.
-- Bucket herkese açık okunur; yükleme, değiştirme ve silme yalnızca admin'de.
-- Kullanıcı önerilerine fotoğraf eklenmez (docs/plans/faz-2.md, karar 9).

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('court-photos', 'court-photos', true, 2097152, array['image/jpeg'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Admin dosyaları listeleyebilir (eski fotoğrafları temizlemek için).
create policy "court_photos_select_admin" on storage.objects
  for select to authenticated
  using (bucket_id = 'court-photos' and (select public.is_admin()));

-- Admin yalnızca "<kort id>/<dosya>.jpg" biçiminde yükler.
create policy "court_photos_insert_admin" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'court-photos'
    and (select public.is_admin())
    and name ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[A-Za-z0-9_-]+\.jpg$'
  );

-- Admin fotoğrafı silebilir.
create policy "court_photos_delete_admin" on storage.objects
  for delete to authenticated
  using (bucket_id = 'court-photos' and (select public.is_admin()));

-- Güncelleme policy'si yok: yeni fotoğraf yeni dosya adıyla yüklenir.
