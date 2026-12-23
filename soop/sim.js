/* 구글 스크립트 흉내 – 시험용. 서버 없이 Code.gs 를 그대로 돌려 봅니다. */
(function (G) {
  G.makeGAS = function (opt) {
    opt = opt || {}; var now = opt.now || Date.now, C = {}, P = { SECRET: 'sim' }, S = {}, locked = false, ops = { append: 0, read: 0, last: 0, cache: 0 };
    var cell = function (v) {                                // 시트처럼 글자를 멋대로 바꿔 읽기
      if (typeof v !== 'string') return v; if (v.charAt(0) === "'") return v.slice(1); if (v.charAt(0) === '=') return '#ERROR!';
      if (/^\d+(\.\d+)?(e[+-]?\d+)?$/i.test(v) && isFinite(+v)) return +v; if (/^(\d{1,2}[-\/]\d{1,2}|\d{1,2}월 ?\d{1,2}일|(JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC)\d{2})$/i.test(v)) return new Date(2026, 2, 1); return v; };
    var sheet = function (n) { var R = S[n]; return { nm: n, getLastRow: function () { ops.last++; return R.length; }, appendRow: function (r) { ops.append++; R.push(r.map(cell)); }, setFrozenRows: function () {}, getMaxColumns: function () { return 26; }, deleteColumns: function () {}, getDataRange: function () { return { getValues: function () { ops.read++; return R.map(function (r) { return r.slice(); }); } }; }, getMaxRows: function () { return Math.max(R.length, 1000); }, insertRowsAfter: function () {}, deleteRows: function (r, k) { R.splice(r - 1, k); }, getRange: function (r, c) { return { setValue: function (v) { R[r - 1][c - 1] = cell(v); }, setValues: function (V) { ops.append++; V.forEach(function (x, i) { R[r - 1 + i] = x.map(cell); }); } }; } }; };
    var ss = { getSheetByName: function (n) { return S[n] ? sheet(n) : null; }, insertSheet: function (n) { S[n] = []; return sheet(n); }, deleteSheet: function (s) { delete S[s.nm]; } };
    var cache = { get: function (k) { ops.cache++; var x = C[k]; return x && x[1] > now() ? x[0] : null; }, put: function (k, v, t) { ops.cache++; if (v.length * 1 > 100000) throw Error('cache too big'); C[k] = [v, now() + (t || 600) * 1000]; }, putAll: function (o, t) { for (var k in o) cache.put(k, o[k], t); }, getAll: function (a) { var o = {}; a.forEach(function (k) { var v = cache.get(k); if (v !== null) o[k] = v; }); return o; }, remove: function (k) { delete C[k]; }, removeAll: function (a) { a.forEach(function (k) { delete C[k]; }); } };
    var h = function (s) { var out = []; for (var j = 0; j < 32; j++) { var x = 2166136261 ^ (j * 7919); for (var i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 16777619); } x ^= x >>> 15; out.push((x & 255) - 128); } return out; };
    var uid = function () { return 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, function () { return (Math.random() * 16 | 0).toString(16); }); };
    return { S: S, C: C, P: P, ops: ops, env: {
      SpreadsheetApp: { getActive: function () { return ss; }, flush: function () {} }, CacheService: { getScriptCache: function () { return cache; } },
      PropertiesService: { getScriptProperties: function () { return { getProperty: function (k) { return P[k] || null; }, setProperty: function (k, v) { P[k] = v; } }; } },
      LockService: { getScriptLock: function () { var own = false; return { tryLock: function () { if (locked) return false; return own = locked = true; }, releaseLock: function () { if (own) locked = own = false; } }; } },
      Utilities: { getUuid: uid, sleep: function () {}, newBlob: function (d) { return { d: d, getBytes: function () { return d; }, getDataAsString: function () { return d; } }; }, gzip: function (b) { return b; }, ungzip: function (b) { return b; }, base64Encode: function (d) { return d; }, base64Decode: function (d) { return d; }, computeHmacSha256Signature: function (s, k) { return h(k + '|' + s); } },
      ContentService: { MimeType: { JSON: 1 }, createTextOutput: function (t) { return { t: t, setMimeType: function () { return this; } }; } } } };
  };
  G.loadCode = function (src, gas) { var k = Object.keys(gas.env); return new Function(k.join(','), src + '\n;return {setup:setup,post:function(o){return JSON.parse(doPost({postData:{contents:JSON.stringify(o)}}).t)},cur:cur_};').apply(null, k.map(function (x) { return gas.env[x]; })); };
})(typeof window === 'undefined' ? module.exports : window);
