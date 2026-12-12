
-- =====================================
-- BALAJI HUB DATABASE SCHEMA
-- =====================================

-- CUSTOM WEBSITE PAGES
CREATE TABLE IF NOT EXISTS public.custom_pages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    description TEXT DEFAULT '',
    page_content JSONB NOT NULL DEFAULT '{}'::jsonb,
    published BOOLEAN NOT NULL DEFAULT FALSE,
    created_by UUID REFERENCES public.app_users(id),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- CUSTOM TOOLS
CREATE TABLE IF NOT EXISTS public.custom_tools (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    description TEXT DEFAULT '',
    category TEXT DEFAULT 'Custom',
    icon TEXT DEFAULT '🧩',
    html_code TEXT NOT NULL DEFAULT '',
    css_code TEXT NOT NULL DEFAULT '',
    js_code TEXT NOT NULL DEFAULT '',
    published BOOLEAN NOT NULL DEFAULT FALSE,
    created_by UUID REFERENCES public.app_users(id),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- UPLOADED FILE RECORDS
CREATE TABLE IF NOT EXISTS public.uploaded_files (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    file_name TEXT NOT NULL,
    storage_path TEXT NOT NULL UNIQUE,
    content_type TEXT,
    file_size BIGINT,
    uploaded_by UUID REFERENCES public.app_users(id),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- NOTIFICATIONS
CREATE TABLE IF NOT EXISTS public.notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    created_by UUID REFERENCES public.app_users(id),
    published BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- PAGE INDEXES
CREATE INDEX IF NOT EXISTS custom_pages_published_idx
ON public.custom_pages(published);

-- TOOL INDEXES
CREATE INDEX IF NOT EXISTS custom_tools_published_idx
ON public.custom_tools(published);

-- FILE INDEX
CREATE INDEX IF NOT EXISTS uploaded_files_created_idx
ON public.uploaded_files(created_at DESC);

-- NOTIFICATION INDEX
CREATE INDEX IF NOT EXISTS notifications_published_idx
ON public.notifications(published);

-- ENABLE ROW LEVEL SECURITY
ALTER TABLE public.custom_pages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.custom_tools ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.uploaded_files ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
