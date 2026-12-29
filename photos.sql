insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('fliply-photos','fliply-photos',false,524288,array['image/jpeg']);
create policy fliply_photo_read on storage.objects for select to authenticated
using (bucket_id='fliply-photos' and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy fliply_photo_create on storage.objects for insert to authenticated
with check (bucket_id='fliply-photos' and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy fliply_photo_remove on storage.objects for delete to authenticated
using (bucket_id='fliply-photos' and (storage.foldername(name))[1]=(select auth.uid())::text);
