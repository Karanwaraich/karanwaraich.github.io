"""Refresh public Toronto headlines and Bank of Canada observations on demand."""
import datetime as dt
import email.utils
import html
import json
from pathlib import Path
import urllib.request
import xml.etree.ElementTree as ET

def read(url):
    with urllib.request.urlopen(url, timeout=45) as r:
        return r.read()

def observation(series):
    url = f'https://www.bankofcanada.ca/valet/observations/{series}/json?recent=1'
    row = json.loads(read(url))['observations'][0]
    return dict(date=dt.date.fromisoformat(row['d']).isoformat(), rate=float(row[series]['v']))

def build():
    articles = []
    for item in ET.fromstring(read('https://www.toronto.ca/news/feed/')).findall('./channel/item'):
        url = item.findtext('link','')
        title = html.unescape(item.findtext('title','')).strip()
        if title and url.startswith('https://www.toronto.ca/news/'):
            day = email.utils.parsedate_to_datetime(item.findtext('pubDate')).date()
            articles.append(dict(title=title,url=url,date=day.isoformat()))
    if not articles:
        raise ValueError('Missing Toronto news')
    return dict(articles=sorted(articles,key=lambda a:a['date'],reverse=True),
                prime=observation('V80691311'),policy=observation('V39079'))

if __name__ == '__main__':
    path = Path(__file__).with_name('briefing.json')
    data = build()
    if path.exists():
        old = json.loads(path.read_text())
        if any(data[k]['date']<old[k]['date'] for k in ('policy','prime')) or data['articles'][0]['date']<old['articles'][0]['date']:
            raise ValueError('Outdated source, keeping last snapshot')
    path.write_text(json.dumps(data,indent=2,ensure_ascii=False)+'\n')
    print(len(data['articles']),data['prime'],data['policy'])
