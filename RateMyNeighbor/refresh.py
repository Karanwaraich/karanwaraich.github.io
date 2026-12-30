"""Build the opt-in Toronto map layers. Uses only Python's standard library."""
import csv, datetime, gzip, io, json, pathlib, urllib.request

root = pathlib.Path(__file__).resolve().parent
today = datetime.date.today()
cutoff = today - datetime.timedelta(days=730)
base = 'https://ckan0.cf.opendata.inter.prod-toronto.ca/datastore/dump/'
sources = [('6d0229af-bc54-46de-9c2b-26759b01dd05','APPLICATION_DATE','PERMIT_NUM','WORK'),
           ('8907d8ed-c515-4ce9-b674-9f8c6eefcf0d','DATE_SUBMITTED','APPLICATION#','APPLICATION_TYPE')]

def normalize(label):
    return ' '.join(label.upper().split())

def addresses():
    index = {}
    for digit in range(1,10):
        path = root / 'geo' / f'{digit}.bin'
        with gzip.open(path if path.exists() else path.with_suffix('.gz')) as stream:
            for label, _, lat, lon, *_ in json.load(stream):
                key = normalize(label)
                point = (lat,lon)
                if index.setdefault(key,point) != point:
                    index[key] = None
    return index

def collect(source, index):
    uid, datefield, number, work = source
    rows = []
    with urllib.request.urlopen(base+uid, timeout=150) as response:
        for row in csv.DictReader(io.TextIOWrapper(response, encoding='utf-8-sig')):
            date = row[datefield][:10]
            if not date or not cutoff <= datetime.date.fromisoformat(date) <= today:
                continue
            label = normalize(' '.join(row['STREET_'+key] for key in ('NUM','NAME','TYPE','DIRECTION')))
            point = index.get(label)
            if not point:
                continue
            title = row[work].strip() or row.get('PERMIT_TYPE','').strip()
            rows.append([*point,label,date,row['STATUS'].strip(),row[number].strip(),title])
    rows.sort(key=lambda x:x[3], reverse=True)
    print(uid,len(rows),'mapped')
    return rows

if __name__ == '__main__':
    index = addresses()
    layers = [collect(source,index) for source in sources]
    path = root/'activity.bin'
    old = json.load(gzip.open(path))['layers'] if path.exists() else [[],[]]
    for new,prior in zip(layers,old):
        if len(new)<max(100,len(prior)*0.7) or (prior and new[0][3]<prior[0][3]):
            raise ValueError('Suspicious drop or older feed. Keeping previous snapshot.')
    data = dict(updated=str(today),since=str(cutoff),layers=layers)
    tmp = path.with_suffix('.tmp')
    tmp.write_bytes(gzip.compress(json.dumps(data,separators=(',',':')).encode(),mtime=0))
    tmp.replace(path)
