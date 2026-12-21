-- =============================================================================
-- DATAI2I Safe Incremental Schema, Permissions & Two-Portal RLS Migration
-- =============================================================================
-- Guarantees:
--   * Preserves ALL existing auth.users records and passwords.
--   * Preserves ALL existing public.profiles, public.roles, public.departments rows.
--   * NO DROP TABLE, NO TRUNCATE, NO DELETE FROM, NO role overwrites.
--   * NO hardcoded passwords, NO auto-promotion of unknown users.
--   * Fixes PostgreSQL 42501 ("permission denied for table ...") for both
--     service_role and authenticated (RLS-enforced) roles.
--   * Safe & idempotent: can be re-run without losing data.
-- =============================================================================

create extension if not exists "pgcrypto";

-- -----------------------------------------------------------------------------
-- 1. Safely extend existing tables (roles, departments, profiles)
-- -----------------------------------------------------------------------------
alter table public.roles
  add column if not exists id uuid not null default gen_random_uuid(),
  add column if not exists description text not null default '',
  add column if not exists permissions jsonb not null default '{}'::jsonb,
  add column if not exists created_at timestamptz not null default now();

alter table public.departments
  add column if not exists id uuid not null default gen_random_uuid(),
  add column if not exists description text not null default '',
  add column if not exists is_active boolean not null default true,
  add column if not exists created_at timestamptz not null default now();

alter table public.profiles
  add column if not exists avatar_url text,
  add column if not exists invited_by uuid references public.profiles(id) on delete set null,
  add column if not exists last_login_at timestamptz;

create index if not exists idx_profiles_role on public.profiles(role_key);
create index if not exists idx_profiles_dept on public.profiles(department_key);
create index if not exists idx_profiles_email on public.profiles(lower(email));

-- Seed missing reference rows ONLY (never overwrites existing rows)
insert into public.roles (key, name, description, permissions) values
  ('sme', 'SME Administrator', 'Legacy administrator role (normalized to Art Director)', '{"manage_users": true, "manage_services": true, "forward_client": true}'::jsonb),
  ('art_director', 'Art Director', 'Client onboarding, project creation, assignment & creative QC', '{"manage_clients": true, "create_projects": true, "review_deliverables": true, "manage_users": true}'::jsonb),
  ('team_member', 'Team Member', 'Claim/work on assigned tasks, upload assets & submit deliverables', '{"claim_projects": true, "submit_deliverables": true}'::jsonb),
  ('client', 'Client', 'Retired legacy client role', '{}'::jsonb)
on conflict (key) do nothing;

insert into public.departments (key, name, description) values
  ('content_creator', 'Content Creator', 'Visual design, brand identity, photography, motion, video & copywriting'),
  ('web_developer', 'Web Developer', 'Websites, web apps, dashboards, CRM, automation & deployment'),
  ('marketing', 'Marketing', 'Performance ads, social growth, SEO, lead generation & analytics')
on conflict (key) do nothing;

-- -----------------------------------------------------------------------------
-- 2. Create remaining tables (if not exists) with full Two-Portal columns
-- -----------------------------------------------------------------------------

-- 2.1 User departments (supports multi-department team members)
create table if not exists public.user_departments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  department_key text not null references public.departments(key) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, department_key)
);
create index if not exists idx_user_departments_user on public.user_departments(user_id);
create index if not exists idx_user_departments_dept on public.user_departments(department_key);

-- Backfill existing profiles.department_key into user_departments (read-only on profiles)
insert into public.user_departments (user_id, department_key)
select id, department_key from public.profiles
where department_key is not null
on conflict (user_id, department_key) do nothing;

-- 2.2 Clients
create table if not exists public.clients (
  id uuid primary key default gen_random_uuid(),
  business_name text not null,
  contact_person text not null,
  email text not null,
  phone text not null default '',
  address text not null default '',
  website text,
  logo_url text,
  brand_assets jsonb not null default '[]'::jsonb,
  reference_files jsonb not null default '[]'::jsonb,
  requirements text not null default '',
  additional_instructions text not null default '',
  deadline timestamptz,
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high', 'urgent')),
  publication_status text not null default 'published' check (publication_status in ('draft', 'published')),
  published_at timestamptz,
  responsible_art_director_id uuid references public.profiles(id) on delete set null,
  art_director_claimed_at timestamptz,
  created_by uuid references public.profiles(id) on delete set null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_clients_active on public.clients(is_active);
create index if not exists idx_clients_pub_status on public.clients(publication_status);
create index if not exists idx_clients_ad on public.clients(responsible_art_director_id);

-- 2.3 Approved users & invitations
create table if not exists public.approved_users_invitations (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  full_name text not null,
  role_key text not null references public.roles(key),
  department_key text references public.departments(key),
  client_id uuid references public.clients(id) on delete set null,
  invited_by uuid references public.profiles(id) on delete set null,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'revoked')),
  invite_token text not null unique default encode(gen_random_bytes(24), 'hex'),
  expires_at timestamptz not null default (now() + interval '7 days'),
  created_at timestamptz not null default now()
);

-- 2.4 Client members
create table if not exists public.client_members (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  access_role text not null default 'member' check (access_role in ('client_owner', 'member', 'lead')),
  created_at timestamptz not null default now(),
  unique (client_id, user_id)
);
create index if not exists idx_client_members_user on public.client_members(user_id);
create index if not exists idx_client_members_client on public.client_members(client_id);

-- 2.5 Services
create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  department_key text not null references public.departments(key) on delete cascade,
  name text not null,
  description text not null default '',
  is_enabled boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (department_key, name)
);
create index if not exists idx_services_dept on public.services(department_key, is_enabled);

-- 2.6 Projects (with repeat campaign columns)
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  parent_project_id uuid references public.projects(id) on delete set null,
  campaign_number integer not null default 1,
  is_repeat_campaign boolean not null default false,
  reused_context jsonb not null default '{}'::jsonb,
  title text not null,
  description text not null default '',
  requirements text not null default '',
  additional_instructions text not null default '',
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high', 'urgent')),
  status text not null default 'available' check (
    status in (
      'available',
      'claimed',
      'in_progress',
      'submitted',
      'art_director_review',
      'revision_required',
      'internally_approved',
      'sent_to_client',
      'client_approved',
      'completed'
    )
  ),
  publication_status text not null default 'published' check (publication_status in ('draft', 'published')),
  published_at timestamptz,
  work_published_at timestamptz,
  responsible_art_director_id uuid references public.profiles(id) on delete set null,
  art_director_claimed_at timestamptz,
  progress integer not null default 0 check (progress >= 0 and progress <= 100),
  deadline timestamptz,
  owner_id uuid references public.profiles(id) on delete set null,
  claimed_at timestamptz,
  created_by uuid references public.profiles(id) on delete set null,
  blocking_reason text,
  last_activity_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_projects_client on public.projects(client_id);
