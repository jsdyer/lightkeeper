import json
import sys
import unittest
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'scripts'))
from history_checks import matched_profiles,validate
from import_history import extract,read_row


class HistoryTests(unittest.TestCase):
    def setUp(self):
        self.data=json.loads((ROOT/'web/history/atlantic.json').read_text())

    def test_reviewed_metadata_and_scan(self):
        validate(self.data)
        manifest=json.loads((ROOT/'scripts/history-sources.json').read_text())
        self.assertEqual(len(manifest),33)
        for source,edition in zip(manifest,self.data['editions']):
            self.assertEqual({k:edition[k] for k in source},source)
        self.assertEqual(self.data['editions'][1]['observations'],13)
        self.assertEqual(self.data['editions'][-1]['skipped']['ambiguous number'],2)

    def test_guard_against_missing_pages_duplicate_assignments_and_unreviewed_values(self):
        row=self.data['lights']['486'][0]
        row['pages'][0]=1
        with self.assertRaises(ValueError):
            validate(self.data,pinned=False)
        row['pages'][0]=None
        row['pages'][-1]=75
        with self.assertRaises(ValueError):
            validate(self.data,pinned=False)
        row['pages'][-1]=None
        row['name']='Unreviewed change'
        with self.assertRaises(ValueError):
            validate(self.data)

    def test_current_profile_requires_last_name_number_unique_and_same_volume(self):
        light=dict(id='atl-507',number='507',name='Sambro')
        self.assertEqual(matched_profiles(self.data,[light]),{'507':light})
        for row in [dict(light,name='Other'),dict(light,id='pac-507'),dict(light,number='501',name='Pennant Harbour')]:
            self.assertEqual(matched_profiles(self.data,[row]),{})
        self.assertFalse(matched_profiles(self.data,[light,dict(light,id='atl-507-b')]))

    def test_layout_rejects_shared_cells_complex_rows_and_duplicate_numbers(self):
        words=[(50,150,65,'507'),(50,158,71,'H3632'),(92,150,115,'Sambro'),
            (245,150,251,'Fl'),(267,150,273,'W'),(285,150,293,'6s'),
            (310,150,322,'42.7'),(346,150,355,'23'),(242,745,277,'01/2026')]
        self.assertEqual(read_row(words,150,724,True),('Sambro','H3632','Fl','W',6,42.7,23))
        self.assertEqual(read_row(words+[(142,158,150,'\uf0bd')],150,724,True),'shared name or symbol')
        self.assertEqual(read_row(words+[(245,158,251,'Oc')],150,724,True),'multi-line signal or measurement')
        kept,dates,skipped=extract([(12,words),(13,words)],'2026-01')
        self.assertEqual(kept,[])
        self.assertEqual(dates['12'],'2026-01')
        self.assertEqual(skipped,{'ambiguous number':2})
        with self.assertRaises(ValueError):
            extract([(12,words[:-1])],'2026-01')
