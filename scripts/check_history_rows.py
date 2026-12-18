"""Optional independent audit of monthly page, list number and signal using Poppler."""
import argparse
from collections import defaultdict
from hashlib import sha256
import json
from pathlib import Path
import re
import subprocess

from history_checks import validate
from import_history import OUT


def audit(folder):
    archive=json.loads(OUT.read_text())
    validate(archive)
    count=0
    for i,edition in enumerate(archive['editions']):
        if edition['kind']!='monthly':
            continue
        source=folder / edition['url'].split('/')[-1]
        if sha256(source.read_bytes()).hexdigest()!=edition['sha256']:
            raise ValueError(f"Edition mismatch for {edition['issue']}")
        text=subprocess.check_output(['pdftotext','-layout','-enc','UTF-8',str(source),'-']).decode()
        lines=defaultdict(list)
        for p,body in enumerate(text.split('\f'),1):
            # An LL can equal the year printed in a footer. Keep all candidates.
            for match in re.finditer(r'^ {0,7}(\d+(?:\.\d+)?) +(.+)$',body,re.M):
                lines[(p,match[1])].append(re.sub(r'\s','',match[2]))
        for number,variants in archive['lights'].items():
            for value in variants:
                page=value['pages'][i]
                if page is None:
                    continue
                code=value['rhythm']+value['colour']+str(value['period'] or '')
                if not any(code in line for line in lines[page,number]):
                    raise ValueError(f"{edition['issue']} p. {page} LL {number} needs review")
                count+=1
    return count


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('folder',type=Path)
    print(audit(parser.parse_args().folder),'monthly row signals found on their source pages')
