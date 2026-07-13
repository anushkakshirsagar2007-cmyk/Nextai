-- Full DB setup + seed (Postgres-compatible)
-- This file is adjusted to avoid unsupported `IF NOT EXISTS` on CREATE POLICY / CREATE TRIGGER.
-- Run the entire file in your Supabase project's SQL editor.

-- Create enum types only if missing
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'app_role') THEN
    CREATE TYPE public.app_role AS ENUM ('admin', 'user');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'exam_type') THEN
    CREATE TYPE public.exam_type AS ENUM ('MHT_CET', 'JEE_MAIN', 'NEET', 'DSE_DIPLOMA', 'OTHER');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'rec_category') THEN
    CREATE TYPE public.rec_category AS ENUM ('DREAM', 'MODERATE', 'SAFE');
  END IF;
END$$;

-- updated_at helper
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Profiles
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT,
  avatar_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Policies for profiles (drop existing then create)
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_catalog.pg_policy WHERE polname = 'users_view_own_profile') THEN
    DROP POLICY "Users view own profile" ON public.profiles;
  END IF;
END $$;
CREATE POLICY "Users view own profile" ON public.profiles FOR SELECT TO authenticated USING (auth.uid() = id);

DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_catalog.pg_policy WHERE polname = 'users_insert_own_profile') THEN
    DROP POLICY "Users insert own profile" ON public.profiles;
  END IF;
END $$;
CREATE POLICY "Users insert own profile" ON public.profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);

DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_catalog.pg_policy WHERE polname = 'users_update_own_profile') THEN
    DROP POLICY "Users update own profile" ON public.profiles;
  END IF;
END $$;
CREATE POLICY "Users update own profile" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id);

-- Trigger: profiles_updated
DROP TRIGGER IF EXISTS profiles_updated ON public.profiles;
CREATE TRIGGER profiles_updated BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Auto create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)));
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'user') ON CONFLICT DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Roles
CREATE TABLE IF NOT EXISTS public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role app_role NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role);
$$;

-- Signup trigger (created after user_roles exists)
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Colleges
CREATE TABLE IF NOT EXISTS public.colleges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  short_name TEXT,
  city TEXT NOT NULL,
  state TEXT NOT NULL,
  type TEXT NOT NULL,
  ownership TEXT,
  established INT,
  ranking_nirf INT,
  website TEXT,
  logo_url TEXT,
  avg_package_lpa NUMERIC(6,2),
  highest_package_lpa NUMERIC(6,2),
  fees_per_year INT,
  hostel_available BOOLEAN DEFAULT true,
  highlights TEXT[],
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.colleges TO authenticated, anon;
GRANT INSERT, UPDATE, DELETE ON public.colleges TO authenticated;
GRANT ALL ON public.colleges TO service_role;
ALTER TABLE public.colleges ENABLE ROW LEVEL SECURITY;

-- Policies for colleges
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_catalog.pg_policy WHERE polname = 'public_read_colleges') THEN
    DROP POLICY "Public read colleges" ON public.colleges;
  END IF;
END $$;
CREATE POLICY "Public read colleges" ON public.colleges FOR SELECT USING (true);

DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_catalog.pg_policy WHERE polname = 'admins_write_colleges') THEN
    DROP POLICY "Admins write colleges" ON public.colleges;
  END IF;
END $$;
CREATE POLICY "Admins write colleges" ON public.colleges FOR ALL TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

DROP TRIGGER IF EXISTS colleges_updated ON public.colleges;
CREATE TRIGGER colleges_updated BEFORE UPDATE ON public.colleges FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Cutoffs
CREATE TABLE IF NOT EXISTS public.cutoffs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  college_id UUID NOT NULL REFERENCES public.colleges(id) ON DELETE CASCADE,
  exam exam_type NOT NULL,
  branch TEXT NOT NULL,
  year INT NOT NULL,
  category TEXT NOT NULL,
  gender TEXT,
  quota TEXT,
  closing_percentile NUMERIC(6,3),
  closing_rank INT,
  seats INT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_class WHERE relname = 'cutoffs_lookup') THEN
    CREATE INDEX cutoffs_lookup ON public.cutoffs (exam, branch, category, gender);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_class WHERE relname = 'cutoffs_college') THEN
    CREATE INDEX cutoffs_college ON public.cutoffs (college_id);
  END IF;
