"""Refresh Toronto Police Service neighbourhood aggregates. No incident locations."""
import json, urllib.request, urllib.parse
from datetime import datetime
from zoneinfo import ZoneInfo
from pathlib import Path

root=Path(__file__).parent
base='https://services.arcgis.com/S9th0jAJ7bqgIRjw/arcgis/rest/services/'
def fetch(service,**kwargs):
    url=base+service+'/FeatureServer/0/query?'+urllib.parse.urlencode(dict(where='1=1',returnGeometry='false',f='json',**kwargs))
    with urllib.request.urlopen(url,timeout=90) as r:
        data=json.load(r)
    if data.get('exceededTransferLimit'):
        raise ValueError('Incomplete TPS snapshot')
    return [row['attributes'] for row in data['features']]

def day(ms):
    return datetime.fromtimestamp(ms/1000,ZoneInfo('America/Toronto')).date().isoformat()

pop=fetch('Neighbourhood_Crime_Rates_Open_Data',outFields='*')
key=max(k for k in pop[0] if k.startswith('POPULATION_') and k[-4:].isdigit() and all(r.get(k,0) for r in pop))
names={r['HOOD_ID']:r['AREA_NAME'] for r in pop}
areas={r['AREA_NAME']:{'population':r[key],'counts':{}} for r in pop}
assert set(areas)==set(json.loads((root/'areas.json').read_text()))
stats=[dict(statisticType=t,onStatisticField=f,outStatisticFieldName=n) for t,f,n in [('sum','COUNT_','num'),('max','REPORT_DATE_AGOL','latest'),('min','REPORT_DATE_AGOL','earliest')]]
rows=fetch('YTD_CRIME_WM',groupByFieldsForStatistics='HOOD_158,CRIME_TYPE',outStatistics=json.dumps(stats))
for row in rows:
    hood=row['HOOD_158']
    if hood and hood.isdigit() and int(hood) in names:
        areas[names[int(hood)]]['counts'][row['CRIME_TYPE']]=row['num']
data=dict(start=day(min(r['earliest'] for r in rows)),end=day(max(r['latest'] for r in rows)),year=key[-4:],areas=areas)
path=root/'safety.json'
if path.exists() and data['end']<json.loads(path.read_text())['end']:
    raise ValueError('Older TPS data')
assert data['start'][:4]==data['end'][:4] and any(v['counts'].get('Auto Theft') for v in areas.values())
path.write_text(json.dumps(data,sort_keys=True,separators=(',',':')))
print(data['start'],data['end'],key,len(areas))
