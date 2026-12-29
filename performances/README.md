<h1 align="center">전국 공연 캘린더</h1>

<p align="center">
  공연예술통합전산망(KOPIS) 자료로 만든 전국 공연 일정 웹페이지<br>
  대학로 공연을 따로 모아 볼 수 있습니다.<br>
  한국어 · 日本語 · English
</p>

<p align="center">
  <a href="https://statepark62.github.io/performances/"><b>사이트 열기</b></a>
</p>

---

## 무엇을 하나요

오늘부터 약 3개월(90일) 안의 공연을 한 화면에서 보여 줍니다.

- **월별 분포 띠**: 월 탭과 일별 막대로 공연이 몰린 날을 확인
- **지역 선택 지도**: 지도에서 지역을 여러 곳 함께 선택. 좁은 화면에서는 아래에서 올라오는 창으로 열림
- **대학로**: 서울 공연 중 공연장이 혜화역 반경 800m 안인 공연만 보기
- **장르 선택과 검색**: 장르는 목록 상자에서 선택
- **3개 언어**: 한국어, 日本語, English. 화면 문구·장르·지역명과 함께 공연명·장소·시간·가격 등은 자동 번역을 표시 (출연진은 한국어)
- **★ 찜한 공연**: 이 브라우저에만 저장
- **상세**: 포스터, 시간, 가격, 출연, 공연장 지도, 예매처 링크, 관람 후기 검색(네이버)
- **다른 캘린더 연결**: [전국 축제 캘린더](https://statepark62.github.io/festival/), [전국 전시 캘린더](https://statepark62.github.io/exhibitions/)
- **방문자 수 표시**: 화면 아래에 총 방문자와 오늘 방문자
- **홈 화면에 추가**: 아이콘을 눌러 앱처럼 실행

## 어떻게 만들어지나요

서버 없이 구글 시트, Apps Script, GitHub Pages만 사용합니다.

```mermaid
flowchart LR
  A["KOPIS Open API"] --> B["① 불러오기"]
  B --> C["② 상세 채우기"]
  C --> D["③ 외부 배포"]
  D --> E["performances.json (GitHub)"]
  E --> F["웹페이지 index.html"]
  C --> T["번역 (en·ja 탭)"]
  T --> J["i18n-en.json · i18n-ja.json"]
  J --> F
```

## 폴더 구성

`statepark62.github.io` 저장소의 `performances` 폴더입니다.

```text
performances/
├─ index.html
├─ sp-sign.js            # 저작권 서명
├─ manifest.json
├─ favicon.ico
├─ README.md
├─ icons/
│  ├─ favicon-32x32.png
│  ├─ apple-touch-icon.png
│  ├─ icon-192.png
│  └─ icon-512.png
└─ data/
   ├─ performances.json  # ③ 외부 배포가 만드는 파일 (직접 고치지 않음)
   ├─ i18n-en.json       # 영어 번역 (자동 생성)
   └─ i18n-ja.json       # 일본어 번역 (자동 생성)
```

<details>
<summary><b>처음 설정하기</b></summary>

1. [KOPIS](https://www.kopis.or.kr)에서 Open API 서비스키를 발급받습니다.
2. 구글 시트의 **확장 프로그램 → Apps Script**에 `Code.gs`, `Auto.gs`, `Translate.gs`, `Visit.gs`를 각각 파일로 넣고 저장합니다.
3. **프로젝트 설정 → 스크립트 속성**에 다음 네 값을 등록합니다.

| 속성 | 값 |
|---|---|
| `KOPIS_KEY` | KOPIS 서비스키 |
| `GITHUB_TOKEN` | 아래 저장소의 Contents 읽기·쓰기 권한이 있는 토큰 |
| `GITHUB_REPO` | `statepark62/statepark62.github.io` |
| `GITHUB_PATH` | `performances/data/performances.json` |

4. 시트를 새로고침하면 **데이터 처리** 메뉴가 생깁니다.

키와 토큰은 스크립트 속성에만 두고 저장소에 올리지 않습니다.
</details>

<details>
<summary><b>데이터 갱신하기</b></summary>

| 순서 | 메뉴 | 비고 |
|---|---|---|
| 1 | ① 불러오기 | "한 번 더 누르세요"가 뜨면 다시 실행 |
| 2 | ② 상세 채우기 | 남은 상세가 0건이 될 때까지 반복 |
| 3 | ③ 외부 배포 | 1~2분 뒤 사이트에 반영 |

편집기에서 `startAutoUpdate`를 한 번 실행하면 **매주 월요일 오전 5~6시**에 자동 갱신합니다. 끄려면 `stopAutoUpdate`를 실행합니다.
</details>

<details>
<summary><b>데이터 형식</b></summary>

```json
{
  "generatedAt": "yyyy-MM-dd HH:mm",
  "count": 0,
  "venues": { "시설ID": { "name": "", "address": "", "lat": 0, "lng": 0 } },
  "performances": [{
    "id": "", "name": "", "start": "yyyy-MM-dd", "end": "yyyy-MM-dd",
    "place": "", "area": "", "genre": "", "state": "", "poster": "", "venue": "",
    "time": "", "price": "", "runtime": "", "age": "", "cast": "",
    "links": [["예매처 이름", "주소"]]
  }]
}
```
</details>

<details>
<summary><b>문제가 생기면</b></summary>

- **GitHub 올리기 실패 404**: `GITHUB_REPO`, `GITHUB_PATH` 값과 토큰의 저장소 권한을 확인합니다. Apps Script에서 `findRepo`를 실행하면 토큰 계정과 저장소 상태가 로그에 나옵니다.
- **KOPIS 오류**: 표시된 메시지와 `KOPIS_KEY` 값을 확인합니다.
- **화면이 바뀌지 않음**: 1~2분 뒤 Ctrl+Shift+R로 새로고침합니다.
</details>

## 영어·일본어 번역

시트의 한국어 자료를 Apps Script의 `LanguageApp`(Google 번역, 별도 비용 없음)으로 옮깁니다.

- `en`·`ja` 탭에 원본 탭과 같은 열과 `원문해시`, `번역시각`을 기록합니다.
- 새 항목과 원문이 바뀐 항목만 번역합니다.
- 번역 칸을 직접 고치면 원문이 바뀌기 전까지 유지됩니다. 고친 뒤 **번역 → ② 직접 수정한 내용 배포**를 실행합니다.
- 결과는 `data/i18n-en.json`, `data/i18n-ja.json`으로 배포됩니다. 번역이 없는 항목은 한국어로 보입니다.
- 번역 대상: 공연명, 장소, 시간, 가격, 관람 시간, 관람 연령 (일부 열은 시트에만 번역). 출연진은 한국어 그대로
- 처음 설정: `Translate` 파일에 `Translate.gs` 코드를 넣고 `setupTranslate`를 한 번 실행합니다.
- 매주 월요일 오전 8~9시에 자동 번역합니다. 바로 하려면 **번역 → ① 새 항목 번역하고 배포**를 실행합니다.
- 분량이 많거나 번역 한도에 걸리면 나중에 자동으로 이어서 합니다. 처음 번역은 며칠 걸릴 수 있습니다.
- 자동 번역은 틀릴 수 있습니다.

## 접속 기록

웹페이지는 저장소 맨 위의 `visit.js`를 불러옵니다. 웹 앱 주소는 `visit.js`의 `API_URLS`에 있습니다.

<details>
<summary><b>접속 기록 설정</b></summary>

접속 기록은 공연 시트의 `접속기록` 탭에 남습니다. 같은 기기는 하루에 한 번만 셉니다.

1. 시트의 **확장 프로그램 → Apps Script**에서 `Visit` 파일을 추가해 `Visit.gs` 코드를 넣고 저장합니다.
2. 편집기에서 `setupVisit`를 한 번 실행합니다.
3. **배포 → 새 배포 → 웹 앱**에서 실행 사용자는 **나**, 액세스 권한은 **모든 사용자**로 배포합니다.
4. `…/exec`로 끝나는 주소를 복사해 웹페이지 코드에 넣습니다.

코드를 고쳤을 때는 **배포 관리 → 연필 아이콘 → 새 버전**으로 다시 배포해야 반영됩니다.

기록 항목: 일시, 기기명(기기 종류와 임의 번호), 기기, 운영체제, 브라우저, 시간대, 언어, 화면 크기, 들어온 경로. 이름, 연락처, IP 주소는 저장하지 않습니다.

</details>

## 출처

(재)예술경영지원센터 공연예술통합전산망([www.kopis.or.kr](https://www.kopis.or.kr)). 일정과 가격은 예매처에서 다시 확인하세요.

<p align="center">© 2026 Sangtae PARK</p>
