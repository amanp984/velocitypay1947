CREATE POLICY "App branding assets can be viewed by visitors"
ON storage.objects
FOR SELECT
TO anon, authenticated
USING (bucket_id = 'app-branding');