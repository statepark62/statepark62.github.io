<h1 align="center">일본 축제 캘린더</h1>

<p align="center">
  일본 각지의 축제·행사를 월별·지역별로 찾아보는 웹페이지<br>
  한국과 관련된 행사에 ★ 표시를 달았습니다.<br>
  한국어
</p>

<p align="center">
  <a href="https://statepark62.github.io/japan-festival/"><b>사이트 열기</b></a>
  &nbsp;·&nbsp;
  <a href="https://statepark62.github.io/japan-festival/data/festivals.json">festivals.json</a>
</p>

---

## 무엇을 하나요

오늘부터 약 3개월 안에 열리는 일본의 축제·행사를 한 화면에서 보여 줍니다. 이미 끝난 행사는 자동으로 빠집니다.

- **월별 띠**: 오늘부터 3개월 안의 달만 탭으로 표시
- **47개 도도부현 타일 지도**: 지역을 눌러 고르고, 여러 곳을 함께 선택
- **★ 한국 관련 행사**: 설명에 한국과 관련된 행사를 따로 모아 보기. 직접 고른 행사 외에 수집 자료에 자동으로 붙인 표시는 사람이 확인하기 전에는 후보입니다.
- **검색**: 행사 이름과 지역으로 검색
- **카드와 상세**: 날짜, 장소, 소개문, 추천활동, 공식 링크
- **날짜 표시**: 해마다 날짜가 바뀌는 행사는 "예년 기준"으로 표시
- **번역**: 일본어 자료를 한국어로만 옮김 (Claude 사용)
- **방문자 수 표시**: 화면 아래에 총 방문자와 오늘 방문자

## 어떻게 만들어지나요

서버 없이 구글 시트, Apps Script, GitHub Pages만 사용합니다. 기본 자료는 한국 관련 행사를 직접 고른 목록(66건)이고, 여기에 지자체 공공데이터(BODIK, 오카야마현·도쿄도 오픈데이터)에서 모은 행사를 더합니다.

```mermaid
flowchart LR
  S["큐레이션 목록 (66건)"] --> C
  A["BODIK·오카야마현·도쿄도 오픈데이터 (CSV)"] --> B["① 불러오기"]
  B --> C["② 데이터 정리"]
  C --> R["③ 추천활동 (Claude)"]
  R --> T["④ 한국어 번역 (Claude)"]
  T --> D["⑤ 외부 배포"]
  D --> E["festivals.json (GitHub)"]
  E --> F["웹페이지 index.html"]
```

## 폴더 구성

`statepark62.github.io` 저장소의 `japan-festival` 폴더입니다.

```text
japan-festival/
├─ index.html
├─ sp-sign.js            # 저작권 서명 (공용 파일)
├─ README.md
├─ icons/
│  ├─ icon.svg
│  ├─ icon-192.png
│  ├─ icon-512.png
│  ├─ apple-touch-icon.png
│  └─ favicon-32.png
└─ data/
   └─ festivals.json     # ⑤ 외부 배포가 만드는 파일 (직접 고치지 않음)
```

접속 기록 파일 `visit.js`는 저장소 맨 위(`japan-festival`의 한 단계 위)에 있는 공용 파일을 불러옵니다.

<details>
<summary><b>처음 설정하기</b></summary>

1. 구글 시트 `japan festival manage`를 만들고 **확장 프로그램 → Apps Script**에 `Code.gs`와 `Visit.gs`를 각각 파일로 넣어 저장합니다.
2. **프로젝트 설정 → 스크립트 속성**에 다음 값을 등록합니다.

| 속성 | 값 |
|---|---|
| `ANTHROPIC_API_KEY` | Claude API 키 (추천활동·번역용) |
| `GITHUB_TOKEN` | 저장소 Contents 읽기·쓰기 권한이 있는 토큰 |
| `GITHUB_REPO` | `statepark62/statepark62.github.io` |
| `GITHUB_PATH` | `japan-festival/data/festivals.json` |

3. 시트를 새로고침하면 **데이터 처리** 메뉴가 생깁니다.

키와 토큰은 스크립트 속성에만 두고 저장소·시트·화면 캡처에 남기지 않습니다.

수집처는 BODIK, 오카야마현, 도쿄도 오픈데이터입니다(이 순서로 한 번에 한 곳씩). 도쿄도는 구·시 행사 목록과 도쿄 빅사이트 전시회 일정을 가져오고, 시설·대관 목록은 제외합니다. 오카야마현 수집을 끄려면 `EXTRA_OKAYAMA`를, 도쿄도 수집을 끄려면 `EXTRA_TOKYO`를 `N`으로 둡니다.

수집량을 조절하는 선택 속성: `BODIK_MONTHS`(기본 3), `BODIK_MAX_FETCH`(40), `BODIK_PER_DATASET`(3), `BODIK_MAX_AGE_DAYS`(400), `PAST_KEEP_DAYS`(30)
</details>

<details>
<summary><b>데이터 갱신하기</b></summary>

