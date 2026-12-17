/** N1 매일 한 세트: 구글 시트에 연결된 Apps Script */
const MODEL = 'claude-sonnet-5-5';
const COUNTS = { '어휘': 5, '문법': 5, '독해': 1, '청해': 2 };

/** 시트를 열면 상단에 [N1 문제] 메뉴가 생김 */
function onOpen() {
  SpreadsheetApp.getUi().createMenu('N1 문제')
    .addItem('1. 처음 설정 (한 번만)', 'setup')
    .addItem('2. 오늘 문제 만들기', 'makeDailySet')
    .addItem('3. 오늘 문제 다시 만들기', 'remakeToday')
    .addToUi();
}

/** 오늘 문제를 새로 만들고, 성공하면 이전 것을 지움 */
function remakeToday() { makeDailySet(true); }

function today_() { return Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd'); }

function sheet_(name, header) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let s = ss.getSheetByName(name);
  if (!s) { s = ss.insertSheet(name); s.appendRow(header); s.getRange('A:A').setNumberFormat('@'); }
  return s;
}

/** 처음 한 번 실행: 시트 생성 + 매일 새벽 5시 자동 실행 등록 */
function setup() {
  sheet_('문제', ['날짜', '문제(JSON)', '생성시각']);
  sheet_('신고', ['문제ID', '문제', '신고시각']);
  ScriptApp.getProjectTriggers()
    .filter(t => t.getHandlerFunction() === 'makeDailySet')
    .forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('makeDailySet').timeBased().everyDays(1).atHour(5).inTimezone('Asia/Seoul').create();
  makeDailySet();
}

function claude_(prompt) {
  const key = PropertiesService.getScriptProperties().getProperty('ANTHROPIC_API_KEY');
  if (!key) throw new Error('스크립트 속성 ANTHROPIC_API_KEY가 없습니다.');
  const res = UrlFetchApp.fetch('https://api.anthropic.com/v1/messages', {
    method: 'post', contentType: 'application/json', muteHttpExceptions: true,
    headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01' },
    payload: JSON.stringify({ model: MODEL, max_tokens: 16000, messages: [{ role: 'user', content: prompt }] })
  });
  if (res.getResponseCode() !== 200) throw new Error('API 오류 ' + res.getResponseCode() + ': ' + res.getContentText().slice(0, 300));
  const text = JSON.parse(res.getContentText()).content.filter(c => c.type === 'text').map(c => c.text).join('');
  return JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1));
}

function check_(items) {
  Object.keys(COUNTS).forEach(t => {
    if (items.filter(i => i.type === t).length !== COUNTS[t]) throw new Error(t + ' 문항 수 불일치');
  });
  items.forEach(i => {
    if (!i.q || !i.ex || !Array.isArray(i.opts) || i.opts.length !== 4 || new Set(i.opts).size !== 4 ||
        !Number.isInteger(i.a) || i.a < 0 || i.a > 3) throw new Error('문제 형식 오류');
    if (i.type === '독해' && !i.passage) throw new Error('독해 지문 없음');
    if (i.type === '청해' && !i.audio) throw new Error('청해 대본 없음');
  });
}

function makeDailySet(force) {
  // 자동 실행 때는 이벤트 객체가 들어오므로 true일 때만 다시 만듦
  force = force === true;
  const date = today_();
  const sh = sheet_('문제', ['날짜', '문제(JSON)', '생성시각']);
  const rows = sh.getDataRange().getDisplayValues();
  if (!force && rows.some(r => r[0] === date)) return;

  // 최근 7일 문제를 알려 중복을 줄임
  const recent = rows.slice(1).slice(-7).map(r => {
    try { return JSON.parse(r[1]).items.map(i => i.opts[i.a]).join(', '); } catch (e) { return ''; }
  }).join(', ');

  const prompt = 'JLPT N1 수준의 창작 문제를 만들어라. 실제 기출문제나 출판된 교재의 문장을 옮기지 않는다.\n' +
    '구성: 어휘 5(문맥 규정, 유의 표현, 용법을 섞음), 문법 5, 독해 1(일본어 200~500자 지문), 청해 2(음성합성으로 읽을 일본어 대본).\n' +
    '보기는 4개이며 정답은 반드시 하나. a는 정답의 0부터 시작하는 번호. 해설 ex는 한국어. 밑줄은 <u></u>만 사용.\n' +
    '해설에서 보기를 번호로 부르지 말 것.\n' +
    '최근에 정답이었던 표현은 피한다: ' + recent + '\n' +
    'JSON만 출력: {"items":[{"type":"어휘|문법|독해|청해","passage":"독해만","audio":"청해만","q":"","opts":["","","",""],"a":0,"ex":""}]}';

  let lastError;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const draft = claude_(prompt);
      check_(draft.items);
      // 2차 검수
      const fixed = claude_('다음 JLPT N1 문제를 엄격히 검수하라. 각 문제를 직접 다시 풀어 정답이 둘 이상이거나, ' +
        '정답이 틀렸거나, 일본어가 부자연스럽거나, 해설이 틀린 문항은 고쳐라. 문항 수와 JSON 구조는 유지하고 JSON만 출력하라.\n' +
        JSON.stringify(draft));
      check_(fixed.items);
      fixed.items.forEach((it, n) => it.id = date + '-' + (n + 1));
      // 앞의 '는 날짜가 다른 형식으로 바뀌지 않게 함
      sh.appendRow(["'" + date, JSON.stringify({ date: date, items: fixed.items }), new Date()]);
      for (let n = rows.length - 1; n >= 1; n--) if (rows[n][0] === date) sh.deleteRow(n + 1);
      return;
    } catch (e) { lastError = e; }
  }
  throw lastError;
}

function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

/** 주소만으로는 아무것도 내주지 않음 */
function doGet() { return json_({ error: '앱에서 접속해 주세요.' }); }

function doPost(e) {
  const d = JSON.parse(e.postData.contents);
  const password = PropertiesService.getScriptProperties().getProperty('APP_PASSWORD');
  if (!password) return json_({ error: '스크립트 속성 APP_PASSWORD가 없습니다.' });
  if (d.key !== password) return json_({ error: '비밀번호가 맞지 않습니다.' });

  if (d.action === 'get') {
    const rows = sheet_('문제', ['날짜', '문제(JSON)', '생성시각']).getDataRange().getDisplayValues().slice(1);
    const row = rows.filter(r => r[0] === d.date)[0] || rows[rows.length - 1];
    return row ? ContentService.createTextOutput(row[1]).setMimeType(ContentService.MimeType.JSON)
               : json_({ error: '저장된 문제가 없습니다.' });
  }
  if (d.action === 'report') {
    const safe = v => "'" + String(v || '').slice(0, 500);
    const sh = sheet_('신고', ['문제ID', '문제', '신고시각']);
    if (sh.getLastRow() < 1000) sh.appendRow([safe(d.id), safe(d.q), new Date()]);
    return json_({ ok: true });
  }
  return json_({ error: '알 수 없는 요청입니다.' });
}
