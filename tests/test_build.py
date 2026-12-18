import json
from pathlib import Path
import shutil
import sys
import tempfile
import unittest
from xml.etree import ElementTree
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from build import ROOT, build, metadata


class BuildTests(unittest.TestCase):
    def setUp(self):
        self.temporary = tempfile.TemporaryDirectory()
        self.addCleanup(self.temporary.cleanup)
        self.root = Path(self.temporary.name)
        shutil.copytree(ROOT / "web", self.root / "web")
        shutil.copyfile(ROOT / "tool.json", self.root / "tool.json")

    def edit(self, **changes):
        tool = json.loads((self.root / "tool.json").read_text())
        tool.update(changes)
        (self.root / "tool.json").write_text(json.dumps(tool))

    def test_build_is_scoped_to_web_and_escapes_metadata(self):
        (self.root / "private.txt").write_text("must not publish")
        self.edit(title='<img src=x onerror="bad()">')
        build(self.root)
        page = (self.root / "dist/index.html").read_text()
        self.assertIn('&lt;img', page)
        self.assertNotIn('<img', page)
        self.assertNotIn('{{', page)
        self.assertIn('href="./style.css"', page)
        self.assertFalse((self.root / "dist/private.txt").exists())
        self.assertTrue((self.root / "dist/.nojekyll").exists())

    def test_catalogue_metadata_matches_the_published_snapshot(self):
        build(self.root)
        output = self.root / "dist"
        status = json.loads((output / "data-status.json").read_text())
        data = json.loads((output / "data/lights.json").read_text())
        self.assertEqual(status["retrieved"], data["retrieved"])
        self.assertEqual(status["lights"], len(data["lights"]))
        page = (output / "index.html").read_text()
        dataset = page.split('id="dataset"', 1)[1].split('</div>', 1)[0]
        self.assertIn('itemprop="creator" itemscope itemtype="https://schema.org/Organization"', dataset)
        self.assertIn('<span itemprop="name">Canadian Coast Guard</span>', dataset)
        self.assertIn(f'itemprop="license" href="{data["licence"]}"', dataset)
        self.assertIn('itemprop="contentUrl" href="./data/lights.json"', dataset)
        urls = [u.text for u in ElementTree.parse(output / "sitemap.xml").findall(".//{*}loc")]
        self.assertIn('https://coolcode.ca/lightkeeper/play/', urls)
        self.assertIn('href="./play/"', page)
        self.assertTrue((output/'play/index.html').is_file())
        self.assertIn('https://coolcode.ca/lightkeeper/navigation-fees/',urls)
        self.assertIn('https://coolcode.ca/lightkeeper/keepers/',urls)
        self.assertIn('https://coolcode.ca/lightkeeper/tap/', urls)
        self.assertIn('href="./tap/"', page)
        self.assertTrue((output/'tap/index.html').is_file())
        self.assertEqual(len(urls), 6+len(data['lights'])+len({r['section'] for r in data['lights']}))
        self.assertEqual(len(set(urls)), len(urls))
        self.assertIn('https://coolcode.ca/lightkeeper/history/',urls)
        self.assertIn('href="./history/"',page)
        self.assertIn('href="../../history/#ll=486"',(output/'records/atl-486/index.html').read_text())
        links = json.loads((output/'history/profiles.json').read_text())
        self.assertEqual(links['486'],'atl-486')
        self.assertNotIn('110',links)
        for target in links.values():
            self.assertTrue((output/'records'/target/'index.html').is_file())
        # These are the published examples illustrated in the keeper guide.
        lights = {light['id']: light for light in data['lights']}
        self.assertEqual(lights['pac-180']['durations'], [0.1, 4.9])
        self.assertEqual(lights['atl-487']['durations'], [1.5, 3.5])
        guide = (output/'keepers/index.html').read_text()
        for key in ('pac-180', 'pac-178', 'atl-487', 'atl-486'):
            self.assertIn(f'../records/{key}/', guide)
            self.assertTrue((output/'records'/key/'index.html').is_file())
        sample = (output/'records/atl-487/index.html').read_text()
        self.assertIn('https://coolcode.ca/lightkeeper/records/atl-487/', sample)
        self.assertIn('Lit 1.5 s · Dark 3.5 s', sample)
        self.assertIn('atl327-en.php', sample)
        self.assertIn('English Bay incident record', (output/'records/pac-387-d-2/index.html').read_text())

    def test_undated_import_stays_undated(self):
        source = self.root / "web/data/lights.json"
        data = json.loads(source.read_text())
        data["retrieved"] = None
        source.write_text(json.dumps(data))
        build(self.root)
        self.assertIn("Retrieval date unrecorded", (self.root / "dist/data-date.svg").read_text())

    def test_url_matches_tool_id(self):
        self.edit(url="/different/")
        with self.assertRaises(ValueError): metadata(self.root)

    def test_browser_access_is_explicit(self):
        self.edit(access="install")
        with self.assertRaisesRegex(ValueError, "immediately usable"):
            metadata(self.root)

    def test_failed_build_keeps_existing_output(self):
        build(self.root)
        existing = (self.root / "dist/index.html").read_bytes()
        self.edit(source="javascript:bad()")
        with self.assertRaises(ValueError): build(self.root)
        self.assertEqual((self.root / "dist/index.html").read_bytes(), existing)


if __name__ == "__main__": unittest.main()
