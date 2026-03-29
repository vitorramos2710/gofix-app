import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY

export const supabase = createClient(supabaseUrl, supabaseKey)

/*
=== RODAR ISSO NO SUPABASE SQL EDITOR (uma vez só) ===

create table leads (
  id bigserial primary key,
  created_at timestamptz default now(),
  date text,
  name text,
  phone text,
  model text default 'Prius',
  year text,
  symptom text,
  source text,
  service text,
  quote_value numeric,
  final_value numeric,
  status text default 'Lead',
  mechanic text,
  rework boolean default false,
  review boolean default false,
  notes text,
  chat_history jsonb default '[]'::jsonb
);

-- Deixa público para leitura/escrita (ajuste RLS depois se precisar de auth)
alter table leads enable row level security;
create policy "allow_all" on leads for all using (true) with check (true);

*/
