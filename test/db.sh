# a throwaway local database that looks like Supabase
export PATH=/usr/lib/postgresql/16/bin:$PATH; D=/tmp/smpg; mkdir -p $D; chown postgres $D
[ -d $D/data ] || su postgres -c "PATH=$PATH initdb -D $D/data -A trust >/dev/null"
su postgres -c "PATH=$PATH pg_ctl -D $D/data -o '-p 5598 -k $D' -l $D/log status >/dev/null || PATH=$PATH pg_ctl -D $D/data -o '-p 5598 -k $D' -l $D/log -w start >/dev/null"
P="psql -h $D -p 5598 -U postgres -v ON_ERROR_STOP=1 -q"
$P -c "drop database if exists sm" -c "create database sm"
$P -c "do \$\$ begin create role anon nologin; create role authenticated nologin; exception when duplicate_object then null; end \$\$"
$P -d sm -c "create schema extensions; create extension pgcrypto schema extensions; grant usage on schema public, extensions to anon"
$P -d sm -f schema.sql -f schema-2.sql -f schema-3.sql -f schema-4.sql -f schema-5.sql && echo schema ok
