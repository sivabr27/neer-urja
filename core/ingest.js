/* Neer-Urja ingest rules for logger / RMS / smart-meter rows. Shared by the API server, the web console and the tests. */
(function (root) {
  'use strict';
  const READING_FIELDS = ['pump_ref', 'feeder_ref', 'date', 'kwh', 'run_minutes', 'source', 'data_quality'];
  const SOURCES = ['logger_gsm', 'pm_kusum_rms', 'smart_meter', 'manual_jal_sathi'];
  function validateReading(x, kwRated) {
    const err = [];
    for (const f of READING_FIELDS) if (x[f] == null || x[f] === '') err.push(`${f} missing`);
    if (err.length) return err;
    if (!/^NU-[A-Z]+-\d{4}$/.test(x.pump_ref)) err.push('pump_ref must look like NU-DUDU-0010');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(x.date) || isNaN(Date.parse(x.date))) err.push('date must be YYYY-MM-DD');
    const kwh = +x.kwh, mins = +x.run_minutes;
    if (!Number.isFinite(kwh) || kwh < 0) err.push('kwh must be a number >= 0');
    if (!Number.isFinite(mins) || mins < 0 || mins > 1440) err.push('run_minutes must be 0-1440');
    if (!SOURCES.includes(x.source)) err.push('source must be one of ' + SOURCES.join(', '));
    if (!['ok', 'gap', 'estimated'].includes(x.data_quality)) err.push('data_quality must be ok, gap or estimated');
    if (!err.length && mins > 0) {
      const kw = kwh / (mins / 60), rated = kwRated || 7.5;
      if (kw > rated * 1.3) err.push(`implied power ${kw.toFixed(1)} kW is above 130% of the ${rated} kW nameplate: check the logger`);
    }
    if (!err.length && mins === 0 && kwh > 0.2) err.push('kwh recorded with zero run time');
    return err;
  }
  function parseCsv(text) {
    const lines = String(text).trim().split(/\r?\n/), head = lines.shift().split(',').map(s => s.trim());
    return lines.filter(Boolean).map(l => { const c = l.split(','); return Object.fromEntries(head.map((h, i) => [h, (c[i] || '').trim()])); });
  }
  const api = { READING_FIELDS, SOURCES, validateReading, parseCsv };
  root.NeerIngest = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
