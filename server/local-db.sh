#!/bin/sh
# Yerel test veritabanı (Postgres 16). realtime.send canlıda Supabase'den gelir; burada NOTIFY ile karşılanır.
set -e
D=${1:-/tmp/nyspg}; B=/usr/lib/postgresql/16/bin
if [ ! -d "$D" ]; then mkdir -p "$D"; chown postgres "$D"; su postgres -c "$B/initdb -D $D -A trust >/dev/null"; fi
su postgres -c "$B/pg_ctl -D $D -o '-p 5439 -k /tmp' -l $D/log -w start" >/dev/null || true
psql -q -h 127.0.0.1 -p 5439 -U postgres -c 'drop database if exists nys' -c 'create database nys'
psql -q -h 127.0.0.1 -p 5439 -U postgres nys -v ON_ERROR_STOP=1 <<'SQL'
create schema realtime;
create function realtime.send(payload jsonb, event text, topic text, private boolean default true) returns void language sql as $$ select pg_notify('rt', json_build_object('t', topic)::text) $$;
SQL
psql -q -h 127.0.0.1 -p 5439 -U postgres nys -v ON_ERROR_STOP=1 -f "$(dirname "$0")/../supabase/migrations/20261231000000_new_year_show.sql"
