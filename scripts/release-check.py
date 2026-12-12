#!/usr/bin/env python3
"""Verify release snapshots, refusing modifications to an already reviewed snapshot."""
import argparse
import hashlib
import json
from pathlib import Path
import re
import subprocess
import sys

ROOT = Path(__file__).resolve().parent.parent
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--base')
args = parser.parse_args()
if args.base:
    if not re.fullmatch('[0-9a-f]{40}', args.base):
        parser.error('base must be a commit SHA')
    changes = subprocess.check_output(['git', 'diff', '--name-status', '--no-renames', args.base, 'HEAD', '--', 'snapshots/'], cwd=ROOT, text=True)
    existing = subprocess.check_output(['git', 'ls-tree', '--name-only', args.base, 'snapshots/'], cwd=ROOT, text=True).splitlines()
    if any(line and (not line.startswith('A\t') or any(line.split('\t', 1)[1].startswith(directory + '/') for directory in existing)) for line in changes.splitlines()):
        sys.exit('Existing release snapshots are immutable; create a corrected product release instead')
for snapshot in (ROOT / 'snapshots').glob('*'):
    if not re.fullmatch(r'v\d+\.\d+\.\d+', snapshot.name):
        sys.exit('Invalid snapshot tag')
    minor = snapshot.name.rsplit('.', 1)[0]
    schema = snapshot / 'schemas' / minor
    provenance = json.loads((schema / 'provenance.json').read_text())
    if provenance['tag'] != snapshot.name or not re.fullmatch('[0-9a-f]{40}', provenance['commit']):
        sys.exit('Invalid snapshot provenance')
    actual = {p.name: hashlib.sha256(p.read_bytes()).hexdigest() for p in schema.glob('*.json') if p.name != 'provenance.json'}
    if actual != provenance['sha256']:
        sys.exit('Snapshot hash mismatch')
for directory in (ROOT / 'content').glob('v*'):
    active = ROOT / 'schemas' / directory.name
    provenance = json.loads((active / 'provenance.json').read_text())
    tag = provenance['tag']
    reviewed = ROOT / 'snapshots' / tag / 'schemas' / directory.name
    if tag.rsplit('.', 1)[0] != directory.name or provenance != json.loads((reviewed / 'provenance.json').read_text()):
        sys.exit(f'{directory.name}: active schema differs from reviewed release')
    for path in directory.glob('*/*.md'):
        if provenance['commit'] not in path.read_text():
            sys.exit(f'{path.relative_to(ROOT)}: missing release commit')
print('Release snapshots verified')
