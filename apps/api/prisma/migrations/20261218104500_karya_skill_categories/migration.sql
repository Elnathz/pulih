CREATE TABLE pulih_private.skill_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code VARCHAR(48) NOT NULL UNIQUE,
  name VARCHAR(100) NOT NULL
);

ALTER TABLE pulih_private.skills ADD COLUMN category_id UUID;
ALTER TABLE pulih_private.skills ADD CONSTRAINT skills_category_id_fkey
  FOREIGN KEY (category_id) REFERENCES pulih_private.skill_categories(id)
  ON DELETE RESTRICT ON UPDATE CASCADE;
CREATE INDEX skills_category_id_idx ON pulih_private.skills(category_id);

INSERT INTO pulih_private.skill_categories (code, name) VALUES
  ('DESIGN_MEDIA', 'Desain & Multimedia'),
  ('TECHNOLOGY', 'Teknologi'),
  ('CONTENT_LANGUAGE', 'Konten & Bahasa'),
  ('OPERATIONS', 'Data & Operasional');

UPDATE pulih_private.skills AS skill
SET category_id = category.id
FROM pulih_private.skill_categories AS category
WHERE category.code = CASE skill.code
  WHEN 'CONTENT_WRITING' THEN 'CONTENT_LANGUAGE'
  WHEN 'GRAPHIC_DESIGN' THEN 'DESIGN_MEDIA'
  WHEN 'VIDEO_EDITING' THEN 'DESIGN_MEDIA'
  WHEN 'DATA_ENTRY' THEN 'OPERATIONS'
  WHEN 'ADMIN_SUPPORT' THEN 'OPERATIONS'
  WHEN 'CUSTOMER_SUPPORT' THEN 'OPERATIONS'
END;

INSERT INTO pulih_private.skills (id, code, name, category_id)
SELECT gen_random_uuid(), additions.code, additions.name, category.id
FROM (VALUES
  ('UI_DESIGN', 'Desain Antarmuka', 'DESIGN_MEDIA'),
  ('PHOTO_EDITING', 'Penyuntingan Foto', 'DESIGN_MEDIA'),
  ('WEB_DEVELOPMENT', 'Pemrograman Web', 'TECHNOLOGY'),
  ('SOFTWARE_TESTING', 'Pengujian Aplikasi', 'TECHNOLOGY'),
  ('DATA_VISUALIZATION', 'Visualisasi Data', 'TECHNOLOGY'),
  ('PROOFREADING', 'Penyuntingan Naskah', 'CONTENT_LANGUAGE'),
  ('ALT_TEXT_WRITING', 'Penulisan Teks Alternatif', 'CONTENT_LANGUAGE'),
  ('SPREADSHEET', 'Pengolahan Spreadsheet', 'OPERATIONS')
) AS additions(code, name, category_code)
JOIN pulih_private.skill_categories AS category ON category.code = additions.category_code
ON CONFLICT (code) DO NOTHING;

REVOKE ALL ON pulih_private.skill_categories FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON pulih_private.skill_categories, pulih_private.skills TO pulih_runtime;
