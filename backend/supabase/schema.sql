-- Optional Supabase persistence for Council of Minds.
-- Run this in the Supabase SQL editor when you enable the database.
--
-- The backend authenticates with the service-role key (server side only).
-- RLS is enabled with no client policies: the React app must never query this
-- table directly, it talks to the FastAPI backend instead.

create table if not exists public.council_sessions (
    session_id  text primary key,
    decision    text not null,
    context     text not null default '',
    constraints jsonb not null default '[]'::jsonb,
    status      text not null default 'completed',
    agents      jsonb not null,
    debate      jsonb not null default '[]'::jsonb,
    verdict     jsonb not null,
    payload     jsonb not null,
    created_at  timestamptz not null
);

create index if not exists council_sessions_created_at_idx
    on public.council_sessions (created_at desc);

alter table public.council_sessions enable row level security;

-- Intentionally no policies for anon/authenticated roles.
-- The service-role key used by the backend bypasses RLS.
