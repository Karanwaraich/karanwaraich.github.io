"""Convert Toronto's expanded calendar to dated, mappable event listings."""
import datetime as dt
import json
from pathlib import Path
import urllib.request
from urllib.parse import urlsplit
from zoneinfo import ZoneInfo

URL = 'https://ckan0.cf.opendata.inter.prod-toronto.ca/dataset/9201059e-43ed-4369-885e-0b867652feac/resource/8900fdb2-7f6c-4f50-8581-b463311ff05d/download/file.json'
today = dt.datetime.now(ZoneInfo('America/Toronto')).date().isoformat()

def records(stream):
    # Stream the large value array without expanding duplicate schedules in RAM.
    decoder = json.JSONDecoder()
    buf = stream.read(65536).split('[', 1)[1]
    while True:
        buf = buf.lstrip(' \r\n\t,')
        if buf.startswith(']'):
            return
        try:
            item, end = decoder.raw_decode(buf)
        except json.JSONDecodeError:
            more = stream.read(65536)
            if not more or len(buf)>16000000:
                raise ValueError('Invalid or incomplete events feed')
            buf += more
            continue
        yield item
        buf = buf[end:]

def build(stream):
    entries = {}
    for event in records(stream):
        date = event['calendar_date_group']
        if not date or date < today or event['event_status']!='Approved':
            continue
        dt.date.fromisoformat(date)
        locations = event['event_locations'] or []
        for loc in locations:
            address = loc.get('location_address') or ''
            name = loc.get('location_name') or ''
            if len(locations)>1 and not any(date==dt.datetime.fromtimestamp(d['date']/1000,ZoneInfo('America/Toronto')).date().isoformat() and any(address and address in place for place in d['locations']) for d in event['event_dates']):
                continue
            try:
                gps = json.loads(loc['location_gps'])[0]
                lat,lon = float(gps['gps_lat']),float(gps['gps_lng'])
                link = (event['event_website'] or '').strip()
                if urlsplit(link).scheme not in ('http','https') or not urlsplit(link).hostname:
                    link = ''
            except (TypeError,ValueError,IndexError,KeyError):
                continue
            if not (43.57<lat<43.86 and -79.65<lon<-79.10):
                continue
            key = (event['submission_id'] or event['id'],lat,lon)
            item = entries.setdefault(key,dict(title=event['event_name'],venue=name,address=address,
                lat=lat,lon=lon,free=event['free_event']=='Yes',link=link,dates=set()))
            item['dates'].add(date)
    for item in entries.values():
        item['dates']=sorted(item['dates'])
    return sorted(entries.values(),key=lambda e:(e['dates'][0],e['title']))

if __name__=='__main__':
    import io
    with urllib.request.urlopen(URL,timeout=180) as response:
        events=build(io.TextIOWrapper(response,encoding='utf-8-sig'))
    print(len(events),'event locations')
    path=Path(__file__).with_name('events.json')
    if not events or (path.exists() and len(events)<sum(e['dates'][-1]>=today for e in json.loads(path.read_text())['events'])*0.5):
        raise ValueError('Unexpected loss of event listings')
    tmp=path.with_suffix('.tmp')
    tmp.write_text(json.dumps(dict(updated=today,events=events),ensure_ascii=False,separators=(',',':')))
    tmp.replace(path)
