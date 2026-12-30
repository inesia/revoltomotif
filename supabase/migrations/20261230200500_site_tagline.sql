-- Revolt Otomotif: kolom slogan situs yang bisa diubah dari CMS
-- Jalankan file ini di Supabase Dashboard -> SQL Editor.

alter table public.homepage_settings
  add column if not exists site_tagline text not null default 'Dead Press Society';
