import copy
import importlib.util
import io
from pathlib import Path
import stat
import tempfile
import unittest
from unittest.mock import patch
import zipfile

spec = importlib.util.spec_from_file_location('promotion', Path(__file__).with_name('promote-site.py'))
promotion = importlib.util.module_from_spec(spec)
spec.loader.exec_module(promotion)


class PromotionTests(unittest.TestCase):
    def test_only_merged_same_repository_main_pr(self):
        pr = {'merged_at': 'now', 'base': {'ref': 'main', 'repo': {'full_name': 'org/docs'}},
              'head': {'repo': {'full_name': 'org/docs'}}}
        self.assertTrue(promotion.eligible_pr(pr, 'org/docs'))
        for section, key, value in [('head', 'repo', None), ('head', 'repo', {'full_name': 'fork/docs'}),
                                    ('base', 'ref', 'release'), ('base', 'repo', {'full_name': 'other/docs'})]:
            changed = copy.deepcopy(pr)
            changed[section][key] = value
            self.assertFalse(promotion.eligible_pr(changed, 'org/docs'))
        pr['merged_at'] = None
        self.assertFalse(promotion.eligible_pr(pr, 'org/docs'))

    def test_archive_rejects_escape_links_duplicates_and_special_files(self):
        for name, mode, duplicate in [('../escape', 0, False), ('/out/escape', 0, False),
                                     ('out/../escape', 0, False), ('out\\escape', 0, False),
                                     ('scripts/run', 0, False), ('out/link', stat.S_IFLNK, False),
                                     ('out/pipe', stat.S_IFIFO, False), ('out/a', 0, True)]:
            with self.subTest(name=name), tempfile.TemporaryDirectory() as directory:
                data = io.BytesIO()
                with zipfile.ZipFile(data, 'w') as archive:
                    item = zipfile.ZipInfo(name)
                    item.external_attr = mode << 16
                    archive.writestr(item, 'bad')
                    if duplicate:
                        archive.writestr(name, 'duplicate')
                with self.assertRaises(ValueError):
                    promotion.unpack(data.getvalue(), Path(directory))
                self.assertEqual(list(Path(directory).iterdir()), [])

    def test_archive_preserves_hidden_site_files(self):
        data = io.BytesIO()
        with zipfile.ZipFile(data, 'w') as archive:
            archive.writestr('provenance.json', '{}')
            archive.writestr('out/.nojekyll', '')
            archive.writestr('out/index.html', 'site')
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            promotion.unpack(data.getvalue(), root)
            self.assertTrue((root / 'out/.nojekyll').is_file())
            self.assertEqual((root / 'out/index.html').read_text(), 'site')

    def test_checkout_tree_head_and_attempt_must_match(self):
        from unittest.mock import Mock
        head, tree, checkout = 'a' * 40, 'b' * 40, 'c' * 40
        manifest = {'repository': 'org/docs', 'head': head, 'tree': tree,
                    'checkout': checkout, 'run': '12', 'attempt': '2'}
        api = Mock()
        api.get.return_value = {'tree': {'sha': tree}, 'parents': [{'sha': head}]}
        promotion.verify_provenance(manifest, 'org/docs', head, tree, 12, 2, api)
        for key, value in [('head', 'd' * 40), ('tree', 'd' * 40), ('attempt', '1'),
                           ('repository', 'fork/docs'), ('checkout', '../escape')]:
            with self.subTest(key=key), self.assertRaises(ValueError):
                promotion.verify_provenance(dict(manifest, **{key: value}), 'org/docs', head, tree, 12, 2, api)
        for commit in [{'tree': {'sha': 'd' * 40}, 'parents': [{'sha': head}]},
                       {'tree': {'sha': tree}, 'parents': [{'sha': 'd' * 40}]}]:
            api.get.return_value = commit
            with self.assertRaises(ValueError):
                promotion.verify_provenance(manifest, 'org/docs', head, tree, 12, 2, api)

    def test_latest_failed_attempt_is_not_replaced_by_older_success(self):
        repo = 'org/docs'
        pr = {'number': 1, 'merged_at': 'now', 'merge_commit_sha': 'b' * 40,
              'base': {'ref': 'main', 'repo': {'full_name': repo}},
              'head': {'sha': 'a' * 40, 'ref': 'topic', 'repo': {'full_name': repo}}}
        successful = {'id': 1, 'path': promotion.WORKFLOW, 'event': 'pull_request',
                      'repository': {'full_name': repo}, 'head_repository': {'full_name': repo},
                      'head_sha': 'a' * 40, 'status': 'completed', 'conclusion': 'success',
                      'head_branch': 'topic', 'pull_requests': [], 'run_attempt': 1}
        failed = dict(successful, id=2, conclusion='failure', run_attempt=2)

        class API:
            def __init__(self):
                self.repo = repo

            def listing(self, path, key=None):
                if '/pulls' in path:
                    return [pr]
                if '/runs?' in path:
                    return [failed, successful]
                raise AssertionError('Must not inspect older success or artifacts')

        with patch.object(promotion, 'git', return_value='b' * 40):
            self.assertFalse(promotion.promote(API()))


if __name__ == '__main__':
    unittest.main()
