"""Flag changes for editorial review without blocking unrelated light updates."""
from urllib.request import urlopen
from html import unescape
import re

URL = 'https://www.canada.ca/en/canadian-coast-guard/services/navigation/marine-service-fees/marine-navigation-services-fees.html'
EXPECTED = ['December 31, 2026', '$369.54', '$615.90', '$1,847.71', '$788.35', '$0.031',
            '$11.69', '3 arrivals per 30-day period', '12 times per year']

if __name__ == '__main__':
    try:
        with urlopen(URL, timeout=30) as response:
            text = ' '.join(unescape(re.sub('<[^>]+>', ' ', response.read().decode())).split())
        missing = [part for part in EXPECTED if part not in text]
        if missing:
            print('::warning::Review Coast Guard fees. Missing terms', missing)
        else:
            print('Selected Coast Guard amounts and terms still match.')
    except (OSError, ValueError) as error:
        print('::warning::Could not compare Coast Guard navigation fees', error)
