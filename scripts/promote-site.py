#!/usr/bin/env python3
"""Reuse only a validated same-repository PR export with an identical checkout tree."""
import hashlib
import io
import json
import os
from pathlib import Path, PurePosixPath
import shutil
import stat
import subprocess
import sys
import tempfile
import urllib.error
import urllib.request
import zipfile
import zlib

WORKFLOW = '.github/workflows/pages.yml'
LIMIT = 256 * 1024 * 1024


def git(*args):
    return subprocess.check_output(['git', *args], text=True).strip()


def unpack(data, destination):
    """Validate the entire archive before writing anything, never using extractall."""
    with zipfile.ZipFile(io.BytesIO(data)) as archive:
        names = set()
        size = 0
        for item in archive.infolist():
            path = PurePosixPath(item.filename)
            mode = item.external_attr >> 16
            if (not path.parts or item.flag_bits & 1 or path.is_absolute() or '..' in path.parts or '\\' in item.filename
                    or str(path) != item.filename.rstrip('/') or path.parts[0] not in ('out', 'provenance.json')
                    or (path.parts[0] == 'provenance.json' and len(path.parts) != 1)
                    or stat.S_ISLNK(mode) or (stat.S_IFMT(mode) not in (0, stat.S_IFREG, stat.S_IFDIR))
                    or item.filename.rstrip('/') in names):
                raise ValueError('Unsafe artifact member')
            names.add(item.filename.rstrip('/'))
            size += item.file_size
            if size > LIMIT or len(names) > 20000:
                raise ValueError('Artifact exceeds extraction limits')
        for item in archive.infolist():
            target = destination / item.filename
            if item.is_dir():
                target.mkdir(parents=True, exist_ok=True)
            else:
                target.parent.mkdir(parents=True, exist_ok=True)
                with archive.open(item) as source, target.open('xb') as output:
                    shutil.copyfileobj(source, output)