| 순서 | 메뉴 | 비고 |
|---|---|---|
| 1 | ① 불러오기 (BODIK) | 한 번에 다 끝나지 않으면 여러 번 실행 |
| 2 | ② 데이터 정리 | 중복 제거, 끝난 행사는 `지난축제` 탭으로 이동 |
| 3 | ③ 추천활동 (Claude) | 빈 칸만 채움 |
| 4 | ④ 한국어 번역 (Claude) | 일본어 → 한국어 |
| 5 | ⑤ 외부 배포 | 1~2분 뒤 사이트에 반영 |

**자동 실행**: 메뉴의 `⏰ 자동 실행 켜기`를 한 번 누르면 매일 오전 6시경 시작합니다. 진행 상황은 `자동실행기록` 탭에 남습니다.

- **평소(매일)**: 끝난 행사 정리 → 외부 배포
- **매월 1일**: 끝난 행사 정리 → 새 행사 수집 → 번역 → 추천활동 → 외부 배포 (전체)
- 전체 수집일을 바꾸려면 스크립트 속성 `MONTHLY_DAY`(1~28)를, 매일 전체 수집을 하려면 `DAILY_FULL`을 `Y`로 둡니다.
- 끄려면 `⏰ 자동 실행 끄기`, 지금 바로 전체 수집을 해 보려면 `⏰ 지금 한 번 실행 (전체 수집)`을 누릅니다.

- 끝난 행사는 `지난축제` 탭으로 옮기고 30일 뒤에 지웁니다.
- 수집은 오늘부터 3개월 안의 행사만 대상으로 합니다.
- 예전의 `① 자동 이어받기`는 매일 자동 실행과 겹치므로 켜 둔 경우 끄세요.
</details>

<details>
<summary><b>데이터 형식</b></summary>

```json
{
  "generatedAt": "yyyy-MM-dd HH:mm",
  "count": 0,
  "festivals": [{
    "id": "", "name": "", "category": "축제·행사", "place": "", "sido": "",
    "whenText": "", "dateStatus": "확정 | 예년기준 | 개최사례",
    "start": "yyyy-MM-dd", "end": "yyyy-MM-dd",
    "korea": false, "koreaTheme": "", "nara": false,
    "overview": "", "activities": [], "sources": ["주소"]
  }]
}
```

실제 열 이름은 시트 머리글을 따릅니다.
</details>

<details>
<summary><b>문제가 생기면</b></summary>

- **BODIK 요청 제한(429)·연결 오류**: 5~10분 뒤 자동으로 다시 시도합니다. 수동 실행이면 잠시 뒤 한 번 더 누릅니다.
- **GitHub 올리기 실패 404**: `GITHUB_REPO`, `GITHUB_PATH` 값과 토큰의 저장소 권한을 확인합니다.
- **화면이 바뀌지 않음**: 1~2분 뒤 Ctrl+Shift+R로 새로고침합니다.
- **자료를 못 읽을 때**: 화면 위에 안내가 뜨고 기본 목록(66건)을 보여 줍니다.
</details>

## 접속 기록

웹페이지는 저장소 맨 위의 `visit.js`를 불러옵니다. 웹 앱 주소는 `visit.js`의 `API_URLS`에 있고, 이 앱은 `'일본축제'` 항목을 씁니다.

<details>
<summary><b>접속 기록 설정</b></summary>

접속 기록은 일본 축제 시트의 `접속기록` 탭에 남습니다. 같은 기기는 하루에 한 번만 셉니다.

1. 시트의 **확장 프로그램 → Apps Script**에서 `Visit` 파일을 추가해 `Visit.gs` 코드를 넣고 저장합니다.
2. 편집기에서 `setupVisit`를 한 번 실행합니다.
3. **배포 → 새 배포 → 웹 앱**에서 실행 사용자는 **나**, 액세스 권한은 **모든 사용자**로 배포합니다.
4. `…/exec`로 끝나는 주소를 복사해 `visit.js`의 `API_URLS`에 `'일본축제'` 항목으로 넣습니다.

코드를 고쳤을 때는 **배포 관리 → 연필 아이콘 → 새 버전**으로 다시 배포해야 반영됩니다.

기록 항목: 일시, 기기명(기기 종류와 임의 번호), 기기, 운영체제, 브라우저, 시간대, 언어, 화면 크기, 들어온 경로. 이름, 연락처, IP 주소는 저장하지 않습니다.

</details>

## 출처

지자체 오픈데이터(BODIK [data.bodik.jp](https://data.bodik.jp), [오카야마현](https://www.okayama-opendata.jp), [도쿄도](https://catalog.data.metro.tokyo.lg.jp))와 각 행사 공식 안내를 바탕으로 직접 고른 목록입니다. 일정은 해마다 바뀔 수 있으니 방문 전 공식 안내를 확인하세요. 자동 번역·자동 표시는 틀릴 수 있습니다.

<p align="center">© 2026 Sangtae PARK</p>
