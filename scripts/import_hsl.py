"""Build the dated Luonto schedule from HSL GTFS. Python 3.10+, no packages."""
from collections import defaultdict
from datetime import date, timedelta
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.request import urlretrieve
from zipfile import ZipFile
import csv, io, json, sys

URL = "https://infopalvelut.storage.hsldev.com/gtfs/hsl.zip"
OUTPUT = Path(__file__).resolve().parents[1] / "public" / "hsl.js"
# a Aalto, h Helsinki, e Espoo, t Tikkurila, l Leppävaara, i Itäkeskus.
# Limit each line to pairs that are useful on these corridors.
PAIRS = {"245":["eg","ep"],"245A":["eg","ep"],"736":["tk"],
         "831":["ib"],"831K":["ib"],"15":["al"],
         **{r:["ah","ai","hi"] for r in ("M1","M2")},
         **{r:["he","le"] for r in ("U","L","E","Y")},
         **{r:["ht"] for r in ("I","K","R","P","T","Z")}}
NODES = {
 "Aalto-yliopisto":"a","Aalto-yliopisto (M)":"a","Espoo":"e","Espoon asema":"e",
 "Leppävaara":"l","Leppävaaran asema":"l","Itäkeskus":"i","Itäkeskus (M)":"i",
 "Tikkurila":"t","Tikkurilan matkak.":"t","Tikkurilan matkakesk":"t",
 "Rautatientori":"h","Helsinki":"h","Haltia":"g","Haukkalammentie":"p",
 "Kalkkiuunintie":"k","Landbo":"b"}
def minutes(s):
    h,m,sec=map(int,s.split(":"))
    return h*60+m+sec/60

def build(z):
    def rows(name):
        return csv.DictReader(io.TextIOWrapper(z.open(name+".txt"),encoding="utf-8-sig"))
    info = next(rows("feed_info"))
    first, last = [date.fromisoformat(info["feed_"+k+"_date"][:4]+"-"+info["feed_"+k+"_date"][4:6]+"-"+info["feed_"+k+"_date"][6:]) for k in ("start","end")]
    dates = [first+timedelta(days=i) for i in range((last-first).days+1)]
    week = "monday tuesday wednesday thursday friday saturday sunday".split()
    lines = {r["route_id"]:r["route_short_name"] for r in rows("routes") if r["route_short_name"] in PAIRS}
    ids = {r["trip_id"]:(r["route_id"],int(r["direction_id"]),r["service_id"]) for r in rows("trips") if r["route_id"] in lines}
    services = {v[2] for v in ids.values()}
    runs = defaultdict(set)
    for r in rows("calendar"):
        if r["service_id"] in services:
            for i,d in enumerate(dates):
                if r[week[d.weekday()]]=="1" and r["start_date"]<=d.strftime("%Y%m%d")<=r["end_date"]:
                    runs[r["service_id"]].add(i)
    for r in rows("calendar_dates"):
        if r["service_id"] in services:
            days=runs[r["service_id"]]
            (days.add if r["exception_type"]=="1" else days.discard)((date.fromisoformat(r["date"][:4]+"-"+r["date"][4:6]+"-"+r["date"][6:])-first).days)
    stops = {r["stop_id"]:r for r in rows("stops") if r["stop_name"] in NODES}
    # Stream the large table, retaining only the selected stations and first departures.
    raw = z.open("stop_times.txt")
    header = next(csv.reader([next(raw).decode("utf-8-sig")]))
    assert header[:5] == ["trip_id","arrival_time","departure_time","stop_id","stop_sequence"]
    stop_ids = {s.encode() for s in stops}
    trip_ids = {s.encode() for s in ids}
    starts, calls = {},defaultdict(list)
    for row in raw:
        if row.partition(b",")[0] not in trip_ids: continue
        prefix = row.split(b",",5)
        key = prefix[0].decode()
        if prefix[4]==b"1": starts[key]=int(minutes(prefix[2].decode()))
        if prefix[3] not in stop_ids: continue
        v = dict(zip(header,next(csv.reader([row.decode()]))))
        s = v["stop_id"]
        calls[key].append((int(v["stop_sequence"]),NODES[stops[s]["stop_name"]],s,
                           int(minutes(v["departure_time"])),int(-(-minutes(v["arrival_time"])//1)),
                           v["pickup_type"]=="1",v["drop_off_type"]=="1"))
    arcs=defaultdict(set)
    for trip,seq in calls.items():
        route,direction,service = ids[trip]
        line = lines[route]
        if trip not in starts or not runs[service]: continue
        seq.sort()
        for i,(_,a,sa,dep,_,blocked,_) in enumerate(seq):
            if blocked or dep<300 or dep>1330: continue
            for _,b,sb,_,arr,_,closed in seq[i+1:]:
                if closed or (a+b not in PAIRS[line] and b+a not in PAIRS[line]): continue
                # Ignore the long airport loop and duplicate stops at the Landbo terminus.
                if a+b in ("th","ht") and arr-dep>32: continue
                if (a=="b" and sa!="1602203") or (b=="b" and sb!="1602203"): continue
                if not dep<arr<=1439: continue
                arcs[a+b,dep,arr,route,direction,starts[trip],int(sa),int(sb)].update(runs[service])
    patterns,board,codes = {},defaultdict(list),{}
    for (ab,*leg),days in sorted(arcs.items()):
        mask="".join("1" if i in days else "0" for i in range(len(dates)))
        if "1" not in mask: continue
        for s in leg[-2:]: codes[s] = stops[str(s)]["stop_code"]
        board[ab].append(leg+[patterns.setdefault(mask,len(patterns))])
    for ab in set(sum(PAIRS.values(),[])):
        if not board[ab] or not board[ab[::-1]]:
            raise ValueError("Missing corridor "+ab)
    data={"source":info["feed_version"],"first":first.isoformat(),"last":last.isoformat(),
          "patterns":list(patterns),"lines":lines,"codes":codes,"board":board}
    js = "// Adapted from © HSL "+info["feed_version"][:10]+" · CC BY 4.0 · see CREDITS.md\nconst HSL = "+json.dumps(data,separators=(",",":"))+";\nif(typeof module!=='undefined')module.exports=HSL;\n"
    tmp=OUTPUT.with_suffix(".tmp")
    tmp.write_text(js,encoding="utf-8")
    tmp.replace(OUTPUT)
    print(first,last,len(arcs),"segments",len(js),"bytes")
if __name__=="__main__":
    with TemporaryDirectory() as tmp:
        filename = sys.argv[1] if len(sys.argv)>1 else urlretrieve(URL,Path(tmp)/"hsl.zip")[0]
        with ZipFile(filename) as z: build(z)
