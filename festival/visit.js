/* 접속 기록 + 방문자 수 표시 (앱마다 자기 시트에 기록) */
(function () {
  'use strict';
  // 각 시트에서 배포한 웹 앱 주소 (…/exec 로 끝남)
  var API_URLS = {
    '축제': 'https://script.google.com/macros/s/AKfycby8qOHwGi_vIbuudnk4pavbdMLsK7un8uzZQEn07TQwe9g_ce0Ytsx_NZipEN-Bn0sGIg/exec',
    '공연': 'https://script.google.com/macros/s/AKfycby2iBwdfnMlaD9wUCkXWmq9VDKtT7gl5HLvrOynP4I-66jHFmRrPvTyK1UCM-E3nSw8Uw/exec',
    '전시': 'https://script.google.com/macros/s/AKfycbwBoUKLIRc57kGX4-OLbgmrG24I1rDhSHsb2v1rmCIOR73MCX6Q4GX-FUrtoRb1vKGs1w/exec',
    '일본축제': '일본축제_웹앱_주소'
  };

  var me = document.currentScript;
  var app = me && me.getAttribute('data-app');
  var API_URL = API_URLS[app] || '';
  if (API_URL.indexOf('https://') !== 0) return;
  // 내 컴퓨터에서 시험할 때는 기록하지 않음
  if (location.hostname !== 'statepark62.github.io') return;

  var ua = navigator.userAgent;
  var os = /Android/.test(ua) ? 'Android' : /iPhone|iPad|iPod/.test(ua) ? 'iOS'
    : /Windows/.test(ua) ? 'Windows' : /Mac OS/.test(ua) ? 'macOS' : /Linux/.test(ua) ? 'Linux' : '기타';
  var browser = /Edg\//.test(ua) ? 'Edge' : /SamsungBrowser/.test(ua) ? '삼성 인터넷' : /KAKAOTALK/i.test(ua) ? '카카오톡'
    : /NAVER/.test(ua) ? '네이버 앱' : /Firefox|FxiOS/.test(ua) ? 'Firefox' : /Chrome|CriOS/.test(ua) ? 'Chrome' : /Safari/.test(ua) ? 'Safari' : '기타';
  var device = /iPad/.test(ua) ? 'iPad' : /iPhone/.test(ua) ? 'iPhone'
    : /Android/.test(ua) ? (/Mobile/.test(ua) ? '안드로이드 폰' : '안드로이드 태블릿')
    : os === 'Windows' ? 'Windows PC' : os === 'macOS' ? 'Mac' : '기타';

  var id = '';
  try {
    id = localStorage.getItem('visit_id') || '';
    if (!id) {
      id = Math.floor(Math.random() * 0x1000000).toString(16).toUpperCase();
      id = ('000000' + id).slice(-6);
      localStorage.setItem('visit_id', id);
    }
  } catch (e) { return; }   // 저장이 안 되는 브라우저는 세지 않음

  var ref = '';
  try { if (document.referrer) ref = new URL(document.referrer).hostname; } catch (e) { /* 무시 */ }

  var result = null, box = null;
  function paint() {
    if (!result) return;
    if (!box) {
      box = document.createElement('p');
      box.style.cssText = 'text-align:center;font-size:15px;opacity:.75;margin:0;padding:0 16px 28px';
      var foot = document.querySelector('footer');
      if (foot) foot.insertAdjacentElement('afterend', box); else document.body.appendChild(box);
    }
    var lang = document.documentElement.lang.slice(0, 2);
    var f = function (n) { return Number(n).toLocaleString('ko-KR'); };
    var t = {
      ko: ['총 방문자 ', '명 · 오늘 ', '명', '접속 통계를 위해 기기 종류·접속 시각 등을 기록합니다.'],
      en: ['Total visits ', ' · Today ', '', 'Device type and visit time are recorded for statistics.'],
      ja: ['総訪問者 ', '人 · 本日 ', '人', 'アクセス統計のため、端末の種類と接続時刻などを記録します。'],
      zh: ['总访问 ', ' 人次 · 今日 ', ' 人次', '为统计访问量，本站会记录设备类型和访问时间等。']
    }[lang] || null;
    if (!t) return;
    box.textContent = t[0] + f(result.total) + t[1] + f(result.today) + t[2];
    var small = document.createElement('span');
    small.style.cssText = 'display:block;font-size:13px';
    small.textContent = t[3];
    box.appendChild(small);
  }

  fetch(API_URL, {
    method: 'POST',
    body: JSON.stringify({
      name: device + ' · 기기-' + id, device: device, os: os, browser: browser,
      tz: Intl.DateTimeFormat().resolvedOptions().timeZone || '',
      lang: navigator.language || '', screen: screen.width + '×' + screen.height, ref: ref
    })
  }).then(function (r) { return r.json(); }).then(function (d) {
    if (!d || !d.ok) return;
    result = d; paint();
    new MutationObserver(paint).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  }).catch(function () { /* 기록에 실패해도 앱은 그대로 동작 */ });
})();
