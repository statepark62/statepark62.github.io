/** 여행 사진 지도 : 촬영 정보와 작은 미리보기만 구글 시트에 저장합니다. */
var HEAD = ['key', 'day', 'stamp', 'name', 'lat', 'lng', 'place', 'video', 'thumb'];

function doGet() {
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('여행 사진 지도')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/* 저장용 시트 (처음 실행할 때 자동으로 만듭니다) */
function sheet_() {
  var prop = PropertiesService.getUserProperties();          // 사용자마다 따로
  var id = prop.getProperty('SHEET_ID');
  if (id) return SpreadsheetApp.openById(id).getSheets()[0];
  var old = PropertiesService.getScriptProperties().getProperty('SHEET_ID');
  if (old) {                                                 // 예전에 쓰던 내 시트 이어 쓰기
    try {
      var mine = SpreadsheetApp.openById(old).getSheets()[0];
      prop.setProperty('SHEET_ID', old);
      return mine;
    } catch (e) {}                                           // 다른 사용자는 열 수 없음
  }
  var ss = SpreadsheetApp.create('여행사진지도_DB');
  var sh = ss.getSheets()[0];
  sh.getRange(1, 1, sh.getMaxRows(), HEAD.length).setNumberFormat('@');
  sh.getRange(1, 1, 1, HEAD.length).setValues([HEAD]);
  sh.setFrozenRows(1);
  prop.setProperty('SHEET_ID', ss.getId());
  return sh;
}

function rows_(sh) {
  var n = sh.getLastRow() - 1;
  return n > 0 ? sh.getRange(2, 1, n, HEAD.length).getValues() : [];
}

/* 시트에서 수식으로 해석되지 않게 */
function safe_(s) {
  s = String(s || '');
  return /^[=+\-@]/.test(s) ? ' ' + s : s;
}

/* 좌표 → 한글 지명 (도·시·동) */
function placeName_(lat, lng) {
  var key = 'p:' + lat.toFixed(3) + ',' + lng.toFixed(3);
  var cache = CacheService.getScriptCache();
  var hit = cache.get(key);
  if (hit) return hit;
  try {
    var res = Maps.newGeocoder().setLanguage('ko').reverseGeocode(lat, lng);
    var best = {};
    var want = ['administrative_area_level_1', 'locality', 'sublocality_level_1', 'sublocality_level_2'];
    (res.results || []).forEach(function (r) {
      r.address_components.forEach(function (c) {
        want.forEach(function (t) {
          if (!best[t] && c.types.indexOf(t) >= 0) best[t] = c.long_name;
        });
      });
    });
    var parts = want.map(function (t) { return best[t]; })
      .filter(function (v, i, a) { return v && a.indexOf(v) === i; });
    var name = parts.join(' ');
    if (name) cache.put(key, name, 21600);
    return name;
  } catch (e) {
    return '';
  }
}

/* 사진 정보 저장. 같은 사진(이름+촬영시각)은 다시 쌓지 않습니다. */
function savePhotos(list) {
  var lock = LockService.getUserLock();
  lock.waitLock(30000);
  try {
    var sh = sheet_();
    var old = rows_(sh);
    var index = {};
    old.forEach(function (r, i) { index[r[0]] = i; });
    var add = [];
    list.forEach(function (p) {
      var key = p.name + '|' + p.stamp;
      var i = index[key];
      var hasGps = !!p.gps;
      if (i === -1) return;                                  // 이번 묶음 안의 중복
      if (i !== undefined && (old[i][4] !== '' || !hasGps)) return; // 이미 저장됨
      var row = [safe_(key), p.stamp ? p.stamp.slice(0, 8) : '날짜미상', p.stamp, safe_(p.name),
        hasGps ? String(p.gps[0]) : '', hasGps ? String(p.gps[1]) : '',
        hasGps ? safe_(placeName_(p.gps[0], p.gps[1])) : '', p.video ? '1' : '', p.thumb || ''];
      if (i !== undefined) sh.getRange(i + 2, 1, 1, HEAD.length).setValues([row]); // 위치 보완
      else { add.push(row); index[key] = -1; }
    });
    if (add.length) {
      var first = sh.getLastRow() + 1;
      var short = first + add.length - 1 - sh.getMaxRows();
      if (short > 0) sh.insertRowsAfter(sh.getMaxRows(), short);
      sh.getRange(first, 1, add.length, HEAD.length).setNumberFormat('@').setValues(add);
    }
    return add.length;
  } finally {
    lock.releaseLock();
  }
}

/* 저장된 날짜 목록 */
function listDays() {
  var count = {};
  rows_(sheet_()).forEach(function (r) {
    var d = String(r[1]);
    if (d) count[d] = (count[d] || 0) + 1;
  });
  return Object.keys(count).sort().map(function (d) { return { day: d, count: count[d] }; });
}

/* 한 날짜의 사진 (촬영 순) */
function getDay(day) {
  return rows_(sheet_())
    .filter(function (r) { return String(r[1]) === day; })
    .map(function (r) {
      return {
        stamp: String(r[2]), name: String(r[3]),
        gps: r[4] === '' ? null : [Number(r[4]), Number(r[5])],
        place: String(r[6]), video: r[7] === '1', thumb: String(r[8])
      };
    })
    .sort(function (a, b) { return a.stamp.localeCompare(b.stamp) || a.name.localeCompare(b.name); });
}
