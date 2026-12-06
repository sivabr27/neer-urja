import pymupdf, sys, re, csv
sys.stdout.reconfigure(encoding='utf-8')
pdf, out = sys.argv[1], sys.argv[2]
d = pymupdf.open(pdf)
toks = []
for i in range(len(d)):
    t = d[i].get_text()
    if 'Recharge \nWorthy' in t or 'Recharge Worthy' in t.replace('\n',' '):
        lines = [l.strip() for l in t.split('\n') if l.strip()]
        # skip header until '%'
        try: start = lines.index('%') + 1
        except ValueError: continue
        toks += lines[start:]
num = re.compile(r'^-?\d+(\.\d+)?$')
cats = {'safe','sc','c','critical','oe','saline','semi-critical','over-exploited'}   # 'C' = critical in the annexure
rows, buf = [], []
i = 0
while i < len(toks):
    tk = toks[i]
    if not num.match(tk):
        buf.append(tk); i += 1; continue
    # collect numbers
    nums = []
    while i < len(toks) and num.match(toks[i]): nums.append(float(toks[i])); i += 1
    cat = toks[i] if i < len(toks) else ''
    if cat.lower() in cats and len(nums) in (16, 17):
        name = ' '.join(buf).strip()
        rows.append((name, nums, cat)); i += 1
    buf = []
print('rows', len(rows))
hdr = ['name','area_ha','recharge_worthy_ha','rech_rain_mon','rech_other_mon','rech_rain_nonmon','rech_other_nonmon','total_recharge_ham','natural_discharge_ham','extractable_ham','extr_irrigation_ham','extr_industrial_ham','extr_domestic_ham','total_extraction_ham','domestic_alloc_2025_ham','net_available_ham','stage_pct','category']
with open(out, 'w', newline='', encoding='utf-8') as f:
    w = csv.writer(f); w.writerow(hdr)
    for n, nums, c in rows:
        if len(nums) == 15: nums = nums + [0.0]
        # Wrapped table cells leave fragments of the previous row (numbers, 'C', 'saline', 'OE') in front of the
        # district + block name: strip them. The numbers of each row are unaffected (checked in tests/test_r2.cjs).
        n = re.sub(r'^((-?\d+(\.\d+)?|OE|SC|C|saline|Saline|Safe|safe|Critical)\s+)+', '', n).strip()
        # Category from the stage of extraction with CGWB's thresholds (the PDF's category cells wrap unreliably):
        # <=70% Safe, 70-90% Semi-critical (SC), 90-100% Critical, >100% Over-exploited (OE).
        st = nums[-1]
        c = 'OE' if st > 100 else 'Critical' if st > 90 else 'SC' if st > 70 else 'Safe'
        w.writerow([n] + nums + [c])
for r in rows:
    if any(k in r[0] for k in ('JAIPUR','JHUNJHUN','SIKAR','DAUSA')): print(r[0], r[1][0], r[1][6], r[1][8], r[1][12], r[1][-1] if len(r[1])==16 else r[1][-1], r[2])
