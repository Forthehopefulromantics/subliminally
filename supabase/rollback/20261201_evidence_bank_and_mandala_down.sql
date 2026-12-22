-- Rolls back 20261201_evidence_bank_and_mandala.sql. DESTROYS every evidence
-- entry and mandala plan. Export first if anyone has used them.
-- Photos in the evidence-photos bucket must be emptied from the Storage UI (or
-- via the API) before the bucket can be removed.
drop table if exists public.evidence_entries cascade;
drop table if exists public.mandala_nodes cascade;
drop table if exists public.mandala_plans cascade;
drop policy if exists "evidence-photos: own folder read" on storage.objects;
drop policy if exists "evidence-photos: ritual insert" on storage.objects;
drop policy if exists "evidence-photos: own folder delete" on storage.objects;
delete from storage.buckets where id = 'evidence-photos';
drop function if exists public.is_ritual_member();
