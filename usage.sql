-- Only aggregate metadata for the caller's own folder, including retained images.
create function public.fliply_photo_usage()
returns jsonb language sql stable security invoker set search_path = ''
as $$
  select jsonb_build_object(
    'files', count(*),
    'bytes', case when count(*)=count(metadata->>'size')
                  then coalesce(sum((metadata->>'size')::bigint),0) end
  )
  from storage.objects
  where bucket_id='fliply-photos'
    and (storage.foldername(name))[1]=(select auth.uid())::text
$$;
revoke all on function public.fliply_photo_usage() from public, anon, authenticated;
grant execute on function public.fliply_photo_usage() to authenticated;
