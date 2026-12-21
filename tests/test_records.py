import json
from pathlib import Path
import sys
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts'))
from light_ids import assign_ids
from records import Neighbours, distance, interpretation, key, strip, section_chart, signal_id, profile


class LightRecords(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.rows = json.loads((Path(__file__).resolve().parents[1] / 'web/data/lights.json').read_text())['lights']

    def test_namesakes_use_area_or_number_and_link_each_other_once(self):
        # Include two lights in the same section, one in another section and
        # one already linked in the list of nearest matches.
        coast = dict(volume='Atlantic', area='Inlet & Bay', url='https://example.org/a', correction='10/2026')
        sections = {'a':coast, 'b':dict(coast, area='South Coast')}
        peers = [dict(self.rows[0], name='Point <A>', section=code, id=f'atl-{i}', number=str(i))
                 for i,code in enumerate(('a','a','b','a'),1)]
        light, near, far, match = peers
        result = profile(light, sections, None, [(0.7,near)], [(1.3,match)], 4, 4, namesakes=peers)
        self.assertIn('<h1>Point &lt;A&gt; · LL 1</h1>',result)
        self.assertIn('<title>Point &lt;A&gt; · LL 1 · Inlet &amp; Bay',result)
        self.assertNotIn('href="../atl-1/"',result)
        for peer in peers[1:]:
            self.assertEqual(result.count(f'href="../{key(peer)}/"'),1)
        self.assertIn('LL 3 · South Coast</a>',result)
        result = profile(far, sections, None, [], [], 1, 1, namesakes=peers)
        self.assertIn('<h1>Point &lt;A&gt; · South Coast</h1>',result)
        self.assertIn('LL 1 · Inlet &amp; Bay</a>',result)

    def test_timing_strip_requires_a_full_measured_cycle(self):
        self.assertIn('flex:4', strip(dict(period=5, durations=[1,4])))
        for times in (None, [2,2], [1,1,3], [0,5]):
            self.assertEqual(strip(dict(period=5, durations=times)), '')

    def test_chart_links_the_actual_members_and_uses_the_whole_section(self):
        a, b, c = self.rows[:3]
        html = section_chart({'Fl W 4s':[a,b], 'F R':[c]}, 3)
        self.assertIn('66.6667%', html)
        self.assertIn('2 of 3', html)
        group = html.split(signal_id('Fl W 4s'))[1].split('</details>')[0]
        for row in (a,b):
            self.assertIn('../'+key(row)+'/', group)
        self.assertNotIn('../'+key(c)+'/', group)

    def test_sorted_latitude_search_matches_brute_force(self):
        tree = Neighbours(self.rows)
        for q in self.rows[::810]:
            expected = sorted((distance(q,r),r['id']) for r in self.rows if r['id']!=q['id'])[:3]
            self.assertEqual([(d,r['id']) for d,r in tree.closest(q,3)], expected)

    def test_duplicate_list_number_can_appear_and_disappear_without_moving_profiles(self):
        one = [{'id':'atl-110','number':'110','name':'Original'}]
        two = [dict(one[0]), dict(one[0],name='Additional buoy')]
        assign_ids(two, one)
        self.assertEqual(two[0]['id'], 'atl-110')
        other = two[1]['id']
        self.assertNotEqual(other, 'atl-110')
        survivor = [dict(two[1], id='atl-110')]
        assign_ids(survivor, two)
        self.assertEqual(survivor[0]['id'], other)

    def test_stable_ids_and_compound_signal_interpretation(self):
        self.assertEqual(len({key(r) for r in self.rows}),len(self.rows))
        self.assertEqual(key({'id':'pac-387.2'}),'pac-387-d-2')
        syntax = {'rhythm':'Q(6) + LFl','colour':'W','period':15}
        self.assertIn('Six quick white flashes followed by a long flash',interpretation(syntax))
        self.assertIn('colour indications',interpretation({**syntax,'colour':'R G'}))
