#!/usr/bin/env bash
# اختبارُ الصلاحيات بنطاقها على قاعدةٍ محليّة تُهدم وتُبنى: PGHOST وPGPORT وPGUSER لخادمٍ محلّيّ، ولا يُشغَّل على الحيّة أبدًا.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"; mig="$here/../../migrations"; db=adeeb_permissions_test
case "${PGHOST:-}" in ""|localhost|127.0.0.1|::1|/*) ;; *) echo "خادمٌ غير محلّيّ: $PGHOST"; exit 1;; esac
psql -qX -d postgres -c "drop database if exists $db" -c "create database $db"
run() { psql -qX -v ON_ERROR_STOP=1 -d "$db" -o /dev/null -f "$1"; }
run "$here/../evaluation/00_platform.sql"
run "$here/01_fixture.sql"
run "$mig/20261228150000_permissions_01_range.sql"
run "$here/02_policies.sql"
psql -qXt -v ON_ERROR_STOP=1 -d "$db" -o /dev/null -f "$here/10_checks.sql"
run "$mig/20261228150100_permissions_02_choices.sql"
run "$mig/20261228150100_permissions_02_choices.sql" # مرّتين: لا يغيّر شيئًا
psql -qX -v ON_ERROR_STOP=1 -d "$db" -f "$here/20_choices.sql"
