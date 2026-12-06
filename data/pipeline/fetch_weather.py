"""Fetch real weather for Dudu block (Jaipur, Rajasthan) from NASA POWER and turn it into crop water need.

Run:  python data/pipeline/fetch_weather.py
Out:  data/real/dudu_weather.json

What it does
1. Downloads daily weather (2022-10-01 to 2025-06-30) and hourly sunlight for two sample months from the
   NASA POWER API (free, no key). Source: https://power.larc.nasa.gov
2. Computes FAO-56 Penman-Monteith reference evapotranspiration (ET0) for every day.
3. Applies FAO-56 crop coefficients (Kc) for the crops the engine models, so we get real daily crop water need.
4. Summarises the three representative weeks the planning engine uses (January rabi, March late rabi, May summer).

Everything here is real measured or reanalysis data except the crop coefficients and sowing date, which follow
FAO-56 tables and Rajasthan's usual mid-November wheat sowing (stated as assumptions in the output).
"""
import json, math, os, sys, urllib.request
from datetime import date, timedelta

LAT, LON, ELEV_FALLBACK = 26.65, 75.24, 380.0   # Dudu town, Jaipur district (approximate centre of the block)
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', 'real', 'dudu_weather.json')
DAILY = ('https://power.larc.nasa.gov/api/temporal/daily/point?parameters=T2M_MAX,T2M_MIN,RH2M,WS2M,'
         'ALLSKY_SFC_SW_DWN,PRECTOTCORR&community=AG&longitude={lon}&latitude={lat}&start=20221001&end=20250630&format=JSON')
HOURLY = ('https://power.larc.nasa.gov/api/temporal/hourly/point?parameters=ALLSKY_SFC_SW_DWN&community=RE'
          '&longitude={lon}&latitude={lat}&start={s}&end={e}&time-standard=LST&format=JSON')


def get(url):
    with urllib.request.urlopen(url, timeout=180) as r:
        return json.loads(r.read().decode('utf-8'))


def et0_fao56(tmax, tmin, rh, u2, rs, doy, elev, lat):
    """FAO-56 Penman-Monteith daily reference ET (mm/day). rs in MJ/m2/day."""
    tmean = (tmax + tmin) / 2
    P = 101.3 * ((293 - 0.0065 * elev) / 293) ** 5.26
    gamma = 0.000665 * P
    es_f = lambda t: 0.6108 * math.exp(17.27 * t / (t + 237.3))
    es = (es_f(tmax) + es_f(tmin)) / 2
    ea = es * rh / 100
    delta = 4098 * es_f(tmean) / (tmean + 237.3) ** 2
    phi = math.radians(lat)
    dr = 1 + 0.033 * math.cos(2 * math.pi * doy / 365)
    dec = 0.409 * math.sin(2 * math.pi * doy / 365 - 1.39)
    ws = math.acos(-math.tan(phi) * math.tan(dec))
    ra = 24 * 60 / math.pi * 0.0820 * dr * (ws * math.sin(phi) * math.sin(dec) + math.cos(phi) * math.cos(dec) * math.sin(ws))
    rso = (0.75 + 2e-5 * elev) * ra
    rns = 0.77 * rs
    sig = 4.903e-9
    rnl = sig * ((tmax + 273.16) ** 4 + (tmin + 273.16) ** 4) / 2 * (0.34 - 0.14 * math.sqrt(max(ea, 0))) * (1.35 * min(rs / rso, 1) - 0.35)
    rn = rns - rnl
    return max(0.0, (0.408 * delta * rn + gamma * 900 / (tmean + 273) * u2 * (es - ea)) / (delta + gamma * (1 + 0.34 * u2)))


def kc_wheat(d, year_start):
    """FAO-56 wheat Kc for Rajasthan sowing on 15 Nov: ini 0.4 (20 d), dev (30 d), mid 1.15 (50 d), late to 0.4 (30 d)."""
    sow = date(year_start, 11, 15)
    t = (d - sow).days
    if t < 0: return None
    if t < 20: return 0.4
    if t < 50: return 0.4 + (1.15 - 0.4) * (t - 20) / 30
    if t < 100: return 1.15
    if t < 130: return 1.15 - (1.15 - 0.4) * (t - 100) / 30
    return None


