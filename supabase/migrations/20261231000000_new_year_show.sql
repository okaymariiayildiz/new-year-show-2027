-- NEW YEAR SHOW 2027. Tablolar API'ye kapalı "nys" şemasında durur; yalnızca sunucu fonksiyonu erişir.
create schema if not exists nys;
revoke all on schema nys from public;

create table nys.rooms (
  code text primary key,
  state jsonb not null default '{"idx":-1,"plan":[]}',
  version bigint not null default 0,
  created_at timestamptz not null default now()
);
create table nys.players (
  id uuid primary key default gen_random_uuid(),
  room text not null references nys.rooms(code) on delete cascade,
  token_hash text not null unique,
  name text not null,
  avatar text not null,
  lang text not null check (lang in ('tr','ru')),
  ready boolean not null default false,
  is_host boolean not null default false,
  seat smallint not null check (seat between 1 and 7),
  last_seen timestamptz not null default now(),
  unique (room, seat)
);
-- Her oyuncunun her adıma tek cevabı olur.
create table nys.answers (
  room text not null references nys.rooms(code) on delete cascade,
  step int not null,
  player uuid not null references nys.players(id) on delete cascade,
  payload jsonb not null,
  ms int not null,
  primary key (room, step, player)
);
-- Puan defteri: aynı anahtar ikinci kez puan yazamaz.
create table nys.points (
  room text not null references nys.rooms(code) on delete cascade,
  player uuid not null references nys.players(id) on delete cascade,
  key text not null,
  step int not null,
  round smallint not null,
  pts int not null,
  primary key (room, player, key)
);
create table nys.recordings (
  id uuid primary key default gen_random_uuid(),
  room text not null references nys.rooms(code) on delete cascade,
  player uuid not null references nys.players(id) on delete cascade,
  step int not null,
  mime text not null,
  data bytea not null,
  shared boolean not null default false,
  unique (room, player, step)
);
alter table nys.rooms enable row level security;
alter table nys.players enable row level security;
alter table nys.answers enable row level security;
alter table nys.points enable row level security;
alter table nys.recordings enable row level security;
create index on nys.players (room);
create index on nys.points (room);
create index on nys.rooms (created_at);
