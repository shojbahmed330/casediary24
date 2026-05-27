-- Step 7: Document Management
-- Run this in Supabase SQL Editor.

ALTER TABLE client_documents
  ADD COLUMN IF NOT EXISTS case_id UUID REFERENCES cases(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS file_path TEXT,
  ADD COLUMN IF NOT EXISTS file_type TEXT,
  ADD COLUMN IF NOT EXISTS file_size BIGINT,
  ADD COLUMN IF NOT EXISTS is_firm_document BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS uploaded_by_client BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS is_verified BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS verified_by UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS verified_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS is_deleted BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS expiry_date DATE,
  ADD COLUMN IF NOT EXISTS expiry_alert_days INTEGER DEFAULT 30,
  ADD COLUMN IF NOT EXISTS expiry_alerted BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS access_count INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS last_accessed_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS last_accessed_by UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS is_shared BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS share_token TEXT UNIQUE,
  ADD COLUMN IF NOT EXISTS share_expires_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS text_content TEXT;

ALTER TABLE client_documents ALTER COLUMN storage_path DROP NOT NULL;

UPDATE client_documents
SET file_path = COALESCE(file_path, storage_path),
    file_type = COALESCE(file_type, mime_type),
    file_size = COALESCE(file_size, size_bytes)
WHERE file_path IS NULL OR file_type IS NULL OR file_size IS NULL;

CREATE TABLE IF NOT EXISTS document_templates (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  firm_id UUID REFERENCES firm_profiles(id) ON DELETE CASCADE,
  template_name TEXT NOT NULL,
  template_name_bn TEXT NOT NULL,
  template_category TEXT NOT NULL CHECK (template_category IN (
    'petition','vakalatnama','notice','affidavit','agreement','power_of_attorney',
    'bail_application','plaint','written_statement','appeal','other')),
  description_bn TEXT,
  template_content TEXT NOT NULL,
  variables JSONB DEFAULT '[]',
  language TEXT DEFAULT 'bengali' CHECK (language IN ('bengali','english','both')),
  is_active BOOLEAN DEFAULT true,
  usage_count INTEGER DEFAULT 0,
  created_by UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS template_usage (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  template_id UUID REFERENCES document_templates(id) ON DELETE SET NULL,
  firm_id UUID REFERENCES firm_profiles(id) ON DELETE CASCADE,
  used_by UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
  client_id UUID REFERENCES clients(id) ON DELETE SET NULL,
  case_id UUID REFERENCES cases(id) ON DELETE SET NULL,
  generated_doc_id UUID REFERENCES client_documents(id) ON DELETE SET NULL,
  variables_used JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON document_templates, template_usage TO authenticated;
GRANT ALL ON document_templates, template_usage TO service_role;
GRANT SELECT ON document_templates TO anon;

ALTER TABLE document_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE template_usage ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "View system and own firm templates" ON document_templates;
CREATE POLICY "View system and own firm templates" ON document_templates FOR SELECT
  USING (firm_id IS NULL OR firm_id = get_user_firm_id());

DROP POLICY IF EXISTS "Lawyers manage firm templates" ON document_templates;
CREATE POLICY "Lawyers manage firm templates" ON document_templates FOR ALL
  USING (firm_id = get_user_firm_id() AND get_user_role() IN ('owner','senior_lawyer'));

DROP POLICY IF EXISTS "Firm members view template usage" ON template_usage;
CREATE POLICY "Firm members view template usage" ON template_usage FOR SELECT
  USING (firm_id = get_user_firm_id());

DROP POLICY IF EXISTS "Firm members insert template usage" ON template_usage;
CREATE POLICY "Firm members insert template usage" ON template_usage FOR INSERT
  WITH CHECK (firm_id = get_user_firm_id());

CREATE INDEX IF NOT EXISTS idx_documents_search ON client_documents USING gin(
  to_tsvector('simple',
    COALESCE(file_name,'') || ' ' || COALESCE(text_content,'') || ' ' || COALESCE(description,''))
);

CREATE OR REPLACE FUNCTION search_firm_documents(
  p_firm_id UUID, p_query TEXT, p_category TEXT DEFAULT NULL,
  p_client_id UUID DEFAULT NULL, p_case_id UUID DEFAULT NULL,
  p_limit INTEGER DEFAULT 30, p_offset INTEGER DEFAULT 0
) RETURNS TABLE (
  id UUID, document_name TEXT, category TEXT, file_url TEXT,
  mime_type TEXT, file_size_bytes BIGINT, client_id UUID, client_name TEXT,
  case_id UUID, case_title TEXT, uploaded_by_client BOOLEAN, is_verified BOOLEAN,
  expiry_date DATE, created_at TIMESTAMPTZ, rank REAL
) AS $$
BEGIN
  RETURN QUERY
  SELECT cd.id, cd.file_name, cd.category, cd.file_path, cd.file_type, cd.file_size,
    c.id, c.full_name, cs.id, cs.case_title, cd.uploaded_by_client, cd.is_verified,
    cd.expiry_date, cd.created_at,
    CASE WHEN p_query = '' THEN 0::real
      ELSE ts_rank(to_tsvector('simple',
        COALESCE(cd.file_name,'') || ' ' || COALESCE(cd.text_content,'') || ' ' || COALESCE(cd.description,'')),
        plainto_tsquery('simple', p_query)) END
  FROM client_documents cd
  LEFT JOIN clients c ON c.id = cd.client_id
  LEFT JOIN cases cs ON cs.id = cd.case_id
  WHERE cd.firm_id = p_firm_id AND COALESCE(cd.is_deleted, false) = false
    AND (p_query = '' OR to_tsvector('simple',
      COALESCE(cd.file_name,'') || ' ' || COALESCE(cd.text_content,'') || ' ' || COALESCE(cd.description,''))
      @@ plainto_tsquery('simple', p_query))
    AND (p_category IS NULL OR cd.category = p_category)
    AND (p_client_id IS NULL OR cd.client_id = p_client_id)
    AND (p_case_id IS NULL OR cd.case_id = p_case_id)
  ORDER BY rank DESC, cd.created_at DESC
  LIMIT p_limit OFFSET p_offset;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

GRANT EXECUTE ON FUNCTION search_firm_documents(UUID, TEXT, TEXT, UUID, UUID, INTEGER, INTEGER) TO authenticated;

CREATE OR REPLACE FUNCTION get_storage_stats(p_firm_id UUID) RETURNS JSONB AS $$
BEGIN
  RETURN jsonb_build_object(
    'total_documents', (SELECT COUNT(*) FROM client_documents WHERE firm_id = p_firm_id AND COALESCE(is_deleted,false) = false),
    'total_size_bytes', (SELECT COALESCE(SUM(file_size),0) FROM client_documents WHERE firm_id = p_firm_id AND COALESCE(is_deleted,false) = false),
    'client_uploads', (SELECT COUNT(*) FROM client_documents WHERE firm_id = p_firm_id AND COALESCE(is_deleted,false) = false AND uploaded_by_client = true),
    'expiring_soon', (SELECT COUNT(*) FROM client_documents WHERE firm_id = p_firm_id AND COALESCE(is_deleted,false) = false AND expiry_date IS NOT NULL AND expiry_date BETWEEN CURRENT_DATE AND CURRENT_DATE + 30)
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

GRANT EXECUTE ON FUNCTION get_storage_stats(UUID) TO authenticated;

-- Seed Bangladesh legal templates
INSERT INTO document_templates (firm_id, template_name, template_name_bn, template_category, description_bn, template_content, variables, language) VALUES
(NULL, 'Vakalatnama', 'ওকালতনামা', 'vakalatnama', 'আদালতে মামলা পরিচালনার জন্য ওকালতনামা',
'বরাবর\nসম্মানিত বিচারক মহোদয়\n{{court_name}}\n\nওকালতনামা\n\nআমি {{client_name}}, পিতা/স্বামী: {{client_father_name}},\nঠিকানা: {{client_address}},\nএতদ্বারা অ্যাডভোকেট {{lawyer_name}}, {{bar_association}}-কে আমার পক্ষে\n{{case_title}} শিরোনামে মামলা নং {{case_number}}-তে আমার আইনজীবী নিযুক্ত করলাম।\n\nতারিখ: {{date}}\n\nস্বাক্ষর: _______________\n{{client_name}}',
'[{"key":"court_name","label":"আদালতের নাম","type":"text","required":true},{"key":"client_name","label":"মক্কেলের নাম","type":"text","required":true},{"key":"client_father_name","label":"পিতার নাম","type":"text","required":true},{"key":"client_address","label":"ঠিকানা","type":"textarea","required":true},{"key":"lawyer_name","label":"আইনজীবীর নাম","type":"text","required":true},{"key":"bar_association","label":"বার অ্যাসোসিয়েশন","type":"text","required":true},{"key":"case_title","label":"মামলার শিরোনাম","type":"text","required":true},{"key":"case_number","label":"মামলা নম্বর","type":"text","required":false},{"key":"date","label":"তারিখ","type":"date","required":true}]'::jsonb, 'bengali'),

(NULL, 'Legal Notice', 'আইনি নোটিশ', 'notice', 'সাধারণ আইনি নোটিশের টেমপ্লেট',
'{{lawyer_name}}\nঅ্যাডভোকেট, {{bar_association}}\n{{firm_address}}\n\nতারিখ: {{date}}\n\nবিষয়: {{subject}}\n\nজনাব {{recipient_name}},\n\nআমার মক্কেল {{client_name}}-এর নির্দেশে আপনাকে এই আইনি নোটিশ প্রদান করা হচ্ছে।\n\n{{notice_body}}\n\nআগামী {{deadline_days}} দিনের মধ্যে যথাযথ ব্যবস্থা না নিলে আইনের আশ্রয় নিতে বাধ্য হব।\n\nবিনীত,\n{{lawyer_name}}',
'[{"key":"lawyer_name","label":"আইনজীবীর নাম","type":"text","required":true},{"key":"bar_association","label":"বার","type":"text","required":true},{"key":"firm_address","label":"চেম্বারের ঠিকানা","type":"textarea","required":true},{"key":"recipient_name","label":"প্রাপকের নাম","type":"text","required":true},{"key":"date","label":"তারিখ","type":"date","required":true},{"key":"subject","label":"বিষয়","type":"text","required":true},{"key":"client_name","label":"মক্কেলের নাম","type":"text","required":true},{"key":"notice_body","label":"বিস্তারিত","type":"textarea","required":true},{"key":"deadline_days","label":"সময়সীমা (দিন)","type":"number","required":true}]'::jsonb, 'bengali'),

(NULL, 'Bail Application', 'জামিনের আবেদন', 'bail_application', 'ফৌজদারি মামলায় জামিনের আবেদন',
'বরাবর\nসম্মানিত বিচারক মহোদয়\n{{court_name}}\n\nজামিনের আবেদন\n\nমামলা নং: {{case_number}}\nআসামি: {{accused_name}}\nপিতা: {{accused_father}}\nঠিকানা: {{accused_address}}\n\nবিনীত নিবেদন এই যে, আসামি {{accused_name}}-কে {{arrest_date}} তারিখে গ্রেফতার করা হয়েছে।\n\nজামিনের পক্ষে কারণ:\n{{bail_reasons}}\n\nঅতএব আসামিকে জামিন প্রদান করিলে বাধিত থাকিব।\n\n{{lawyer_name}}\nতারিখ: {{date}}',
'[{"key":"court_name","label":"আদালত","type":"text","required":true},{"key":"case_number","label":"মামলা নম্বর","type":"text","required":true},{"key":"accused_name","label":"আসামির নাম","type":"text","required":true},{"key":"accused_father","label":"পিতা","type":"text","required":true},{"key":"accused_address","label":"ঠিকানা","type":"textarea","required":true},{"key":"arrest_date","label":"গ্রেফতারের তারিখ","type":"date","required":true},{"key":"bail_reasons","label":"কারণ","type":"textarea","required":true},{"key":"lawyer_name","label":"আইনজীবী","type":"text","required":true},{"key":"date","label":"তারিখ","type":"date","required":true}]'::jsonb, 'bengali'),

(NULL, 'Affidavit', 'হলফনামা', 'affidavit', 'সাধারণ হলফনামা',
'হলফনামা\n\nআমি {{deponent_name}}, পিতা: {{deponent_father}}, বয়স: {{deponent_age}},\nঠিকানা: {{deponent_address}},\n\nস্বেচ্ছায় নিম্নলিখিত বিষয় সত্য বলিয়া হলফ করিতেছি:\n\n{{affidavit_content}}\n\nস্বাক্ষর: _______________\n{{deponent_name}}\nতারিখ: {{date}}',
'[{"key":"deponent_name","label":"হলফকারী","type":"text","required":true},{"key":"deponent_father","label":"পিতা","type":"text","required":true},{"key":"deponent_age","label":"বয়স","type":"number","required":true},{"key":"deponent_address","label":"ঠিকানা","type":"textarea","required":true},{"key":"affidavit_content","label":"বিষয়বস্তু","type":"textarea","required":true},{"key":"date","label":"তারিখ","type":"date","required":true}]'::jsonb, 'bengali')
ON CONFLICT DO NOTHING;