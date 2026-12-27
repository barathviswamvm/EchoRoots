#!/bin/sh
set -eu
cd "$(dirname "$0")"/..
program=$(mktemp -d)
trap 'rm -rf "$program"' EXIT
plutil -lint WalkPocket.xcodeproj/project.pbxproj Pocket/*.entitlements Pocket/*.lproj/InfoPlist.strings
swiftc -swift-version 5 -typecheck Pocket/*.swift
swiftc -swift-version 5 -typecheck -D HEALTH_ACCESS Pocket/*.swift
swiftc Pocket/StepFile.swift Checks/main.swift -o "$program/check"
"$program/check" > "$program/fixtures"
node --input-type=module - "$program/fixtures" <<'JS'
import {readFileSync} from 'node:fs';
import {strict as assert} from 'node:assert';
import {parseSteps} from '../lib/step-file.mjs';
const files = readFileSync(process.argv[2], 'utf8').trim().split('\n');
assert.deepEqual(files.map(f => parseSteps(f, '2026-12-27')), [1, 719, 100000]);
for (const f of files) assert.throws(() => parseSteps(f, '2026-12-28'));
console.log('PASS · SwiftUI types, 11 languages, dates, limits, Swift to web and stale imports');
JS