def main():
    print('Fetching NASA POWER daily ...')
    j = get(DAILY.format(lat=LAT, lon=LON))
    elev = j['geometry']['coordinates'][2] if j.get('geometry') else ELEV_FALLBACK
    P = j['properties']['parameter']
    days = sorted(P['T2M_MAX'].keys())
    daily = []
    for k in days:
        d = date(int(k[:4]), int(k[4:6]), int(k[6:]))
        v = {p: P[p][k] for p in P}
        if any(x is None or x <= -998 for x in v.values()):
            continue
        e0 = et0_fao56(v['T2M_MAX'], v['T2M_MIN'], v['RH2M'], v['WS2M'], v['ALLSKY_SFC_SW_DWN'], d.timetuple().tm_yday, elev, LAT)
        daily.append({'date': d.isoformat(), 'tmax': v['T2M_MAX'], 'tmin': v['T2M_MIN'], 'rh': v['RH2M'], 'wind': v['WS2M'],
                      'solar': v['ALLSKY_SFC_SW_DWN'], 'rain': v['PRECTOTCORR'], 'et0': round(e0, 3)})
    print(len(daily), 'days; elevation', elev)

    # Rabi seasons for measurement and verification: a shadow season (2023-24) and a pilot season (2024-25).
    seasons = {}
    for y, label in [(2022, '2022-23'), (2023, '2023-24'), (2024, '2024-25')]:
        rows = []
        for r in daily:
            d = date.fromisoformat(r['date'])
            kc = kc_wheat(d, y)
            if kc is None or d < date(y, 12, 1) or d > date(y + 1, 3, 20):
                continue
            # Effective rain (FAO/USDA-SCS simplification for daily totals): 80% of rain above 2 mm.
            eff_rain = max(0.0, (r['rain'] - 2) * 0.8)
            rows.append({'date': r['date'], 'et0': r['et0'], 'kc': round(kc, 3), 'etc': round(kc * r['et0'], 3), 'rain': round(r['rain'], 2),
                         'effRain': round(eff_rain, 2), 'tmax': r['tmax']})
        seasons[label] = rows

    # Representative weeks used by the planning engine: monthly mean crop water need, by season.
    def month_mean(month, key, kc_fn):
        vals = {}
        for r in daily:
            d = date.fromisoformat(r['date'])
            if d.month != month: continue
            yr = d.year if month >= 10 else d.year - 1
            kc = kc_fn(d, yr)
            if kc is None: continue
            vals.setdefault(d.year, []).append(kc * r['et0'])
        per_year = {y: round(sum(v) / len(v), 2) for y, v in vals.items() if v}
        allv = [x for v in vals.values() for x in v]
        return {'meanEtc': round(sum(allv) / len(allv), 2), 'byYear': per_year}

    jan = month_mean(1, 'rabi', kc_wheat)                          # wheat at mid-season
    mar = month_mean(3, 'late', kc_wheat)                          # wheat in late season (grain fill)
    may = month_mean(5, 'summer', lambda d, y: 1.0)                # vegetables and fodder at Kc 1.0 (FAO-56 mid)
    mayEt0 = [r['et0'] for r in daily if r['date'][5:7] == '05']

    print('Fetching NASA POWER hourly sunlight (Jan and May 2025) ...')
    shapes = {}
    for label, s, e in [('January', '20250101', '20250131'), ('May', '20250501', '20250531')]:
        hj = get(HOURLY.format(lat=LAT, lon=LON, s=s, e=e))
        hp = hj['properties']['parameter']['ALLSKY_SFC_SW_DWN']
        acc = [[] for _ in range(24)]
        for k, v in hp.items():
            if v is None or v <= -998: continue
            acc[int(k[-2:])].append(v)
        shapes[label] = [round(sum(a) / len(a), 1) if a else 0 for a in acc]   # W/m2, mean by local hour

    out = {
        'site': {'name': 'Dudu block, Jaipur district, Rajasthan', 'lat': LAT, 'lon': LON, 'elevation_m': elev},
        'source': 'NASA POWER (MERRA-2 / CERES) daily and hourly point data, https://power.larc.nasa.gov, fetched by data/pipeline/fetch_weather.py',
        'method': 'FAO-56 Penman-Monteith ET0; FAO-56 Kc for wheat sown 15 Nov (0.4 / 1.15 / 0.4) and Kc 1.0 for summer vegetables and fodder; effective rain = 80% of daily rain above 2 mm',
        'assumptions': ['Sowing date 15 November (typical Rajasthan wheat)', 'Kc values from FAO-56 Table 12', 'Block centre coordinates approximate'],
        'representativeWeeks': {'rabi': jan, 'late': mar, 'summer': may, 'mayEt0Mean': round(sum(mayEt0) / len(mayEt0), 2)},
        'sunHourly': shapes,
        'rabiSeasons': seasons,
        'daily': [{k: r[k] for k in ('date', 'et0', 'rain', 'tmax', 'tmin', 'solar')} for r in daily],
    }
    with open(OUT, 'w', encoding='utf-8') as f:
        json.dump(out, f, separators=(',', ':'))
    print('Wrote', os.path.normpath(OUT))
    print('Representative crop water need (mm/day):', json.dumps(out['representativeWeeks']))
    print('Sun shape Jan:', shapes['January'])
    print('Sun shape May:', shapes['May'])


if __name__ == '__main__':
    sys.exit(main())
