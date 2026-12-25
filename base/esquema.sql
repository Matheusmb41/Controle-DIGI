-- A base do Controle, no Supabase. Corre-se uma vez, num projeto novo.
-- Cada bobine, dia, abastecimento e mapa é um documento. Só quem tem o acesso os lê e grava, e nada se perde:
-- apagar deixa o documento vazio, e o que havia antes de cada mudança fica no histórico.

create schema if not exists privado;
revoke all on schema privado from public;

-- ---------- Os registos ----------
create table public.registos (
  dono  uuid not null default auth.uid() references auth.users (id) on delete restrict,
  col   text not null check (col in ('bobines', 'dias', 'abast', 'mapas', 'ajustes')),
  id    text not null check (id <> '' and length(id) <= 120),
  doc   jsonb check (doc is null or (jsonb_typeof(doc) = 'object' and octet_length(doc::text) < 262144)), -- null: apagado
  mudou timestamptz not null default now(),
  primary key (dono, col, id)
);
create index registos_mudou on public.registos (dono, mudou);

alter table public.registos enable row level security;
revoke all on public.registos from anon, authenticated;
grant select, insert, update on public.registos to authenticated;
create policy "lê o que é seu" on public.registos for select to authenticated using (dono = (select auth.uid()));
create policy "cria o que é seu" on public.registos for insert to authenticated with check (dono = (select auth.uid()));
create policy "muda o que é seu" on public.registos for update to authenticated using (dono = (select auth.uid())) with check (dono = (select auth.uid()));

-- ---------- O histórico: o que cada documento era antes de mudar ----------
create table privado.historico (
  n     bigint generated always as identity primary key,
  dono  uuid not null,
  col   text not null,
  id    text not null,
  doc   jsonb,
  de    timestamptz not null, -- desde quando era assim
  ate   timestamptz not null default clock_timestamp()
);
create index historico_de_cada_um on privado.historico (dono, col, id, n);
alter table privado.historico enable row level security;

create function privado.ao_mudar() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and old.doc is distinct from new.doc then
    insert into privado.historico (dono, col, id, doc, de) values (old.dono, old.col, old.id, old.doc, old.mudou);
  end if;
  new.mudou := clock_timestamp(); -- por aqui cada aparelho sabe o que lhe falta receber
  return new;
end $$;
create trigger ao_mudar before insert or update on public.registos for each row execute function privado.ao_mudar();

-- ---------- Gravar ----------
-- p_de é a versão que se quer substituir, 0 se não existia, e p_doc o documento novo, ou null para apagar.
-- Se entretanto mudou noutro aparelho, não grava e devolve o que lá está. Repetir o mesmo pedido não faz mal
create function public.grava(p_col text, p_id text, p_de integer, p_doc jsonb) returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  la jsonb;
begin
  perform pg_advisory_xact_lock(hashtextextended(auth.uid() || '/' || p_col || '/' || p_id, 0));
  select r.doc into la from public.registos r where r.dono = auth.uid() and r.col = p_col and r.id = p_id;
  if p_doc is null and la is null or la -> 'v' = p_doc -> 'v' and la -> 'em' = p_doc -> 'em' then
    return jsonb_build_object('feito', true);
  end if;
  if coalesce((la ->> 'v')::integer, 0) <> p_de then
    return jsonb_build_object('feito', false, 'doc', la);
  end if;
  insert into public.registos (dono, col, id, doc) values (auth.uid(), p_col, p_id, p_doc)
    on conflict (dono, col, id) do update set doc = excluded.doc;
  return jsonb_build_object('feito', true);
end $$;
revoke all on function public.grava(text, text, integer, jsonb) from public, anon;
grant execute on function public.grava(text, text, integer, jsonb) to authenticated;

-- ---------- Um acesso só ----------
-- A primeira conta é a única: depois dela ninguém mais consegue criar. Cria-se com acesso.sql, antes de o site ficar à vista
create function privado.um_acesso_so() returns trigger language plpgsql set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(1);
  if exists (select 1 from auth.users) then
    raise exception 'O acesso já foi criado';
  end if;
  new.email_confirmed_at := now();
  return new;
end $$;
create trigger um_acesso_so before insert on auth.users for each row execute function privado.um_acesso_so();
