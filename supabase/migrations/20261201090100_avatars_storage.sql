-- Faz 1: profil fotoğrafları.
-- Bucket herkese açık okunur (dosya adı rastgele); yazma ve silme yalnızca sahibinin klasöründe.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 1048576, array['image/jpeg'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Kullanıcı kendi klasöründeki dosyaları listeleyebilir (silme için gerekli).
create policy "avatars_select_own" on storage.objects
  for select to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- Kullanıcı yalnızca "<kendi id'si>/<dosya>.jpg" biçiminde yükleyebilir. İç içe klasör yok:
-- hesap silme, kullanıcının klasörünü tek seviyede temizler.
create policy "avatars_insert_own" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'avatars'
    and name ~ ('^' || (select auth.uid())::text || '/[A-Za-z0-9_-]+\.jpg$')
  );

-- Kullanıcı yalnızca kendi klasöründeki dosyayı silebilir.
create policy "avatars_delete_own" on storage.objects
  for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- Güncelleme policy'si yok: yeni fotoğraf yeni dosya adıyla yüklenir.
