INSERT INTO pulih_private.skill_categories (code, name) VALUES
  ('DATA_ANALYSIS', 'Data & Analisis')
ON CONFLICT (code) DO NOTHING;

INSERT INTO pulih_private.skills (id, code, name, category_id)
SELECT gen_random_uuid(), skill.code, skill.name, category.id
FROM (VALUES
  ('ILLUSTRATION', 'Ilustrasi Digital', 'DESIGN_MEDIA'),
  ('MOTION_GRAPHICS', 'Grafis Bergerak', 'DESIGN_MEDIA'),
  ('PRESENTATION_DESIGN', 'Desain Presentasi', 'DESIGN_MEDIA'),
  ('FRONTEND_DEVELOPMENT', 'Pengembangan Frontend', 'TECHNOLOGY'),
  ('BACKEND_DEVELOPMENT', 'Pengembangan Backend', 'TECHNOLOGY'),
  ('AUTOMATION', 'Otomatisasi Alur Kerja', 'TECHNOLOGY'),
  ('WEB_ACCESSIBILITY', 'Aksesibilitas Web', 'TECHNOLOGY'),
  ('CONTENT_RESEARCH', 'Riset Konten', 'CONTENT_LANGUAGE'),
  ('TRANSLATION', 'Penerjemahan', 'CONTENT_LANGUAGE'),
  ('TRANSCRIPTION', 'Transkripsi Audio', 'CONTENT_LANGUAGE'),
  ('DATA_CLEANING', 'Pembersihan Data', 'DATA_ANALYSIS'),
  ('DATA_ANALYSIS', 'Analisis Data', 'DATA_ANALYSIS'),
  ('DASHBOARD_REPORTING', 'Pembuatan Dashboard', 'DATA_ANALYSIS'),
  ('DOCUMENT_FORMATTING', 'Perapian Dokumen', 'OPERATIONS'),
  ('PRODUCT_CATALOG', 'Pengelolaan Katalog', 'OPERATIONS'),
  ('SCHEDULING', 'Penjadwalan', 'OPERATIONS')
) AS skill(code, name, category_code)
JOIN pulih_private.skill_categories AS category ON category.code = skill.category_code
ON CONFLICT (code) DO UPDATE
SET category_id = EXCLUDED.category_id
WHERE pulih_private.skills.category_id IS NULL;
