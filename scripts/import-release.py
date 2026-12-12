#!/usr/bin/env python3
"""Import a reviewed public schema bundle; never contacts a private repository."""
import argparse
import hashlib
import json
from pathlib import Path
import re
import shutil
import subprocess
import sys

KINDS = ('agent', 'artifactsource', 'environment', 'mcpserver', 'namespace', 'runtime', 'task', 'workspace')
ALLOWED = {f'autocode{kind}-v1alpha1.json' for kind in KINDS}
ROOT = Path(__file__).resolve().parent.parent


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--tag', required=True)
    parser.add_argument('--mode', choices=('minor', 'patch'), required=True)
    parser.add_argument('--from-version', default='')
    args = parser.parse_args()
    if not re.fullmatch(r'v\d+\.\d+\.\d+', args.tag):
        parser.error('expected exact release tag')
    minor = args.tag.rsplit('.', 1)[0]
    source = ROOT / 'incoming' / args.tag / 'schemas' / minor
    if not source.is_dir():
        sys.exit('reviewed incoming bundle missing')
    bundle = ROOT / 'incoming' / args.tag
    expected = {f'schemas/{minor}/{name}' for name in ALLOWED | {'provenance.json'}}
    actual = {str(p.relative_to(bundle)) for p in bundle.rglob('*') if p.is_file()}
    if actual != expected or any(p.is_symlink() for p in bundle.rglob('*')):
        sys.exit('bundle differs from fixed schema allowlist')
    provenance = json.loads((source / 'provenance.json').read_text())
    if provenance.get('tag') != args.tag or not re.fullmatch('[0-9a-f]{40}', provenance.get('commit', '')):
        sys.exit('invalid release provenance')
    hashes = {name: hashlib.sha256((source / name).read_bytes()).hexdigest() for name in ALLOWED}
    if provenance.get('sha256') != hashes:
        sys.exit('schema manifest mismatch')
    subprocess.run([sys.executable, str(ROOT / 'scripts/site-check.py'), str(bundle), '--scan-only'], check=True)
    snapshot = ROOT / 'snapshots' / args.tag
    if snapshot.exists():
        sys.exit('immutable release snapshot already exists; use a new corrected product tag')
    content = ROOT / 'content' / minor
    destination = ROOT / 'schemas' / minor
    if args.mode == 'patch':
        if not content.is_dir() or args.from_version:
            parser.error('patch requires existing minor and no --from-version')
        previous_release = json.loads((destination / 'provenance.json').read_text())
        if int(args.tag.rsplit('.', 1)[1]) <= int(previous_release['tag'].rsplit('.', 1)[1]):
            parser.error('patch must advance the published patch version')
    else:
        if not re.fullmatch(r'v\d+\.\d+', args.from_version) or args.from_version == minor:
            parser.error('minor requires a different --from-version')
        previous = ROOT / 'content' / args.from_version
        if content.exists() or not previous.is_dir():
            sys.exit('minor target exists or source documentation missing')
        previous_release = json.loads((ROOT / 'schemas' / args.from_version / 'provenance.json').read_text())
        shutil.copytree(previous, content)
        examples = ROOT / 'public/examples' / args.from_version
        if examples.is_dir():
            shutil.copytree(examples, ROOT / 'public/examples' / minor)
        policy_path = ROOT / 'scripts/reference/non-autocode.json'
        policy = json.loads(policy_path.read_text())
        prefix = f'public/examples/{args.from_version}/'
        for key, classification in list(policy.items()):
            if key.startswith(prefix):
                policy[f'public/examples/{minor}/' + key[len(prefix):]] = classification
        policy_path.write_text(json.dumps(policy, indent=2, sort_keys=True) + '\n')
    for path in content.rglob('*.md'):
        if path.parent.name == 'api':
            continue
        text = path.read_text().replace(previous_release['commit'], provenance['commit'])
        if args.mode == 'minor':
            text = text.replace('/' + args.from_version + '/', '/' + minor + '/')
        # Only change the release attribution, not historical comparisons.
        text = text.replace('Product ' + previous_release['tag'] + ', commit', 'Product ' + args.tag + ', commit')
        text = text.replace('Release **' + previous_release['tag'] + '**', 'Release **' + args.tag + '**')
        path.write_text(text)
    shutil.copytree(bundle, snapshot)
    destination.mkdir(parents=True, exist_ok=True)
    for name in ALLOWED | {'provenance.json'}:
        shutil.copyfile(source / name, destination / name)
    subprocess.run([sys.executable, str(ROOT / 'scripts/reference/reference.py'), 'generate'], check=True)
    subprocess.run([sys.executable, str(ROOT / 'scripts/reference/reference.py'), 'validate'], check=True)
    print('Release imported for review; human-authored pages and examples still require release review.')


if __name__ == '__main__':
    main()
