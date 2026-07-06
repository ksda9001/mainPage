CREATE TABLE IF NOT EXISTS sites (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  url TEXT NOT NULL,
  domain TEXT NOT NULL,
  description TEXT NOT NULL,
  category TEXT NOT NULL,
  tags TEXT NOT NULL DEFAULT '[]',
  logo_url TEXT NOT NULL DEFAULT '',
  screenshot_url TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft', 'published')),
  featured INTEGER NOT NULL DEFAULT 0,
  sort_order INTEGER NOT NULL DEFAULT 100,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_sites_public_order
  ON sites (status, featured DESC, sort_order ASC, updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_sites_category
  ON sites (category, status);

INSERT INTO sites (
  id,
  title,
  url,
  domain,
  description,
  category,
  tags,
  logo_url,
  screenshot_url,
  status,
  featured,
  sort_order,
  created_at,
  updated_at
)
VALUES
  (
    'seed-cloudflare-workers',
    'Cloudflare Workers',
    'https://workers.cloudflare.com/',
    'workers.cloudflare.com',
    '在全球边缘网络部署应用、API 和静态资源，适合这个门户项目的运行环境。',
    'Developer Tools',
    '["edge","serverless","cloudflare"]',
    '',
    '',
    'published',
    1,
    10,
    '2026-07-06T00:00:00.000Z',
    '2026-07-06T00:00:00.000Z'
  ),
  (
    'seed-fluent-2',
    'Fluent 2 Design System',
    'https://fluent2.microsoft.design/',
    'fluent2.microsoft.design',
    'Microsoft Fluent 2 的设计系统资料，包含颜色、组件、动效和可访问性指南。',
    'Design',
    '["fluent","ui","design-system"]',
    '',
    '',
    'published',
    1,
    20,
    '2026-07-06T00:00:00.000Z',
    '2026-07-06T00:00:00.000Z'
  ),
  (
    'seed-github',
    'GitHub',
    'https://github.com/',
    'github.com',
    '面向开发者的代码托管与协作平台，可以作为项目、文档和开源资源入口。',
    'Developer Tools',
    '["code","collaboration"]',
    '',
    '',
    'published',
    0,
    30,
    '2026-07-06T00:00:00.000Z',
    '2026-07-06T00:00:00.000Z'
  )
ON CONFLICT(id) DO NOTHING;