class API:
    def __init__(self):
        self.repo = os.environ['GITHUB_REPOSITORY']
        self.base = 'https://api.github.com/repos/' + self.repo

    def get(self, path):
        request = urllib.request.Request(self.base + path, headers={
            'Authorization': 'Bearer ' + os.environ['GH_TOKEN'],
            'Accept': 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28'})
        with urllib.request.urlopen(request, timeout=30) as response:
            return json.load(response)

    def listing(self, path, key=None):
        result = []
        for page in range(1, 11):
            data = self.get(path + ('&' if '?' in path else '?') + f'per_page=100&page={page}')
            items = data[key] if key else data
            result.extend(items)
            if len(items) < 100:
                return result
        raise ValueError('Pagination limit exceeded')


def eligible_pr(pr, repo):
    return (pr['merged_at'] is not None and pr['base']['ref'] == 'main'
            and pr['base']['repo']['full_name'] == repo
            and pr['head']['repo'] is not None and pr['head']['repo']['full_name'] == repo)


def verify_provenance(provenance, repo, head, tree, run, attempt, api):
    if not isinstance(provenance, dict) or provenance != {'repository': repo, 'head': head, 'tree': tree,
                      'checkout': provenance.get('checkout'), 'run': str(run), 'attempt': str(attempt)}:
        raise ValueError('Artifact provenance mismatch')
    checkout = provenance['checkout']
    if not isinstance(checkout, str) or len(checkout) != 40 or any(c not in '0123456789abcdef' for c in checkout):
        raise ValueError('Invalid checkout SHA')
    commit = api.get('/git/commits/' + checkout)
    if commit['tree']['sha'] != tree or (checkout != head and head not in [p['sha'] for p in commit['parents']]):
        raise ValueError('Checkout tree or PR head mismatch')


def promote(api):
    sha, tree = git('rev-parse', 'HEAD'), git('rev-parse', 'HEAD^{tree}')
    for pr in api.listing(f'/commits/{sha}/pulls'):
        if not eligible_pr(pr, api.repo) or pr['merge_commit_sha'] != sha:
            continue
        head = pr['head']['sha']
        runs = api.listing(f'/actions/workflows/pages.yml/runs?event=pull_request&head_sha={head}', 'workflow_runs')
        if not runs:
            continue
        run = max(runs, key=lambda value: value['id'])
        if not (run['path'] == WORKFLOW and run['event'] == 'pull_request'
                and run['repository']['full_name'] == api.repo
                and run['head_repository']['full_name'] == api.repo and run['head_sha'] == head
                and run['status'] == 'completed' and run['conclusion'] == 'success'
                and run['head_branch'] == pr['head']['ref']):
            continue
        attempt = run['run_attempt']
        jobs = api.listing(f"/actions/runs/{run['id']}/attempts/{attempt}/jobs", 'jobs')
        checks = [j for j in jobs if j['name'] == 'check']
        if len(checks) != 1 or not (checks[0]['head_sha'] == head and checks[0]['status'] == 'completed'
                                    and checks[0]['conclusion'] == 'success' and checks[0]['run_attempt'] == attempt):
            continue
        artifacts = api.listing(f"/actions/runs/{run['id']}/artifacts", 'artifacts')
        artifacts = [a for a in artifacts if a['name'] == f"validated-site-{run['id']}-{attempt}" and not a['expired']]
        if len(artifacts) != 1:
            continue
        artifact = artifacts[0]
        # Never forward the API token to the signed artifact storage URL.
        class NoRedirect(urllib.request.HTTPRedirectHandler):
            def redirect_request(self, *args):
                return None
        request = urllib.request.Request(api.base + f"/actions/artifacts/{artifact['id']}/zip",
                                        headers={'Authorization': 'Bearer ' + os.environ['GH_TOKEN']})
        try:
            urllib.request.build_opener(NoRedirect).open(request, timeout=30)
            raise ValueError('Expected signed artifact redirect')
        except urllib.error.HTTPError as error:
            if error.code != 302:
                raise
            location = error.headers['Location']
        if not location.startswith('https://'):
            raise ValueError('Insecure artifact URL')
        with urllib.request.urlopen(location, timeout=60) as response:
            data = response.read(LIMIT + 1)
        if len(data) > LIMIT or artifact.get('digest') != 'sha256:' + hashlib.sha256(data).hexdigest():
            raise ValueError('Artifact digest mismatch')
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            unpack(data, root)
            provenance = json.loads((root / 'provenance.json').read_text())
            verify_provenance(provenance, api.repo, head, tree, run['id'], attempt, api)
            shutil.move(str(root / 'out'), 'out')
        print(f"Promoted checked export from PR {pr['number']}, run {run['id']} attempt {attempt}")
        return True
    return False


def main():
    if sys.argv[1:] == ['record']:
        root = Path('.validated-site')
        root.mkdir(exist_ok=True)
        Path('out').rename(root / 'out')
        event = json.loads(Path(os.environ['GITHUB_EVENT_PATH']).read_text())
        (root / 'provenance.json').write_text(json.dumps({
            'repository': os.environ['GITHUB_REPOSITORY'], 'head': event['pull_request']['head']['sha'],
            'tree': git('rev-parse', 'HEAD^{tree}'), 'checkout': git('rev-parse', 'HEAD'),
            'run': os.environ['GITHUB_RUN_ID'], 'attempt': os.environ['GITHUB_RUN_ATTEMPT']}))
    else:
        reused = False
        try:
            reused = promote(API())
        except (OSError, ValueError, KeyError, TypeError, EOFError, NotImplementedError,
                subprocess.CalledProcessError, zipfile.BadZipFile, zlib.error):
            print('Validated artifact unavailable or rejected; building fresh.')
        with open(os.environ['GITHUB_OUTPUT'], 'a') as output:
            output.write(f'reused={str(reused).lower()}\n')


if __name__ == '__main__':
    main()