END $$;
GRANT SELECT ON public.cutoffs TO authenticated, anon;
GRANT INSERT, UPDATE, DELETE ON public.cutoffs TO authenticated;
GRANT ALL ON public.cutoffs TO service_role;
ALTER TABLE public.cutoffs ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_catalog.pg_policy WHERE polname = 'public_read_cutoffs') THEN
    DROP POLICY "Public read cutoffs" ON public.cutoffs;
  END IF;
END $$;
CREATE POLICY "Public read cutoffs" ON public.cutoffs FOR SELECT USING (true);

DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_catalog.pg_policy WHERE polname = 'admins_write_cutoffs') THEN
    DROP POLICY "Admins write cutoffs" ON public.cutoffs;
  END IF;
END $$;
CREATE POLICY "Admins write cutoffs" ON public.cutoffs FOR ALL TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

-- Favorites
CREATE TABLE IF NOT EXISTS public.favorites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  college_id UUID NOT NULL REFERENCES public.colleges(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, college_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.favorites TO authenticated;
GRANT ALL ON public.favorites TO service_role;
ALTER TABLE public.favorites ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_catalog.pg_policy WHERE polname = 'users_manage_own_favorites') THEN
    DROP POLICY "Users manage own favorites" ON public.favorites;
  END IF;
END $$;
CREATE POLICY "Users manage own favorites" ON public.favorites FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Reports
CREATE TABLE IF NOT EXISTS public.reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  report_code TEXT NOT NULL UNIQUE,
  exam exam_type NOT NULL,
  score NUMERIC(6,3) NOT NULL,
  score_type TEXT NOT NULL,
  category TEXT NOT NULL,
  gender TEXT,
  domicile TEXT,
  home_university TEXT,
  preferred_branches TEXT[],
  preferred_cities TEXT[],
  budget_max INT,
  ai_summary TEXT,
  inputs JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_class WHERE relname = 'reports_user') THEN
    CREATE INDEX reports_user ON public.reports (user_id, created_at DESC);
  END IF;
END $$;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.reports TO authenticated;
GRANT ALL ON public.reports TO service_role;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_catalog.pg_policy WHERE polname = 'users_manage_own_reports') THEN
    DROP POLICY "Users manage own reports" ON public.reports;
  END IF;
END $$;
CREATE POLICY "Users manage own reports" ON public.reports FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_catalog.pg_policy WHERE polname = 'admins_read_all_reports') THEN
    DROP POLICY "Admins read all reports" ON public.reports;
  END IF;
END $$;
CREATE POLICY "Admins read all reports" ON public.reports FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'admin'));

-- Report items
CREATE TABLE IF NOT EXISTS public.report_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id UUID NOT NULL REFERENCES public.reports(id) ON DELETE CASCADE,
  college_id UUID NOT NULL REFERENCES public.colleges(id) ON DELETE CASCADE,
  branch TEXT NOT NULL,
  category rec_category NOT NULL,
  probability NUMERIC(5,2) NOT NULL,
  cutoff_reference NUMERIC(6,3),
  reasoning TEXT,
  rank_position INT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_class WHERE relname = 'report_items_report') THEN
    CREATE INDEX report_items_report ON public.report_items (report_id);
  END IF;
END $$;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.report_items TO authenticated;
GRANT ALL ON public.report_items TO service_role;
ALTER TABLE public.report_items ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_catalog.pg_policy WHERE polname = 'users_read_own_report_items') THEN
    DROP POLICY "Users read own report items" ON public.report_items;
  END IF;
END $$;
CREATE POLICY "Users read own report items" ON public.report_items FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.reports r WHERE r.id = report_id AND (r.user_id = auth.uid() OR public.has_role(auth.uid(),'admin'))));

DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_catalog.pg_policy WHERE polname = 'users_insert_own_report_items') THEN
    DROP POLICY "Users insert own report items" ON public.report_items;
  END IF;
END $$;
CREATE POLICY "Users insert own report items" ON public.report_items FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM public.reports r WHERE r.id = report_id AND r.user_id = auth.uid()));

DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_catalog.pg_policy WHERE polname = 'users_delete_own_report_items') THEN
    DROP POLICY "Users delete own report items" ON public.report_items;
  END IF;
END $$;
CREATE POLICY "Users delete own report items" ON public.report_items FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.reports r WHERE r.id = report_id AND r.user_id = auth.uid()));

