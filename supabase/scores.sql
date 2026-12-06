-- Warrior Striker : tableau des scores en ligne
-- À exécuter une fois dans Supabase > SQL Editor > New query > Run.

create table if not exists public.scores (
    id          bigint generated always as identity primary key,
    category    text        not null check (category in ('score', 'time')),
    name        text        not null check (name ~ '^[A-Z0-9 ]{1,10}$'),
    flag        smallint    not null check (flag between 0 and 255),
    value       bigint      not null check (value > 0 and value < 1000000000000),
    created_at  timestamptz not null default now()
);

create index if not exists scores_category_value on public.scores (category, value);

-- Sécurité : la clé publique 'anon' peut seulement lire et ajouter (ni modifier, ni supprimer).
alter table public.scores enable row level security;

drop policy if exists "scores lisibles par tous" on public.scores;
create policy "scores lisibles par tous"
    on public.scores for select
    to anon, authenticated
    using (true);

drop policy if exists "ajout de scores" on public.scores;
create policy "ajout de scores"
    on public.scores for insert
    to anon, authenticated
    with check (true);   -- les contraintes CHECK de la table valident déjà chaque ligne

-- Droits explicites (utile si l'exposition automatique des nouvelles tables est désactivée)
grant select, insert on public.scores to anon, authenticated;

-- Pas de policy update/delete : impossible depuis le jeu.
revoke update, delete, truncate on public.scores from anon, authenticated;
