insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('mural-art','mural-art',false,26214400,array['image/jpeg','image/png','image/webp']);
create policy artist_media on storage.objects for all to authenticated
using (bucket_id='mural-art' and (storage.foldername(name))[1]=(select auth.uid())::text)
with check (bucket_id='mural-art' and (storage.foldername(name))[1]=(select auth.uid())::text);