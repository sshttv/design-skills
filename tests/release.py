"""Exercise the private-to-public boundary with synthetic metadata only."""
from pathlib import Path
import json
import re
import sys
import tempfile
import shutil
import unittest

sys.path.insert(0,str(Path(__file__).resolve().parents[1] / "tools"))
import optical_release as release


class ReleaseTests(unittest.TestCase):
    def setUp(self):
        self.old = json.loads((release.ROOT/release.MANIFESTS[0]).read_text())['version']
        major, minor, patch = release.numbers(self.old)
        self.next = f'{major}.{minor+1}.0'
        self.meta = {'Skill name': release.NAME,'Author':'Mine','Status':'Active','Visibility':'Public',
                     'Version': self.next,'Release':self.next.removesuffix('.0')}
        guide = (release.ROOT/release.DOC).read_text()
        code = (release.ROOT/release.JS).read_text()
        # On a candidate branch the manifests still carry the last public version.
        actual = re.search(r'^  version: "([^"]+)"$', guide, re.M)[1]
        release.validate(guide.encode(), code.encode(), actual)
        self.guide = guide.replace(actual, self.next)
        self.code = code.replace(actual, self.next)
        self.doc = {'id':'fake','markdown': f'"version":"{self.next}"\n```javascript\n'+self.code+'```\n'}

    def test_opt_in(self):
        self.assertEqual(release.request(self.meta,self.old), self.next)
        for k,v in [('Author','Third-party'),('Author',None),('Skill name','private'),
                    ('Visibility','Private'),('Visibility',''),('Visibility',None),('Visibility','public'),
                    ('Release',''),('Release',self.old),('Status','Archive'),('Status','Waiting Build')]:
            with self.subTest(k=k,v=v):
                self.assertIsNone(release.request(dict(self.meta, **{k:v}),self.old))
        self.assertIsNone(release.request(self.meta,self.next))
        self.assertIsNone(release.request({k:v for k,v in self.meta.items() if k!='Visibility'},self.old))
        self.assertIsNone(release.request({k:v for k,v in self.meta.items() if k!='Release'},self.old))
        self.assertIsNone(release.request(dict(self.meta,Version=self.old,Release=self.old),self.next))
        for invalid in ['1.0.1.0', '1.8-beta', 'v1.8', '1.07', '1.8/../../x', '1.8\n1.9']:
            with self.assertRaises(ValueError):
                release.semver(invalid)

    def test_source(self):
        self.assertEqual(release.extract(self.doc,'fake',self.next), self.code.encode())
        for bad in [dict(self.doc,id='other'), dict(self.doc,files=[{}]),
                    dict(self.doc,markdown=self.doc['markdown'][:-5]),
                    dict(self.doc,markdown=self.doc['markdown']*2),
                    dict(self.doc,markdown=self.doc['markdown'].replace(self.next,self.old))]:
            with self.assertRaises(ValueError):
                release.extract(bad,'fake',self.next)

    def test_private_data(self):
        for detail in ['user://private', 'notion_page_id: fake', '/Users/private', 'a@example.com',
                       'https://app.notion.com/p/private',chr(0x042F),'ghp_'+'0'*30]:
            with self.assertRaises(ValueError):
                release.validate((self.guide+detail).encode(),self.code.encode(),self.next)

    def test_package(self):
        with tempfile.TemporaryDirectory() as d:
            target = Path(d)
            for file in (*release.MANIFESTS, *release.READMES, release.DOC, release.JS):
                (target/file).parent.mkdir(parents=True, exist_ok=True)
                shutil.copyfile(release.ROOT/file,target/file)
            (target/release.ARCHIVE).parent.mkdir()
            (target/release.DOC).write_text(self.guide)
            (target/release.JS).write_text(self.code)
            (target/release.SKILL/'private.txt').write_text('Do not distribute.')
            catalog, guide = [target / p for p in release.READMES]
            unrelated = f"[Other](https://github.com/sshttv/design-skills/raw/refs/tags/other-v{self.old}/downloads/other.zip)"
            catalog.write_text(catalog.read_text() + "\n" + unrelated + "\n")
            original = guide.read_text()
            history = original.split("## Changelog\n", 1)[1]
            guide.write_text(original.replace("Download Optical Gradients", "Broken link"))
            with self.assertRaisesRegex(ValueError, "pinned download"):
                release.assemble(target, self.next)
            self.assertIn(f"Download Optical Gradients {self.old}]", catalog.read_text())
            guide.write_text(original)
            digest = release.assemble(target,self.next)
            self.assertEqual(release.assemble(target,self.next),digest)
            for page in (guide, catalog):
                text = page.read_text()
                self.assertIn(f"Download Optical Gradients {self.next}]", text)
                self.assertIn(f"optical-gradients-v{self.next}/downloads/optical-gradients.zip", text)
                self.assertNotIn(f"/raw/refs/tags/optical-gradients-v{self.old}/", text)
            self.assertIn(f"optical-gradients-v{self.next}/examples/", guide.read_text())
            self.assertEqual(guide.read_text().split("## Changelog\n", 1)[1], history)
            self.assertIn(unrelated, catalog.read_text())
            for p in release.MANIFESTS:
                self.assertEqual(json.loads((target/p).read_text())['version'],self.next)
            with release.ZipFile(target/release.ARCHIVE) as z:
                self.assertEqual(z.namelist(),['optical-gradients/SKILL.md','optical-gradients/scripts/map.cjs'])
                self.assertEqual(z.read(z.namelist()[1]), self.code.encode())


if __name__ == '__main__':
    unittest.main()