-- Seed Maharashtra colleges (Pune, Mumbai, Nashik, Nagpur, Sambhajinagar)
INSERT INTO public.colleges (id, name, short_name, city, state, type, ownership, established, ranking_nirf, website, avg_package_lpa, fees_per_year, hostel_available, highlights, description)
VALUES
  (gen_random_uuid(), 'College of Engineering, Pune', 'COEP', 'Pune', 'Maharashtra', 'Engineering', 'Autonomous', 1854, NULL, 'https://www.coep.org.in', 6.5, 120000, true, ARRAY['Established 1854','Strong engineering programs','Active placements'], 'One of the oldest engineering institutions in Asia with strong industry ties.'),
  (gen_random_uuid(), 'Pune Institute of Computer Technology', 'PICT', 'Pune', 'Maharashtra', 'Engineering', 'Private', 1983, NULL, 'https://pict.edu', 7.2, 150000, true, ARRAY['Top for CS','Industry connections','Good placements'], 'Private engineering college known for computer science and IT.'),
  (gen_random_uuid(), 'Symbiosis Institute of Technology', 'SIT', 'Pune', 'Maharashtra', 'Engineering', 'Private', 2008, NULL, 'https://www.sitpune.edu.in', 6.8, 180000, true, ARRAY['Private university','Modern campus','Industry internships'], 'Engineering school within Symbiosis International University.'),
  (gen_random_uuid(), 'Indian Institute of Technology Bombay', 'IITB', 'Mumbai', 'Maharashtra', 'Engineering', 'Autonomous', 1958, 3, 'https://www.iitb.ac.in', 25.0, 0, true, ARRAY['IIT','Top NIRF rank','Strong research'], 'Premier national institute; leadership in engineering and research.'),
  (gen_random_uuid(), 'Veermata Jijabai Technological Institute', 'VJTI', 'Mumbai', 'Maharashtra', 'Engineering', 'Autonomous', 1887, NULL, 'https://www.vjti.ac.in', 5.4, 90000, true, ARRAY['Historic institute','Strong core engineering'], 'One of Mumbai''s leading engineering colleges with diverse programs.'),
  (gen_random_uuid(), 'K. K. Wagh Institute of Engineering Education & Research', 'KKWagh', 'Nashik', 'Maharashtra', 'Engineering', 'Private', 1984, NULL, 'https://www.kkwagh.edu.in', 4.1, 90000, true, ARRAY['Regional leader','Good industry ties'], 'Private engineering college serving Nashik region.'),
  (gen_random_uuid(), 'Visvesvaraya National Institute of Technology, Nagpur', 'VNIT', 'Nagpur', 'Maharashtra', 'Engineering', 'Autonomous', 1960, 25, 'https://www.vnit.ac.in', 8.0, 100000, true, ARRAY['NIT','Strong placements'], 'National Institute of Technology located in Nagpur.'),
  (gen_random_uuid(), 'Government College of Engineering, Nagpur', 'GCOEN', 'Nagpur', 'Maharashtra', 'Engineering', 'Government', 1960, NULL, 'https://www.gcoen.ac.in', 4.5, 40000, true, ARRAY['Government college','Affordable fees'], 'State-run engineering college with a focus on core branches.'),
  (gen_random_uuid(), 'MGM''s Jawaharlal Nehru Engineering College', 'MGM JNEC', 'Sambhajinagar', 'Maharashtra', 'Engineering', 'Private', 1982, NULL, 'https://www.mgmmumbai.ac.in', 3.8, 60000, true, ARRAY['Regional campus','Good local reputation'], 'Part of MGM group serving the Sambhajinagar (Aurangabad) region.'),
  (gen_random_uuid(), 'Dr. Babasaheb Ambedkar Technological University (affiliated)', 'DBATU', 'Sambhajinagar', 'Maharashtra', 'Engineering', 'Government', 1989, NULL, 'https://dbatu.ac.in', 4.2, 35000, true, ARRAY['State university','Technical programs'], 'State technical university with affiliated engineering colleges.'),
  (gen_random_uuid(), 'Institute of Chemical Technology (Mumbai Campus)', 'ICT Mumbai', 'Mumbai', 'Maharashtra', 'Engineering', 'Deemed', 1933, 22, 'https://www.ictmumbai.edu.in', 12.3, 140000, true, ARRAY['Top chemical engineering','Strong industry placements'], 'Deemed university renowned for chemical engineering and technology.'),
  (gen_random_uuid(), 'Sardar Patel College of Engineering', 'SPCE', 'Mumbai', 'Maharashtra', 'Engineering', 'Government', 1962, NULL, 'https://www.spce.ac.in', 5.1, 45000, true, ARRAY['Mumbai engineering','Good alumni network'], 'Established government engineering college in Mumbai.');

-- End of setup + seed