create index if not exists idx_projects_status on public.projects(status);
create index if not exists idx_projects_owner on public.projects(owner_id);
create index if not exists idx_projects_parent on public.projects(parent_project_id);
create index if not exists idx_projects_client_campaign on public.projects(client_id, campaign_number);

-- 2.7 Project services
create table if not exists public.project_services (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  service_id uuid not null references public.services(id) on delete cascade,
  unique (project_id, service_id)
);

-- 2.8 Project members
create table if not exists public.project_members (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  member_role text not null default 'collaborator' check (member_role in ('owner', 'collaborator')),
  added_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (project_id, user_id)
);
create index if not exists idx_project_members_user on public.project_members(user_id);

-- 2.9 Project departments
create table if not exists public.project_departments (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  client_id uuid not null references public.clients(id) on delete cascade,
  department_key text not null references public.departments(key) on delete cascade,
  instructions text not null default '',
  expected_deliverables text not null default '',
  deadline timestamptz,
  service_ids jsonb not null default '[]'::jsonb,
  is_published boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (project_id, department_key)
);
create index if not exists idx_project_departments_project on public.project_departments(project_id);
create index if not exists idx_project_departments_dept on public.project_departments(department_key, is_published);

-- 2.10 Departmental work items
create table if not exists public.work_items (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  client_id uuid not null references public.clients(id) on delete cascade,
  department_key text not null references public.departments(key) on delete cascade,
  title text not null,
  instructions text not null default '',
  expected_deliverables text not null default '',
  service_ids jsonb not null default '[]'::jsonb,
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high', 'urgent')),
  deadline timestamptz,
  status text not null default 'available' check (
    status in (
      'available',
      'claimed',
      'in_progress',
      'submitted',
      'art_director_review',
      'revision_required',
      'internally_approved',
      'sent_to_client',
      'client_approved',
      'completed'
    )
  ),
  progress integer not null default 0 check (progress >= 0 and progress <= 100),
  owner_id uuid references public.profiles(id) on delete set null,
  claimed_at timestamptz,
  blocking_reason text,
  is_published boolean not null default false,
  published_at timestamptz,
  last_activity_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_work_items_project on public.work_items(project_id);
create index if not exists idx_work_items_dept on public.work_items(department_key, is_published);
create index if not exists idx_work_items_owner on public.work_items(owner_id);

-- 2.11 Work collaborators
create table if not exists public.work_collaborators (
  id uuid primary key default gen_random_uuid(),
  work_item_id uuid not null references public.work_items(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  added_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (work_item_id, user_id)
);
create index if not exists idx_work_collaborators_user on public.work_collaborators(user_id);

-- 2.12 Tasks
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  work_item_id uuid references public.work_items(id) on delete cascade,
  title text not null,
  description text not null default '',
  status text not null default 'todo' check (status in ('todo', 'in_progress', 'done')),
  assigned_to uuid references public.profiles(id) on delete set null,
  due_date timestamptz,
  sort_order integer not null default 0,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_tasks_project on public.tasks(project_id);

-- 2.13 Assets
create table if not exists public.assets (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  client_id uuid not null references public.clients(id) on delete cascade,
  work_item_id uuid references public.work_items(id) on delete set null,
  department_key text references public.departments(key),
  title text not null,
  category text not null check (
    category in ('image', 'video', 'document', 'design', 'code_repo', 'preview_url', 'deployment', 'report')
  ),
  file_url text,
  storage_path text,
  external_url text,
  tool_name text,
  mime_type text,
  file_size bigint,
  uploaded_by uuid references public.profiles(id) on delete set null,
  is_client_visible boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists idx_assets_project on public.assets(project_id);

-- 2.14 Prompts (internal only)
create table if not exists public.prompts (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  work_item_id uuid references public.work_items(id) on delete set null,
  department_key text references public.departments(key),
  title text not null,
  prompt_text text not null,
  ai_tool text not null,
  model text not null default '',
  settings jsonb not null default '{}'::jsonb,
  output_summary text not null default '',
  output_url text,
  version integer not null default 1,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists idx_prompts_project on public.prompts(project_id);

-- 2.15 Deliverables & immutable versions
create table if not exists public.deliverables (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  work_item_id uuid references public.work_items(id) on delete set null,
  department_key text references public.departments(key),
  title text not null,
  description text not null default '',
  current_version_id uuid,
  status text not null default 'draft' check (
    status in ('draft', 'submitted', 'revision_required', 'internally_approved', 'sent_to_client', 'client_approved')
  ),
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_deliverables_project on public.deliverables(project_id);

create table if not exists public.deliverable_versions (
  id uuid primary key default gen_random_uuid(),
  deliverable_id uuid not null references public.deliverables(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  work_item_id uuid references public.work_items(id) on delete set null,
  version_number integer not null,
  file_url text,
  external_url text,
  notes text not null default '',
  submitted_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (deliverable_id, version_number)
);

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'fk_deliverables_current_version'
  ) then
    alter table public.deliverables
      add constraint fk_deliverables_current_version
      foreign key (current_version_id) references public.deliverable_versions(id) on delete set null;
  end if;
end $$;

-- 2.16 Comments
create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  deliverable_id uuid references public.deliverables(id) on delete cascade,
  work_item_id uuid references public.work_items(id) on delete set null,
  author_id uuid not null references public.profiles(id) on delete cascade,
  body text not null,
  is_internal boolean not null default true,
  created_at timestamptz not null default now()
);
create index if not exists idx_comments_project on public.comments(project_id);

-- 2.17 Reviews
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  deliverable_id uuid references public.deliverables(id) on delete set null,
  work_item_id uuid references public.work_items(id) on delete set null,
  version_id uuid references public.deliverable_versions(id) on delete set null,
  reviewer_id uuid not null references public.profiles(id) on delete cascade,
  reviewer_role text not null references public.roles(key),
  decision text not null check (decision in ('approved', 'revision_required')),
  feedback text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists idx_reviews_project on public.reviews(project_id);

-- 2.18 Approvals
create table if not exists public.approvals (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  deliverable_id uuid references public.deliverables(id) on delete set null,
  work_item_id uuid references public.work_items(id) on delete set null,
  version_id uuid references public.deliverable_versions(id) on delete set null,
  stage text not null check (stage in ('art_director', 'sme_forward', 'client')),
  actor_id uuid not null references public.profiles(id) on delete cascade,
  decision text not null check (decision in ('approved', 'forwarded', 'revision_required')),
  notes text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists idx_approvals_project on public.approvals(project_id);

-- 2.19 Reports
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  client_id uuid not null references public.clients(id) on delete cascade,
  work_item_id uuid references public.work_items(id) on delete set null,
  department_key text references public.departments(key),
  title text not null,
  platform text not null,
  metrics jsonb not null default '{}'::jsonb,
  report_url text,
  summary text not null default '',
  created_by uuid references public.profiles(id) on delete set null,
  is_client_visible boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists idx_reports_project on public.reports(project_id);

-- 2.20 Notifications
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  project_id uuid references public.projects(id) on delete cascade,
  work_item_id uuid references public.work_items(id) on delete set null,
  title text not null,
  message text not null,
  type text not null default 'info' check (type in ('info', 'success', 'warning', 'approval', 'revision')),
  is_read boolean not null default false,
  link text,
  created_at timestamptz not null default now()
);
create index if not exists idx_notifications_user on public.notifications(user_id, is_read, created_at desc);

-- 2.21 Activity logs
create table if not exists public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references public.projects(id) on delete cascade,
  client_id uuid references public.clients(id) on delete cascade,
  work_item_id uuid references public.work_items(id) on delete set null,
  department_key text references public.departments(key),
  actor_id uuid references public.profiles(id) on delete set null,
  actor_name text not null,
  action text not null,
  details text not null default '',
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists idx_activity_project on public.activity_logs(project_id, created_at desc);
create index if not exists idx_activity_created on public.activity_logs(created_at desc);

-- -----------------------------------------------------------------------------
-- 3. Seed default service catalogue (idempotent, non-destructive)
-- -----------------------------------------------------------------------------
insert into public.services (department_key, name, description, sort_order) values
  ('content_creator', 'Graphic design', 'Campaign visuals, print collateral, and brand graphics', 1),
  ('content_creator', 'Logo design', 'Primary logos, monograms, and responsive mark systems', 2),
  ('content_creator', 'AI image generation', 'Art-directed AI imagery and concept exploration', 3),
  ('content_creator', 'Product photography', 'Studio and lifestyle product shoots & retouching', 4),
  ('content_creator', 'Promotional videos', 'Brand launch films, reels, and commercial edits', 5),
  ('content_creator', 'AI influencer advertisements', 'AI spokesperson and synthetic UGC video ads', 6),
  ('content_creator', 'Logo animations', 'Animated stings, intros, and Lottie brand marks', 7),
  ('content_creator', 'Motion graphics', '2D/3D explainer sequences and social motion systems', 8),
  ('content_creator', 'Social media content', 'Carousels, short-form video kits, and feed templates', 9),
  ('content_creator', 'Copywriting', 'Conversion headlines, brand voice, and campaign copy', 10),
  ('content_creator', 'Brochures', 'Print and digital corporate/product brochures', 11),
  ('content_creator', 'Catalogues', 'Structured multi-page product and lookbook catalogues', 12),
  ('content_creator', 'Voiceovers', 'Commercial narration and multilingual voice production', 13),
  ('content_creator', 'Brand identity', 'Complete visual systems, typography, and brand books', 14),
  ('web_developer', 'Website development', 'Marketing and corporate websites built for speed', 15),
  ('web_developer', 'Web applications', 'Full-stack interactive web applications', 16),
  ('web_developer', 'E-commerce', 'High-converting online storefronts and checkout flows', 17),
  ('web_developer', 'Landing pages', 'Campaign-specific conversion landing pages', 18),
  ('web_developer', 'UI/UX', 'Design systems, wireframes, and interactive prototypes', 19),
  ('web_developer', 'Custom software', 'Tailored internal tools and operational software', 20),
  ('web_developer', 'Dashboards', 'Real-time analytics and executive reporting portals', 21),
  ('web_developer', 'CRM', 'Customer pipelines, contact management, and automation', 22),
  ('web_developer', 'Business management systems', 'End-to-end ERP and agency operations suites', 23),
  ('web_developer', 'AI chatbots', 'Domain-trained support and lead-qualification assistants', 24),
  ('web_developer', 'Workflow automation', 'Cross-app webhook and operational process pipelines', 25),
  ('web_developer', 'API integration', 'Third-party REST/GraphQL and payment integrations', 26),
  ('web_developer', 'Hosting', 'Managed cloud hosting, DNS, and SSL provisioning', 27),
  ('web_developer', 'Deployment', 'CI/CD pipelines, preview environments, and production releases', 28),
  ('web_developer', 'Maintenance', 'Security updates, uptime monitoring, and retainers', 29),
  ('marketing', 'Digital marketing', 'Integrated multi-channel digital growth strategy', 30),
  ('marketing', 'Social media management', 'Editorial calendars, community care, and publishing', 31),
  ('marketing', 'Meta advertising', 'Instagram & Facebook paid acquisition funnels', 32),
  ('marketing', 'Google advertising', 'Search, Display, YouTube, and Performance Max campaigns', 33),
  ('marketing', 'WhatsApp marketing', 'Broadcast automation, retention flows, and catalog messaging', 34),
  ('marketing', 'Email marketing', 'Lifecycle sequences, newsletters, and segmentation', 35),
  ('marketing', 'Lead generation', 'B2B/B2C funnel capture and qualification programs', 36),
  ('marketing', 'SEO', 'Technical SEO, on-page optimization, and authority growth', 37),
  ('marketing', 'Google Business Profile management', 'Local map pack optimization and review velocity', 38),
  ('marketing', 'Campaign management', 'End-to-end seasonal and product launch execution', 39),
  ('marketing', 'Content strategy', 'Editorial pillars, messaging architecture, and distribution', 40),
  ('marketing', 'Competitor analysis', 'Market benchmarking, ad intelligence, and positioning', 41),
  ('marketing', 'Performance reporting', 'Attribution modeling and KPI executive reporting', 42)
on conflict (department_key, name) do nothing;

-- -----------------------------------------------------------------------------
-- 4. Authorization Helper Functions & Atomic RPCs (Two-Portal Model)
-- -----------------------------------------------------------------------------
create or replace function public.is_active_approved_user()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid()
      and is_approved = true
      and is_active = true
  );
$$;

create or replace function public.current_user_role_text()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role_key from public.profiles
  where id = auth.uid()
    and is_approved = true
    and is_active = true;
$$;

create or replace function public.is_art_director()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(public.current_user_role_text() in ('art_director', 'sme'), false);
$$;

create or replace function public.is_self_profile_unchanged(
  p_id uuid,
  p_email text,
  p_role_key text,
  p_department_key text,
  p_is_approved boolean,
  p_is_active boolean
)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = p_id
      and p.email = p_email
      and p.role_key = p_role_key
      and p.department_key is not distinct from p_department_key
      and p.is_approved = p_is_approved
      and p.is_active = p_is_active
  );
$$;

create or replace function public.is_work_item_scope_unchanged(
  p_id uuid,
  p_project_id uuid,
  p_client_id uuid,
  p_department_key text,
  p_is_published boolean,
  p_owner_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.work_items wi
    where wi.id = p_id
      and wi.project_id = p_project_id
      and wi.client_id = p_client_id
      and wi.department_key = p_department_key
      and wi.is_published = p_is_published
      and wi.owner_id is not distinct from p_owner_id
  );
$$;

create or replace function public.user_has_department(p_dept text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.user_departments
    where user_id = auth.uid() and department_key = p_dept
  ) or exists (
    select 1 from public.profiles
    where id = auth.uid() and department_key = p_dept
  );
$$;

create or replace function public.has_client_access(p_client_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select case
    when public.is_art_director() then true
    when public.current_user_role_text() = 'team_member' then exists (
      select 1 from public.clients c
      where c.id = p_client_id and c.publication_status = 'published'
    )
    else false
  end;
$$;

create or replace function public.has_project_access(p_project_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select case
    when public.is_art_director() then true
    when public.current_user_role_text() = 'team_member' then exists (
      select 1 from public.projects p
      where p.id = p_project_id and p.publication_status = 'published'
    )
    else false
  end;
$$;

create or replace function public.can_edit_project(p_project_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select case
    when public.is_art_director() then true
    when public.current_user_role_text() = 'team_member' then (
      exists (
        select 1 from public.projects p
        where p.id = p_project_id
          and p.publication_status = 'published'
          and p.owner_id = auth.uid()
      )
      or exists (
        select 1 from public.project_members pm
        where pm.project_id = p_project_id and pm.user_id = auth.uid()
      )
      or exists (
        select 1 from public.work_items wi
        where wi.project_id = p_project_id and wi.owner_id = auth.uid()
      )
      or exists (
        select 1 from public.work_collaborators wc
        where wc.project_id = p_project_id and wc.user_id = auth.uid()
      )
    )
    else false
  end;
$$;

create or replace function public.can_access_storage_object(
  p_bucket_id text,
  p_object_name text
)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select case
    when auth.uid() is null then false
    when coalesce(p_object_name, '') = '' or position('..' in p_object_name) > 0 then false
    when p_bucket_id not in ('brand-assets', 'project-assets', 'deliverables') then false
    when public.is_art_director() then true
    when public.current_user_role_text() <> 'team_member' then false
    -- Team Member can always read files inside their own upload prefix
    when (storage.foldername(p_object_name))[1] = auth.uid()::text then true
    -- Project asset linked to an accessible/assigned project or published department work item
    when p_bucket_id = 'project-assets' and exists (
      select 1 from public.assets a
      where (
          a.storage_path = p_object_name
          or position(p_object_name in coalesce(a.file_url, '')) > 0
          or position(replace(p_object_name, '/', '%2F') in coalesce(a.file_url, '')) > 0
        )
        and (
          public.can_edit_project(a.project_id)
          or exists (
            select 1 from public.work_items wi
            where wi.id = a.work_item_id
              and wi.is_published = true
              and public.user_has_department(wi.department_key)
          )
        )
    ) then true
    -- Deliverable file linked to an accessible/assigned project or published department work item
    when p_bucket_id = 'deliverables' and exists (
      select 1 from public.deliverable_versions dv
      where (
          position(p_object_name in coalesce(dv.file_url, '')) > 0
          or position(replace(p_object_name, '/', '%2F') in coalesce(dv.file_url, '')) > 0
        )
        and (
          public.can_edit_project(dv.project_id)
          or exists (
            select 1 from public.work_items wi
            where wi.id = dv.work_item_id
              and wi.is_published = true
              and public.user_has_department(wi.department_key)
          )
        )
    ) then true
    -- Client brand/reference assets belonging to a published client brief
    when p_bucket_id = 'brand-assets' and exists (
      select 1 from public.clients c
      where c.publication_status = 'published'
        and (
          position(p_object_name in coalesce(c.brand_assets::text, '')) > 0
          or position(replace(p_object_name, '/', '%2F') in coalesce(c.brand_assets::text, '')) > 0
          or position(p_object_name in coalesce(c.reference_files::text, '')) > 0
          or position(replace(p_object_name, '/', '%2F') in coalesce(c.reference_files::text, '')) > 0
          or position(p_object_name in coalesce(c.logo_url, '')) > 0
          or position(replace(p_object_name, '/', '%2F') in coalesce(c.logo_url, '')) > 0
        )
    ) then true
    else false
  end;
$$;

create or replace function public.get_team_directory()
returns table (
  id uuid,
  full_name text,
  avatar_url text,
  role_key text,
  department_key text
)
language sql
stable
security definer
set search_path = public
as $$
  select
    p.id,
    p.full_name,
    p.avatar_url,
    p.role_key,
    p.department_key
  from public.profiles p
  where auth.uid() is not null
    and public.current_user_role_text() in ('art_director', 'sme', 'team_member')
    and p.is_approved = true
    and p.is_active = true
    and p.role_key in ('art_director', 'sme', 'team_member')
  order by p.full_name asc;
$$;

create or replace function public.claim_project(p_project_id uuid, p_user_id uuid)
returns public.projects
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor public.profiles;
  v_project public.projects;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  if p_user_id is null or (p_user_id <> auth.uid() and not public.is_art_director()) then
    raise exception 'Cannot claim a project on behalf of another user';
  end if;

  select * into v_actor
  from public.profiles
  where id = p_user_id
    and is_approved = true
    and is_active = true
    and role_key in ('team_member', 'art_director', 'sme');

  if not found then
    raise exception 'Unauthorized or inactive user cannot claim project';
  end if;

  update public.projects
  set owner_id = p_user_id,
      status = 'claimed',
      claimed_at = now(),
      progress = greatest(progress, 20),
      last_activity_at = now(),
      updated_at = now()
  where id = p_project_id
    and publication_status = 'published'
    and status = 'available'
    and owner_id is null
  returning * into v_project;

  if not found then
    raise exception 'Project is already claimed or unavailable';
  end if;

  insert into public.project_members (project_id, user_id, member_role, added_by)
  values (p_project_id, p_user_id, 'owner', p_user_id)
  on conflict (project_id, user_id) do update set member_role = 'owner';

  insert into public.activity_logs (project_id, client_id, actor_id, actor_name, action, details)
  values (
    v_project.id,
    v_project.client_id,
    v_actor.id,
    v_actor.full_name,
    'claimed_project',
    format('%s took responsibility for "%s"', v_actor.full_name, v_project.title)
  );

  return v_project;
end;
$$;

create or replace function public.claim_client_responsibility(p_client_id uuid, p_user_id uuid)
returns public.clients
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor public.profiles;
  v_client public.clients;
  v_project public.projects;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  if p_user_id is null or (p_user_id <> auth.uid() and not public.is_art_director()) then
    raise exception 'Cannot claim client responsibility on behalf of another user';
  end if;

  select * into v_actor
  from public.profiles
  where id = p_user_id
    and is_approved = true
    and is_active = true
    and role_key in ('art_director', 'sme');

  if not found then
    raise exception 'Only an approved active Art Director can claim client responsibility';
  end if;

  update public.clients
  set responsible_art_director_id = p_user_id,
      art_director_claimed_at = now(),
      updated_at = now()
  where id = p_client_id
    and publication_status = 'published'
    and responsible_art_director_id is null
  returning * into v_client;

  if not found then
    raise exception 'Client brief is already claimed by another Art Director or not published';
  end if;

  update public.projects
  set responsible_art_director_id = p_user_id,
      art_director_claimed_at = now(),
      status = case when status = 'available' then 'claimed' else status end,
      progress = greatest(progress, 15),
      last_activity_at = now(),
      updated_at = now()
  where client_id = p_client_id
  returning * into v_project;

  insert into public.activity_logs (project_id, client_id, actor_id, actor_name, action, details)
  values (
    v_project.id,
    v_client.id,
    v_actor.id,
    v_actor.full_name,
    'claimed_client_responsibility',
    format('%s claimed exclusive Art Director responsibility for "%s"', v_actor.full_name, v_client.business_name)
  );

  return v_client;
end;
$$;

create or replace function public.claim_project_ticket(p_project_id uuid, p_user_id uuid)
returns public.projects
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor public.profiles;
  v_project public.projects;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  if p_user_id is null or (p_user_id <> auth.uid() and not public.is_art_director()) then
    raise exception 'Cannot claim ticket responsibility on behalf of another user';
  end if;

  select * into v_actor
  from public.profiles
  where id = p_user_id
    and is_approved = true
    and is_active = true
    and role_key in ('art_director', 'sme');

  if not found then
    raise exception 'Only an approved active Art Director can claim ticket responsibility';
  end if;

  update public.projects
  set responsible_art_director_id = p_user_id,
      art_director_claimed_at = now(),
      status = case when status = 'available' then 'claimed' else status end,
      progress = greatest(progress, 15),
      last_activity_at = now(),
      updated_at = now()
  where id = p_project_id
    and publication_status = 'published'
    and responsible_art_director_id is null
  returning * into v_project;

  if not found then
    raise exception 'Ticket is already claimed by another Art Director or not published';
  end if;

  update public.clients
  set responsible_art_director_id = coalesce(responsible_art_director_id, p_user_id),
      art_director_claimed_at = coalesce(art_director_claimed_at, now()),
      updated_at = now()
  where id = v_project.client_id;

  insert into public.activity_logs (project_id, client_id, actor_id, actor_name, action, details)
  values (
    v_project.id,
    v_project.client_id,
    v_actor.id,
    v_actor.full_name,
    'claimed_client_responsibility',
    format('%s claimed exclusive Art Director responsibility for "%s"', v_actor.full_name, v_project.title)
  );

  return v_project;
end;
$$;

create or replace function public.claim_work_item(p_work_item_id uuid, p_user_id uuid)
returns public.work_items
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor public.profiles;
  v_item public.work_items;
  v_eligible boolean;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  if p_user_id is null or (p_user_id <> auth.uid() and not public.is_art_director()) then
    raise exception 'Cannot claim a work item on behalf of another user';
  end if;

  select * into v_actor
  from public.profiles
  where id = p_user_id
    and is_approved = true
    and is_active = true
    and role_key = 'team_member';

  if not found then
    raise exception 'Only an approved active Team Member can claim departmental work';
  end if;

  select * into v_item from public.work_items where id = p_work_item_id;
  if not found then
    raise exception 'Work item not found';
  end if;

  select (
    exists (select 1 from public.user_departments where user_id = p_user_id and department_key = v_item.department_key)
    or v_actor.department_key = v_item.department_key
  ) into v_eligible;

  if not v_eligible then
    raise exception 'You do not belong to the % department required for this work item', v_item.department_key;
  end if;

  update public.work_items
  set owner_id = p_user_id,
      status = 'claimed',
      claimed_at = now(),
      progress = greatest(progress, 15),
      last_activity_at = now(),
      updated_at = now()
  where id = p_work_item_id
    and is_published = true
    and status = 'available'
    and owner_id is null
  returning * into v_item;

  if not found then
    raise exception 'Work item is already claimed or unavailable';
  end if;

  insert into public.activity_logs (project_id, client_id, work_item_id, department_key, actor_id, actor_name, action, details)
  values (
    v_item.project_id,
    v_item.client_id,
    v_item.id,
    v_item.department_key,
    v_actor.id,
    v_actor.full_name,
    'claimed_work_item',
    format('%s claimed "%s" (%s)', v_actor.full_name, v_item.title, v_item.department_key)
  );

  return v_item;
end;
$$;

-- -----------------------------------------------------------------------------
-- 5. Fix PostgreSQL Table/Sequence/Function GRANTS (resolves 42501 errors)
--    Explicit least-privilege grants per table and per SECURITY DEFINER function.
--    PUBLIC and anon are intentionally revoked from all tables and functions.
-- -----------------------------------------------------------------------------
grant usage on schema public to authenticated, service_role;

-- Revoke any inherited PUBLIC/anon privileges on the 25 application tables
revoke all privileges on table public.roles from public, anon;
revoke all privileges on table public.departments from public, anon;
revoke all privileges on table public.profiles from public, anon;
revoke all privileges on table public.user_departments from public, anon;
revoke all privileges on table public.approved_users_invitations from public, anon;
revoke all privileges on table public.services from public, anon;
revoke all privileges on table public.clients from public, anon;
revoke all privileges on table public.client_members from public, anon;
revoke all privileges on table public.projects from public, anon;
revoke all privileges on table public.project_services from public, anon;
revoke all privileges on table public.project_members from public, anon;
revoke all privileges on table public.project_departments from public, anon;
revoke all privileges on table public.work_items from public, anon;
revoke all privileges on table public.work_collaborators from public, anon;
revoke all privileges on table public.tasks from public, anon;
revoke all privileges on table public.assets from public, anon;
revoke all privileges on table public.prompts from public, anon;
revoke all privileges on table public.deliverables from public, anon;
revoke all privileges on table public.deliverable_versions from public, anon;
revoke all privileges on table public.comments from public, anon;
revoke all privileges on table public.reviews from public, anon;
revoke all privileges on table public.approvals from public, anon;
revoke all privileges on table public.reports from public, anon;
revoke all privileges on table public.notifications from public, anon;
revoke all privileges on table public.activity_logs from public, anon;

-- Explicit table grants for backend service_role (never blanket ALL TABLES)
grant select, insert, update, delete on table public.roles to service_role;
grant select, insert, update, delete on table public.departments to service_role;
grant select, insert, update, delete on table public.profiles to service_role;
grant select, insert, update, delete on table public.user_departments to service_role;
grant select, insert, update, delete on table public.approved_users_invitations to service_role;
grant select, insert, update, delete on table public.services to service_role;
grant select, insert, update, delete on table public.clients to service_role;
grant select, insert, update, delete on table public.client_members to service_role;
grant select, insert, update, delete on table public.projects to service_role;
grant select, insert, update, delete on table public.project_services to service_role;
grant select, insert, update, delete on table public.project_members to service_role;
grant select, insert, update, delete on table public.project_departments to service_role;
grant select, insert, update, delete on table public.work_items to service_role;
grant select, insert, update, delete on table public.work_collaborators to service_role;
grant select, insert, update, delete on table public.tasks to service_role;
grant select, insert, update, delete on table public.assets to service_role;
grant select, insert, update, delete on table public.prompts to service_role;
grant select, insert, update, delete on table public.deliverables to service_role;
grant select, insert, update, delete on table public.deliverable_versions to service_role;
grant select, insert, update, delete on table public.comments to service_role;
grant select, insert, update, delete on table public.reviews to service_role;
grant select, insert, update, delete on table public.approvals to service_role;
grant select, insert, update, delete on table public.reports to service_role;
grant select, insert, update, delete on table public.notifications to service_role;
grant select, insert, update, delete on table public.activity_logs to service_role;

-- Explicit least-privilege table grants for authenticated (all enforced by RLS below)
grant select on table public.roles to authenticated;
grant select, insert, update on table public.departments to authenticated;
grant select, update on table public.profiles to authenticated;
grant select, insert, update, delete on table public.user_departments to authenticated;
grant select, insert, update, delete on table public.approved_users_invitations to authenticated;
grant select, insert, update, delete on table public.services to authenticated;
grant select, insert, update, delete on table public.clients to authenticated;
grant select, insert, update, delete on table public.client_members to authenticated;
grant select, insert, update, delete on table public.projects to authenticated;
grant select, insert, update, delete on table public.project_services to authenticated;
grant select, insert, update, delete on table public.project_members to authenticated;
grant select, insert, update, delete on table public.project_departments to authenticated;
grant select, insert, update, delete on table public.work_items to authenticated;
grant select, insert, update, delete on table public.work_collaborators to authenticated;
grant select, insert, update, delete on table public.tasks to authenticated;
grant select, insert, update, delete on table public.assets to authenticated;
grant select, insert, update, delete on table public.prompts to authenticated;
grant select, insert, update, delete on table public.deliverables to authenticated;
grant select, insert on table public.deliverable_versions to authenticated;
grant select, insert on table public.comments to authenticated;
grant select, insert on table public.reviews to authenticated;
grant select, insert on table public.approvals to authenticated;
grant select, insert, update, delete on table public.reports to authenticated;
grant select, insert, update, delete on table public.notifications to authenticated;
grant select, insert on table public.activity_logs to authenticated;

-- Explicit EXECUTE restrictions on SECURITY DEFINER functions (revoke from PUBLIC & anon)
revoke execute on function public.is_active_approved_user() from public, anon;
revoke execute on function public.current_user_role_text() from public, anon;
revoke execute on function public.is_art_director() from public, anon;
revoke execute on function public.is_self_profile_unchanged(uuid, text, text, text, boolean, boolean) from public, anon;
revoke execute on function public.is_work_item_scope_unchanged(uuid, uuid, uuid, text, boolean, uuid) from public, anon;
revoke execute on function public.user_has_department(text) from public, anon;
revoke execute on function public.has_client_access(uuid) from public, anon;
revoke execute on function public.has_project_access(uuid) from public, anon;
revoke execute on function public.can_edit_project(uuid) from public, anon;
revoke execute on function public.can_access_storage_object(text, text) from public, anon;
revoke execute on function public.get_team_directory() from public, anon;
revoke execute on function public.claim_project(uuid, uuid) from public, anon;
revoke execute on function public.claim_client_responsibility(uuid, uuid) from public, anon;
revoke execute on function public.claim_project_ticket(uuid, uuid) from public, anon;
revoke execute on function public.claim_work_item(uuid, uuid) from public, anon;

-- Grant EXECUTE only to required roles
grant execute on function public.is_active_approved_user() to authenticated, service_role;
grant execute on function public.current_user_role_text() to authenticated, service_role;
grant execute on function public.is_art_director() to authenticated, service_role;
grant execute on function public.is_self_profile_unchanged(uuid, text, text, text, boolean, boolean) to authenticated, service_role;
grant execute on function public.is_work_item_scope_unchanged(uuid, uuid, uuid, text, boolean, uuid) to authenticated, service_role;
grant execute on function public.user_has_department(text) to authenticated, service_role;
grant execute on function public.has_client_access(uuid) to authenticated, service_role;
grant execute on function public.has_project_access(uuid) to authenticated, service_role;
grant execute on function public.can_edit_project(uuid) to authenticated, service_role;
grant execute on function public.can_access_storage_object(text, text) to authenticated, service_role;
grant execute on function public.get_team_directory() to authenticated, service_role;

-- Claim RPCs require an authenticated caller (auth.uid() must be non-null)
grant execute on function public.claim_project(uuid, uuid) to authenticated;
grant execute on function public.claim_client_responsibility(uuid, uuid) to authenticated;
grant execute on function public.claim_project_ticket(uuid, uuid) to authenticated;
grant execute on function public.claim_work_item(uuid, uuid) to authenticated;

-- -----------------------------------------------------------------------------
-- 6. Enable RLS & Apply Strict Two-Portal Policies on ALL Tables
-- -----------------------------------------------------------------------------
alter table public.roles enable row level security;
alter table public.departments enable row level security;
alter table public.profiles enable row level security;
alter table public.user_departments enable row level security;
alter table public.approved_users_invitations enable row level security;
alter table public.services enable row level security;
alter table public.clients enable row level security;
alter table public.client_members enable row level security;
alter table public.projects enable row level security;
alter table public.project_services enable row level security;
alter table public.project_members enable row level security;
alter table public.project_departments enable row level security;
alter table public.work_items enable row level security;
alter table public.work_collaborators enable row level security;
alter table public.tasks enable row level security;
alter table public.assets enable row level security;
alter table public.prompts enable row level security;
alter table public.deliverables enable row level security;
alter table public.deliverable_versions enable row level security;
alter table public.comments enable row level security;
alter table public.reviews enable row level security;
alter table public.approvals enable row level security;
alter table public.reports enable row level security;
alter table public.notifications enable row level security;
alter table public.activity_logs enable row level security;

-- Reference tables
drop policy if exists "roles_select" on public.roles;
create policy "roles_select" on public.roles for select using (public.is_active_approved_user());

drop policy if exists "departments_select" on public.departments;
create policy "departments_select" on public.departments for select using (public.is_active_approved_user());
drop policy if exists "departments_sme_manage" on public.departments;
create policy "departments_sme_manage" on public.departments for all using (public.is_art_director()) with check (public.is_art_director());

drop policy if exists "services_select" on public.services;
create policy "services_select" on public.services for select using (public.is_active_approved_user());
drop policy if exists "services_sme_manage" on public.services;
create policy "services_sme_manage" on public.services for all using (public.is_art_director()) with check (public.is_art_director());

-- Profiles: users read only their own full profile; Art Directors read the full directory.
-- Team Members use public.get_team_directory() for minimal display fields (id, full_name,
-- avatar_url, role_key, department_key) — no emails, login timestamps, or invite metadata.
drop policy if exists "profiles_select" on public.profiles;
create policy "profiles_select" on public.profiles for select using (
  id = auth.uid()
  or public.is_art_director()
);
drop policy if exists "profiles_sme_manage" on public.profiles;
create policy "profiles_sme_manage" on public.profiles for all using (public.is_art_director()) with check (public.is_art_director());
drop policy if exists "profiles_update_self" on public.profiles;
create policy "profiles_update_self" on public.profiles for update
  using (id = auth.uid() and public.is_active_approved_user())
  with check (
    id = auth.uid()
    and (
      public.is_art_director()
      or public.is_self_profile_unchanged(id, email, role_key, department_key, is_approved, is_active)
    )
  );

-- User departments
drop policy if exists "user_departments_select" on public.user_departments;
create policy "user_departments_select" on public.user_departments for select using (
  user_id = auth.uid() or public.is_art_director()
);
drop policy if exists "user_departments_sme" on public.user_departments;
create policy "user_departments_sme" on public.user_departments for all using (public.is_art_director()) with check (public.is_art_director());

-- Invitations (Art Director only)
drop policy if exists "invitations_sme_only" on public.approved_users_invitations;
create policy "invitations_sme_only" on public.approved_users_invitations for all using (public.is_art_director()) with check (public.is_art_director());

-- Clients
drop policy if exists "clients_select" on public.clients;
create policy "clients_select" on public.clients for select using (public.has_client_access(id));
drop policy if exists "clients_manage" on public.clients;
create policy "clients_manage" on public.clients for all using (public.is_art_director()) with check (public.is_art_director());

-- Client members
drop policy if exists "client_members_select" on public.client_members;
create policy "client_members_select" on public.client_members for select using (
  public.is_art_director() or user_id = auth.uid()
);
drop policy if exists "client_members_manage" on public.client_members;
create policy "client_members_manage" on public.client_members for all using (public.is_art_director()) with check (public.is_art_director());

-- Projects
drop policy if exists "projects_select" on public.projects;
create policy "projects_select" on public.projects for select using (public.has_project_access(id));
drop policy if exists "projects_create_manage" on public.projects;
create policy "projects_create_manage" on public.projects for insert with check (public.is_art_director());
drop policy if exists "projects_update" on public.projects;
create policy "projects_update" on public.projects for update using (public.can_edit_project(id)) with check (public.can_edit_project(id));

-- Project services & members
drop policy if exists "project_services_select" on public.project_services;
create policy "project_services_select" on public.project_services for select using (public.has_project_access(project_id));
drop policy if exists "project_services_manage" on public.project_services;
create policy "project_services_manage" on public.project_services for all using (public.is_art_director()) with check (public.is_art_director());

drop policy if exists "project_members_select" on public.project_members;
create policy "project_members_select" on public.project_members for select using (public.has_project_access(project_id));
drop policy if exists "project_members_manage" on public.project_members;
create policy "project_members_manage" on public.project_members for all using (public.is_art_director()) with check (public.is_art_director());

-- Project departments
drop policy if exists "project_departments_select" on public.project_departments;
create policy "project_departments_select" on public.project_departments for select using (
  public.is_art_director()
  or (
    public.current_user_role_text() = 'team_member'
    and is_published = true
    and public.user_has_department(department_key)
  )
);
drop policy if exists "project_departments_manage" on public.project_departments;
create policy "project_departments_manage" on public.project_departments for all using (public.is_art_director()) with check (public.is_art_director());

-- Work items (Team Members see published department/assigned work; edit only assigned/collaborating items)
drop policy if exists "work_items_select" on public.work_items;
create policy "work_items_select" on public.work_items for select using (
  public.is_art_director()
  or (
    public.current_user_role_text() = 'team_member'
    and is_published = true
    and (
      public.user_has_department(department_key)
      or owner_id = auth.uid()
      or exists (
        select 1 from public.work_collaborators wc
        where wc.work_item_id = id and wc.user_id = auth.uid()
      )
    )
  )
);
drop policy if exists "work_items_manage" on public.work_items;
drop policy if exists "work_items_ad_manage" on public.work_items;
create policy "work_items_ad_manage" on public.work_items for all
  using (public.is_art_director())
  with check (public.is_art_director());

drop policy if exists "work_items_team_update" on public.work_items;
create policy "work_items_team_update" on public.work_items for update
  using (
    public.current_user_role_text() = 'team_member'
    and (
      owner_id = auth.uid()
      or exists (
        select 1 from public.work_collaborators wc
        where wc.work_item_id = id and wc.user_id = auth.uid()
      )
    )
  )
  with check (
    public.current_user_role_text() = 'team_member'
    and (
      owner_id = auth.uid()
      or exists (
        select 1 from public.work_collaborators wc
        where wc.work_item_id = id and wc.user_id = auth.uid()
      )
    )
    and public.is_work_item_scope_unchanged(id, project_id, client_id, department_key, is_published, owner_id)
  );

-- Work collaborators: Art Directors see all; Team Members see only their own records
-- or collaborator records for projects/work items they are authorized to access.
drop policy if exists "work_collaborators_select" on public.work_collaborators;
create policy "work_collaborators_select" on public.work_collaborators for select using (
  public.is_art_director()
  or (
    public.current_user_role_text() = 'team_member'
    and (
      user_id = auth.uid()
      or public.can_edit_project(project_id)
      or exists (
        select 1 from public.work_items wi
        where wi.id = work_item_id
          and wi.is_published = true
          and public.user_has_department(wi.department_key)
      )
    )
  )
);
drop policy if exists "work_collaborators_manage" on public.work_collaborators;
create policy "work_collaborators_manage" on public.work_collaborators for all using (public.is_art_director()) with check (public.is_art_director());

-- Operational tables (internal Two-Portal workflow)
drop policy if exists "tasks_select" on public.tasks;
create policy "tasks_select" on public.tasks for select using (public.has_project_access(project_id));
drop policy if exists "tasks_mutate" on public.tasks;
create policy "tasks_mutate" on public.tasks for all using (public.can_edit_project(project_id)) with check (public.can_edit_project(project_id));

drop policy if exists "assets_select" on public.assets;
create policy "assets_select" on public.assets for select using (public.has_project_access(project_id));
drop policy if exists "assets_mutate" on public.assets;
create policy "assets_mutate" on public.assets for all using (public.can_edit_project(project_id)) with check (public.can_edit_project(project_id));

drop policy if exists "prompts_internal_select" on public.prompts;
create policy "prompts_internal_select" on public.prompts for select using (public.has_project_access(project_id));
drop policy if exists "prompts_mutate" on public.prompts;
create policy "prompts_mutate" on public.prompts for all using (public.can_edit_project(project_id)) with check (public.can_edit_project(project_id));

drop policy if exists "deliverables_select" on public.deliverables;
create policy "deliverables_select" on public.deliverables for select using (public.has_project_access(project_id));
drop policy if exists "deliverables_mutate" on public.deliverables;
create policy "deliverables_mutate" on public.deliverables for all using (public.can_edit_project(project_id)) with check (public.can_edit_project(project_id));

drop policy if exists "deliverable_versions_select" on public.deliverable_versions;
create policy "deliverable_versions_select" on public.deliverable_versions for select using (public.has_project_access(project_id));
drop policy if exists "deliverable_versions_insert" on public.deliverable_versions;
create policy "deliverable_versions_insert" on public.deliverable_versions for insert with check (public.can_edit_project(project_id));

drop policy if exists "comments_select" on public.comments;
create policy "comments_select" on public.comments for select using (public.has_project_access(project_id));
drop policy if exists "comments_insert" on public.comments;
create policy "comments_insert" on public.comments for insert with check (
  public.has_project_access(project_id) and author_id = auth.uid()
);

drop policy if exists "reviews_select" on public.reviews;
create policy "reviews_select" on public.reviews for select using (public.has_project_access(project_id));
drop policy if exists "reviews_insert" on public.reviews;
create policy "reviews_insert" on public.reviews for insert with check (public.is_art_director() and reviewer_id = auth.uid());

drop policy if exists "approvals_select" on public.approvals;
create policy "approvals_select" on public.approvals for select using (public.has_project_access(project_id));
drop policy if exists "approvals_insert" on public.approvals;
create policy "approvals_insert" on public.approvals for insert with check (
  public.is_art_director() and actor_id = auth.uid()
);

drop policy if exists "reports_select" on public.reports;
create policy "reports_select" on public.reports for select using (public.has_project_access(project_id));
drop policy if exists "reports_mutate" on public.reports;
create policy "reports_mutate" on public.reports for all using (public.can_edit_project(project_id)) with check (public.can_edit_project(project_id));

drop policy if exists "notifications_self" on public.notifications;
create policy "notifications_self" on public.notifications for all
  using (user_id = auth.uid() and public.is_active_approved_user())
  with check (user_id = auth.uid() and public.is_active_approved_user());

drop policy if exists "activity_logs_select" on public.activity_logs;
create policy "activity_logs_select" on public.activity_logs for select using (
  public.is_art_director()
  or (project_id is not null and public.has_project_access(project_id))
  or (client_id is not null and public.has_client_access(client_id))
);
drop policy if exists "activity_logs_insert" on public.activity_logs;
create policy "activity_logs_insert" on public.activity_logs for insert with check (
  public.is_active_approved_user() and (actor_id is null or actor_id = auth.uid())
);

-- -----------------------------------------------------------------------------
-- 7. Storage Buckets & Least-Privilege Policies (all buckets remain PRIVATE)
-- -----------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values
  ('brand-assets', 'brand-assets', false),
  ('project-assets', 'project-assets', false),
  ('deliverables', 'deliverables', false)
on conflict (id) do nothing;

drop policy if exists "storage_authenticated_read" on storage.objects;
create policy "storage_authenticated_read" on storage.objects for select
using (
  bucket_id in ('brand-assets', 'project-assets', 'deliverables')
  and public.can_access_storage_object(bucket_id, name)
);

drop policy if exists "storage_internal_upload" on storage.objects;
create policy "storage_internal_upload" on storage.objects for insert
with check (
  (
    bucket_id in ('brand-assets', 'project-assets', 'deliverables')
    and public.is_art_director()
  )
  or (
    bucket_id in ('project-assets', 'deliverables')
    and public.current_user_role_text() = 'team_member'
    and coalesce(name, '') <> ''
    and position('..' in name) = 0
    and (storage.foldername(name))[1] = auth.uid()::text
  )
);

-- -----------------------------------------------------------------------------
-- 8. Realtime Publication (idempotent)
-- -----------------------------------------------------------------------------
do $$ begin alter publication supabase_realtime add table public.clients; exception when duplicate_object then null; end $$;
do $$ begin alter publication supabase_realtime add table public.projects; exception when duplicate_object then null; end $$;
do $$ begin alter publication supabase_realtime add table public.project_departments; exception when duplicate_object then null; end $$;
do $$ begin alter publication supabase_realtime add table public.work_items; exception when duplicate_object then null; end $$;
do $$ begin alter publication supabase_realtime add table public.work_collaborators; exception when duplicate_object then null; end $$;
do $$ begin alter publication supabase_realtime add table public.user_departments; exception when duplicate_object then null; end $$;
do $$ begin alter publication supabase_realtime add table public.notifications; exception when duplicate_object then null; end $$;
do $$ begin alter publication supabase_realtime add table public.activity_logs; exception when duplicate_object then null; end $$;
do $$ begin alter publication supabase_realtime add table public.comments; exception when duplicate_object then null; end $$;
do $$ begin alter publication supabase_realtime add table public.deliverables; exception when duplicate_object then null; end $$;
do $$ begin alter publication supabase_realtime add table public.approvals; exception when duplicate_object then null; end $$;
do $$ begin alter publication supabase_realtime add table public.tasks; exception when duplicate_object then null; end $$;

-- Reload PostgREST schema cache immediately
notify pgrst, 'reload schema';
