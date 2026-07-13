
-- Enums
CREATE TYPE public.app_role AS ENUM ('admin', 'user');
CREATE TYPE public.exam_type AS ENUM ('MHT_CET', 'JEE_MAIN', 'NEET', 'DSE_DIPLOMA', 'OTHER');
CREATE TYPE public.rec_category AS ENUM ('DREAM', 'MODERATE', 'SAFE');

-- updated_at helper
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Profiles
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT,
  avatar_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users view own profile" ON public.profiles FOR SELECT TO authenticated USING (auth.uid() = id);
CREATE POLICY "Users insert own profile" ON public.profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);
CREATE POLICY "Users update own profile" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id);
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
CREATE TABLE public.user_roles (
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

CREATE POLICY "Users read own roles" ON public.user_roles FOR SELECT TO authenticated USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));

-- Signup trigger (created after user_roles exists)
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Colleges
CREATE TABLE public.colleges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  short_name TEXT,
  city TEXT NOT NULL,
  state TEXT NOT NULL,
  type TEXT NOT NULL, -- Government / Autonomous / Private / Deemed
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
CREATE POLICY "Public read colleges" ON public.colleges FOR SELECT USING (true);
CREATE POLICY "Admins write colleges" ON public.colleges FOR ALL TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE TRIGGER colleges_updated BEFORE UPDATE ON public.colleges FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Cutoffs
CREATE TABLE public.cutoffs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  college_id UUID NOT NULL REFERENCES public.colleges(id) ON DELETE CASCADE,
  exam exam_type NOT NULL,
  branch TEXT NOT NULL,
  year INT NOT NULL,
  category TEXT NOT NULL,      -- OPEN, OBC, SC, ST, EWS, VJ, NT-B, etc.
  gender TEXT,                 -- ALL, FEMALE, MALE
  quota TEXT,                  -- HOME_UNIV, OTHER_UNIV, STATE, AI, etc.
  closing_percentile NUMERIC(6,3),
  closing_rank INT,
  seats INT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX cutoffs_lookup ON public.cutoffs (exam, branch, category, gender);
CREATE INDEX cutoffs_college ON public.cutoffs (college_id);
GRANT SELECT ON public.cutoffs TO authenticated, anon;
GRANT INSERT, UPDATE, DELETE ON public.cutoffs TO authenticated;
GRANT ALL ON public.cutoffs TO service_role;
ALTER TABLE public.cutoffs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public read cutoffs" ON public.cutoffs FOR SELECT USING (true);
CREATE POLICY "Admins write cutoffs" ON public.cutoffs FOR ALL TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

-- Favorites
CREATE TABLE public.favorites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  college_id UUID NOT NULL REFERENCES public.colleges(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, college_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.favorites TO authenticated;
GRANT ALL ON public.favorites TO service_role;
ALTER TABLE public.favorites ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own favorites" ON public.favorites FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Reports (recommendation session)
CREATE TABLE public.reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  report_code TEXT NOT NULL UNIQUE,
  exam exam_type NOT NULL,
  score NUMERIC(6,3) NOT NULL,   -- percentile or percentage
  score_type TEXT NOT NULL,      -- 'percentile' | 'percentage' | 'rank'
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
CREATE INDEX reports_user ON public.reports (user_id, created_at DESC);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.reports TO authenticated;
GRANT ALL ON public.reports TO service_role;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own reports" ON public.reports FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Admins read all reports" ON public.reports FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'admin'));

-- Report items
CREATE TABLE public.report_items (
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
CREATE INDEX report_items_report ON public.report_items (report_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.report_items TO authenticated;
GRANT ALL ON public.report_items TO service_role;
ALTER TABLE public.report_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own report items" ON public.report_items FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.reports r WHERE r.id = report_id AND (r.user_id = auth.uid() OR public.has_role(auth.uid(),'admin'))));
CREATE POLICY "Users insert own report items" ON public.report_items FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM public.reports r WHERE r.id = report_id AND r.user_id = auth.uid()));
CREATE POLICY "Users delete own report items" ON public.report_items FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.reports r WHERE r.id = report_id AND r.user_id = auth.uid()));
