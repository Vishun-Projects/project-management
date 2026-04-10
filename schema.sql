-- Jira-Lite Database Schema & Initial Seed Data
-- Run this in the Supabase SQL Editor

-- 1. Create Projects Table
CREATE TABLE IF NOT EXISTS public.projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  short_id VARCHAR(50) UNIQUE NOT NULL,
  name VARCHAR(255) NOT NULL,
  status VARCHAR(50) NOT NULL,
  priority VARCHAR(50) NOT NULL,
  priority_color VARCHAR(50) NOT NULL DEFAULT 'bg-zinc-400',
  owner VARCHAR(255) NOT NULL,
  owner_img VARCHAR(1000),
  progress INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- 2. Create Tasks Table
CREATE TABLE IF NOT EXISTS public.tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  short_id VARCHAR(50) UNIQUE NOT NULL,
  project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
  title VARCHAR(255) NOT NULL,
  status VARCHAR(50) NOT NULL,
  priority VARCHAR(50) NOT NULL,
  assignee VARCHAR(255),
  assignee_img VARCHAR(1000),
  column_id VARCHAR(50) NOT NULL DEFAULT 'todo',
  tags TEXT[],
  description TEXT,
  due_date TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- 3. Create Logs Table
CREATE TABLE IF NOT EXISTS public.logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  short_id VARCHAR(50) UNIQUE NOT NULL,
  type VARCHAR(50) NOT NULL,
  message TEXT NOT NULL,
  source VARCHAR(100) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- 4. Enable Row Level Security (RLS)
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.logs ENABLE ROW LEVEL SECURITY;

-- 5. Create basic policies (Allow all for development - refine later)
CREATE POLICY "Allow all access to projects" ON public.projects FOR ALL USING (true);
CREATE POLICY "Allow all access to tasks" ON public.tasks FOR ALL USING (true);
CREATE POLICY "Allow all access to logs" ON public.logs FOR ALL USING (true);

-- 6. Insert Seed Data
INSERT INTO public.projects (short_id, name, status, priority, priority_color, owner, owner_img, progress) 
VALUES
('REF-4492-B', 'Refinery Expansion Phase IV', 'In Progress', 'Critical', 'bg-red-500', 'Alex Chen', 'https://lh3.googleusercontent.com/aida-public/AB6AXuBN1I0ojGdUV_wEhJM7W37z73hZxcpgb_UT0Ptzfa-Jx8l_xcWOgZMlfzYly8THcb0wSaF7iNFfwuCujbLZL02TFL_c74gNWUHmSo8wCZJjjnTD9TeTAOf1Z-kwM3jxh3roVDtDfbacT7itxjUtgEDkDtpvad0mni_sQ9mQmKgvTeWDP_vUYmorj--OomkC1oHkkNwUq1fZVg6oTDGj1CrQacpzFuFLk-pzGl8QYFp8wI3_diL_-6lsXj9xNGU_8jEwCS_Ww19iTjY', 72),
('SC-990-X', 'Logistics Optimization', 'Active', 'High', 'bg-amber-500', 'Sarah Jenkins', 'https://lh3.googleusercontent.com/aida-public/AB6AXuBXBK6znVJOmVqrovxpJMRgZGi6OPDpoXS8tjJ4ZCmWJl48M0jlZwuJZndJ6Hy_Yt1Zy-eCuHSjEY5QT-kAgeQcFbVRm2cb1eNsWq7AAHu2EQeq0Tj_DEUJSLousVS_c9nFG2kZjhtqsJWcKjH2AgS9yOn21Aw2wsj7umezszqQbGMmFjKsbSzFQBS31Fem7cRhWqig1FwbgkmXoxRfKD1QjoUL9vPF7dclhkI_M8GG4BQwdd1h2-6Me7DigM0QKxtGkAbdSL9d04E', 45),
('FAB-112', 'Modular Fabrication Cell', 'Paused', 'Medium', 'bg-zinc-400', 'Mike Ross', 'https://lh3.googleusercontent.com/aida-public/AB6AXuB9K6hK5-JV3DoFpIJo0YdIZdC7TkjjxwjUJ-pVhEp7-_p_cpO11ZSe-WUfamIBn3vpixkTtyJWgvvumdRZg6FoMoYAPAMWpAcKGLwDrjY_27PDmjFPNEe6Uj0vjW65A_cUia0vr6CiK_8TvqavBYI4g_G4t2NbTK259RXLQALwCCPIaPIbjPrIae2lE-aOQD5LrBT6xGvEs5_hOoVy15-4amryK6veqrZBTtCU5PILGuceS3VSwPy9lXNdH9svSZvqFCuzaGNgExw', 10)
ON CONFLICT (short_id) DO NOTHING;
