# 天声人語で学ぶ日本語 — 자동 발행 시스템 (tenseijingo_naver)

아사히신문 「天声人語」의 **무료 공개분**을 매일 아침 가져와서, AI가 한국어 학습 콘텐츠로 정리하고, 웹페이지·네이버 카페·Threads·단어장/문형 시트까지 자동으로 발행하는 파이프라인입니다.

- 공개 주소: https://statepark62.github.io/tenseijingo_naver/
- 저장소: `statepark62/statepark62.github.io`
- 운영: GitHub Actions (워크플로 이름 `Tenseijingo Naver`)

---

## 1. 하루 동안 일어나는 일

```
Apps Script 시간 트리거 (05:25~06:55, 하루 3번)  ┐ 둘 중 먼저 오는 쪽이 실행
GitHub 예약(cron) 05:37 · 06:07 · 06:37 … (예비)  ┘ (이미 발행했으면 곧바로 종료)
 │
GitHub Actions 실행 (KST)
 │
 ├─ [1] 천성인어 무료 서두 수집            daily.py  (fetch_article — 접속 실패 시 5회 재시도,
 │                                          새 칼럼이 아직 없으면 8시 전에는 5분 간격으로 최대 4번 대기)
 ├─ [2] AI 요약·단어장·문형 생성            daily.py  (call_ai, OpenAI gpt-5, 실패 시 3회 재시도)
 ├─ [3] Threads용 카드 슬라이드 생성        make_card.py + card_template.html  (저장소에는 저장하지 않음)
 ├─ [4] 날짜별 HTML 페이지 생성             template.html → tenseijingo_naver/YYYY-MM-DD.html
 ├─ [5] 목록(달력) 페이지 갱신              index_template.html → tenseijingo_naver/index.html
 ├─ [6] 네이버 카페 게시 (글 + 링크만)      naver.py
 ├─ [+] 단어장 시트 전송 / 문형 탭 전송      Apps Script
 ├─ PWA 단어 동기화 (시트 → kotoba/words.json)   sync_words.py
 ├─ 커밋·푸시 → GitHub Pages 배포 요청      deploy-pages.yml 을 직접 실행
 │                                          → 끝날 때까지 지켜보고, 실패하면 최대 3번 자동 재실행
 └─ Threads 게시 (카드 슬라이드 + 요약 + 링크)  scripts/threads/tenseijingo_to_threads.py
```

- 이미 오늘자 페이지가 있으면 생성 단계는 건너뜁니다(중복 발행 방지). 그래서 아침에 여러 번 실행돼도 안전합니다.
- 이미 오늘자가 있어도 공개 사이트에 그 페이지가 없으면(이전 배포 실패 등) 배포만 다시 요청합니다.
- 이미 발행한 칼럼 주소와 같으면 휴간일로 보고 건너뜁니다. 휴간일에는 페이지가 없으므로 Threads 게시도 건너뜁니다.
- 원문은 저작권 보호를 위해 **무료 공개분만, 최대 600자**만 사용합니다. 요약·예문·해설은 학습용으로 새로 작성한 것입니다.

---

## 2. 폴더 구조

```
automation_naver/
├─ daily.py               메인 스크립트 (수집 → AI → 페이지 → 카페 → 시트 → 카드)
├─ prompt.txt             AI 지시문 + 출력 JSON 스키마 (후리가나 규칙 포함)
├─ template.html          날짜별 학습 페이지 템플릿
├─ index_template.html    목록(달력형, 월별 넘김) 템플릿
├─ card_template.html     학습 카드 템플릿 (Threads 슬라이드의 원본 레이아웃)
├─ make_card.py           카드를 4:5 슬라이드(JPEG)로 렌더링 (Playwright)
├─ naver.py               네이버 카페 게시
├─ sync_words.py          시트 → kotoba/words.json 동기화
├─ rebuild_index.py       archive.json으로 index.html만 다시 생성
├─ widen_old_pages.py     예전 페이지의 본문 폭을 한 번에 넓히는 일회성 도구
└─ scripts/threads/       Threads 게시 스크립트, last_posted_date.txt (중복 방지)

tenseijingo_naver/        ← 공개 출력 폴더 (자동 생성, 커밋됨)
├─ index.html
├─ YYYY-MM-DD.html        날짜별 학습 페이지
└─ archive.json           누적 기록 (달력 생성의 원천 데이터)

.github/workflows/
├─ tenseijingo_naver.yml  발행 워크플로
└─ deploy-pages.yml       Pages 배포 (API 키 치환 포함 — 수정 금지)
```

> 작업 중에만 생기는 `_threads_media/`(슬라이드 JPEG)는 커밋하지 않습니다.
> 예전에 쌓였던 카드 PNG 폴더(`cards/`, 약 49MB)와 페이지의 "학습 카드(PNG)" 링크는 2026-12-07에 정리했습니다. 이후로 카드 이미지는 저장소에 남기지 않습니다.

---

## 3. 스케줄과 수동 실행

아침 발행은 **두 가지 시작 장치**가 함께 맡습니다. GitHub의 예약(cron) 실행은 혼잡하면 수십 분~1시간 이상 늦게 시작되거나 빠지기도 해서, Apps Script가 직접 깨우는 방식을 주력으로 두었습니다.

| 장치 | 한국 시간 | 비고 |
|---|---|---|
| **Apps Script 시간 트리거** (`ghDispatch`, §6) | 약 05:25~05:55 / 05:55~06:25 / 06:25~06:55 | 주력. 요청 즉시 시작 |
| GitHub 예약(cron) | 05:37 · 06:07 · 06:37 · 07:07 · 08:07 · 10:07 | 보험. 위 요청이 실패했을 때를 대비 |

- 시작만 제때 되면 발행은 약 5분이면 끝납니다.
- 새 칼럼이 아직 안 올라온 시각에 실행되면 이른 아침(8시 전)에는 최대 20분 기다렸다 다시 확인하고, 그래도 없으면 종료합니다(다음 실행이 이어받음).
- 성공한 날은 이후 실행이 곧바로 끝납니다.

### 수동 실행
Actions → `Tenseijingo Naver` → `Run workflow`

### 빠진 날짜 보충 발행
입력칸을 채워서 실행하면 과거 날짜분을 만듭니다.

| 입력칸 | 설명 |
|---|---|
| `target_date` | 보충할 날짜 (예: `2026-10-29`) |
| `article_url` | 그 날짜 칼럼의 아사히 기사 주소 (**필수**) |
| `post_cafe` | 네이버 카페에도 게시할지 (`true`/`false`, 기본 `false`) |

- 세 칸을 모두 비우면 오늘자 정상 발행입니다.
- 보충 발행은 Threads에 게시하지 않고, 카페는 `post_cafe=true`일 때만 게시합니다.
- 날짜별 페이지, 달력(`archive.json`), 단어장·문형 탭은 정상적으로 반영됩니다.

---

## 4. 게시 채널별 동작

| 채널 | 내용 |
|---|---|
| 웹페이지 | 요약·단어 5개·오늘의 문형·해설·배경·글쓰기 포인트·오늘의 한마디 전체 |
| 네이버 카페 | 요약 글 + 학습 페이지 링크 (이미지 없음) |
| Threads | 학습 카드 슬라이드(4:5, 보통 3장 안팎, 캐러셀) + 요약 + 링크. 이미지 게시에 실패하면 글만 게시 |

슬라이드에는 **글쓰기 포인트를 넣지 않습니다**(웹페이지·시트에는 그대로 있음). 장 수는 최소로 하고 분량을 고르게 나눈 뒤, 남는 공간만큼 글자를 키워(최대 1.5배) 빈 공간이 없게 합니다.

### Threads 이미지가 올라가는 방식 (저장소를 불리지 않는 구조)
Threads API는 **공개 URL의 이미지**만 받습니다. 그래서 워크플로가 다음 순서로 처리합니다.

1. 슬라이드를 임시 폴더(`_threads_media/`)에 JPEG로 만든다 (main 브랜치에는 커밋하지 않음).
2. 임시 폴더를 새 git 저장소로 만들어 `threads-media` 브랜치에 **강제 푸시**한다 (매번 덮어쓰므로 이력이 쌓이지 않음).
3. `raw.githubusercontent.com/<저장소>/threads-media/<파일>` 주소를 Threads에 전달한다.

- 저장소가 **public**이어야 위 주소를 Threads가 읽을 수 있습니다.
- `GITHUB_TOKEN`은 워크플로가 자동으로 제공하므로 따로 Secret을 만들 필요가 없습니다 (워크플로 권한 `contents: write`).
- 슬라이드 생성·업로드가 실패해도 발행은 계속되고 글만 게시됩니다.

---

## 5. 필요한 Secrets (저장소 Settings → Secrets and variables → Actions)

| 이름 | 용도 |
|---|---|
| `OPENAI_API_KEY` | AI 생성 (기본 provider) |
| `GEMINI_API_KEY`, `ANTHROPIC_API_KEY` | 대체 provider용 (`PROVIDER` 환경변수로 전환) |
| `NAVER_CLIENT_ID`, `NAVER_CLIENT_SECRET`, `NAVER_REFRESH_TOKEN` | 네이버 카페 API |
| `NAVER_CAFE_CLUB_ID`, `NAVER_CAFE_MENU_ID` | 게시할 카페·게시판 |
| `GAS_WORDS_URL`, `GAS_WORDS_TOKEN` | Apps Script 웹앱 주소·비밀값 (단어장·문형 전송, PWA 동기화) |
| `THREADS_ACCESS_TOKEN`, `THREADS_USER_ID` | Threads 게시 |
| `GOOGLE_API_KEY` | `deploy-pages.yml`이 여행 앱 파일의 `__GOOGLE_API_KEY__`를 치환할 때 사용 |

> 비밀값은 코드나 이 문서에 직접 적지 말고 Secrets에만 보관하세요.
> 아침 실행을 깨우는 GitHub 접근 토큰(`GH_TOKEN`)은 GitHub Secrets가 아니라 **Apps Script의 스크립트 속성**에 보관합니다(§6).
> Threads 액세스 토큰은 장기 토큰도 약 60일마다 만료되므로, 게시가 갑자기 실패하면 토큰 갱신을 먼저 확인하세요.

---

## 6. 구글 시트 (일본어 단어장)와 Apps Script

시트 하나(`일본어 단어장`)를 Apps Script 웹앱(`Code.gs` **v2.8**)이 관리합니다.

| 탭 | 내용 | 기록 주체 |
|---|---|---|
| `단어장` | 천성인어 단어 5개씩 (id `tj1`, `tj2`…), N1·N2 월간 비율 상한 15% | `daily.py` → `doPost` (id 자동채번 모드) |
| `천성인어 문형` | 하루 1줄: 문형·설명·예문·글쓰기 포인트 3개·오늘의 한마디 (날짜 기준 중복 제거, 탭 자동 생성) | `daily.py` → `doPost` (일반 모드) |
| `접속기록` | 시각·방문자ID(익명 8자)·신규/재방문·페이지·기기·유입경로 | 웹페이지 → `doGet?action=log` |
| `피드백` | 시각·방문자ID·페이지·기기·의견 (새 의견은 메일 알림) | 목록 페이지 `의견 보내기` → `doGet?action=feedback` |

웹앱이 받는 요청:
- `doPost` — `secret` 필요. 단어·문형 저장.
- `doGet?action=log` / `action=feedback` — 비밀값 불필요(방문자 브라우저가 호출). 길이 제한과 30초 연속 전송 차단 적용.
- `doGet?action=export&secret=…` — 단어장 전체를 PWA용 JSON으로 내보내기.

### Apps Script 수정 후 반드시
**배포 → 배포 관리 → 연필 → 버전 "새 버전" → 배포**

- 저장만 하면 웹앱에는 반영되지 않습니다.
- **"새 배포"는 만들지 마세요.** 웹앱 주소가 바뀌어 접속기록·피드백·단어 전송이 모두 끊깁니다. 주소가 바뀌었다면 `index_template.html`, `template.html`의 `GAS_URL`과 Secret `GAS_WORDS_URL`도 함께 바꿔야 합니다.
- 함수 이름이 `_`로 끝나면 편집기의 실행 목록에 나타나지 않습니다(내부용).

피드백 메일 알림을 처음 쓸 때는 편집기에서 `tjAuthorizeMail` 함수를 한 번 실행해 권한을 승인해야 합니다.

> 웹앱 프로젝트(`Code.gs`)에 있던 v2.7의 "오늘의 문장 메일" 기능은 v2.8에서 제거했습니다(메일은 아래 별도 스크립트가 보냅니다). 이전에 만든 `tjSendDailyMail` 트리거가 남아 있으면 `tjRemoveMailTrigger`를 한 번 실행해 지우세요.

### 아침 실행을 깨우는 스크립트 (`GitHub_dispatch.gs`, 웹앱과 같은 프로젝트의 별도 파일)
GitHub 예약 실행의 지연을 피하려고, Apps Script의 시간 트리거가 GitHub에 "워크플로 실행" 요청(`workflow_dispatch`)을 직접 보냅니다.

| 항목 | 내용 |
|---|---|
| 함수 | `ghDispatch`(트리거가 호출), `ghTestDispatch`(시험), `ghInstallTriggers`(트리거 3개 설치), `ghRemoveTriggers`(제거) |
| 트리거 | 매일 약 05:25~05:55 / 05:55~06:25 / 06:25~06:55 (`nearMinute`은 ±15분) |
| 필요한 값 | 스크립트 속성 `GH_TOKEN` — GitHub 세분화 토큰(Fine-grained), 이 저장소만, **Actions: Read and write**, 만료 1년 |
| 실패 시 | 응답 코드가 204가 아니면 statepark62@gmail.com으로 알림 메일 |

- 토큰이 만료되면(401/403 알림) GitHub에서 새 토큰을 만들어 `GH_TOKEN` 값만 바꾸면 됩니다. **만료일을 달력에 적어 두세요.**
- 이 파일을 고쳐도 웹앱을 새로 배포할 필요는 없습니다(트리거는 저장된 코드를 실행).

### 오늘의 문장 메일 (시트에 붙은 별도 Apps Script 프로젝트)
`천성인어 문형` 탭에서 아직 안 보낸 가장 위의 행 하나를 매일 8시대에 statepark62@gmail.com으로 보냅니다.
- 함수 `sendDailyRow`(트리거가 호출), 트리거 설치 `setDailyMailTrigger`, 디자인 확인 `previewDesign`(발송 기록을 남기지 않음).
- 보낸 뒤 맨 오른쪽 `메일발송` 열에 발송 시각을 적어 중복을 막습니다.
- **메일 맨 위 날짜와 제목은 보내는 날(오늘)** 입니다. 시트의 `날짜`(칼럼이 실린 날)는 메일에 표시하지 않습니다.

---

## 7. 화면 구성

### 목록 페이지 (`index.html`)
- 달력형, **한 번에 한 달만 표시** (이전 달 / 다음 달 / 월 선택, 주소 `#YYYY-MM`로 월 기억).
- 날짜 칸에 일본어 제목(후리가나 포함)과 한국어 제목 병기.
- 모바일(560px 이하)은 최신 날짜가 위로 오는 목록형, 글자 확대.
- 맨 아래 `의견 보내기 ✎`.

### 날짜별 페이지 (`YYYY-MM-DD.html`)
요약 · 단어 5개 · 오늘의 문형 · 해설 · 배경 · 글쓰기 포인트 · 오늘의 한마디. 본문 폭 1180px. 모든 일본어 한자에 `<ruby>` 후리가나. 카드 다운로드 링크는 없습니다(카드를 저장하지 않으므로).

---

## 8. 자주 하는 작업

| 상황 | 방법 |
|---|---|
| 목록 디자인만 바꿨다 | `index_template.html` 수정·커밋 → 워크플로 실행(또는 `python automation_naver/rebuild_index.py`) |
| 날짜별 페이지 디자인을 바꿨다 | `template.html`은 새로 만드는 페이지부터 적용. 예전 페이지는 별도 일괄 변환 필요 (`widen_old_pages.py` 참고) |
| Threads 카드 모양을 바꿨다 | `card_template.html`(내용·스타일), `make_card.py`(슬라이드 크기·쪽 나누기) 수정 |
| AI 지시문을 바꿨다 | `prompt.txt` 수정 (후리가나 규칙, JSON 스키마 포함) |
| 특정 날짜가 빠졌다 | §3의 보충 발행 |
| 로컬에서 렌더링만 시험 | `python automation_naver/daily.py --sample` (`sample_data.json` 필요, 네트워크·AI·카페 게시 생략) |

> 워크플로의 `(임시) index.html 강제 재생성` 단계는 템플릿만 바뀐 날을 위한 것입니다. 남겨 두어도 무방합니다(1초 미만).

---

## 9. 문제 해결

| 증상 | 원인과 조치 |
|---|---|
| `ReadTimeout … api.openai.com` | OpenAI 응답 지연(일시적). 현재 300초 대기·최대 3회 재시도. 그래도 실패하면 예비 실행이 다시 시도하며, 모두 실패하면 §3 보충 발행 |
| 페이지가 안 바뀐다 | Actions 성공 여부와 `Deploy to GitHub Pages` 성공 여부 확인. GITHUB_TOKEN으로 한 push는 다른 워크플로를 깨우지 못해, 워크플로 끝에서 `gh workflow run deploy-pages.yml`을 직접 실행합니다 |
| `Deploy to GitHub Pages`가 `Deployment failed, try again later`로 실패 | GitHub Pages 서버 쪽 일시 오류(코드·배포 크기와 무관). 발행 워크플로가 배포를 지켜보다 실패하면 최대 3번 자동 재실행하며 로그에 `✅ 배포 성공 (재실행 N회)`가 남습니다. 그래도 안 되면 해당 실행에서 `Re-run all jobs`, 또는 Actions에서 `Deploy to GitHub Pages`를 `Run workflow`로 직접 실행 |
| 발행이 7시를 넘긴다 | Actions 실행 목록에서 시작 시각과 `Event`(workflow_dispatch = Apps Script, schedule = GitHub 예약)를 확인. 05:25~06:55 사이 `workflow_dispatch` 줄이 없으면 Apps Script 트리거(`ghInstallTriggers`)와 `GH_TOKEN` 확인. 줄은 있는데 발행이 늦으면 아사히 새 칼럼 게재 시각 또는 해당 실행의 빨간 ✗ 단계 확인 |
| Apps Script에서 `GitHub 응답 코드`가 204가 아니다 | 401/403: 토큰 만료·권한 부족(Actions: Read and write) → 새 토큰으로 `GH_TOKEN` 교체. 404: 저장소·워크플로 파일 이름(`tenseijingo_naver.yml`) 확인 |
| Threads에 글만 올라가고 이미지가 없다 | 실행 로그에서 `슬라이드 N장 생성`, `threads-media` 푸시, `✅ 이미지 게시 성공` 줄을 확인. 저장소가 public인지, 워크플로 권한이 `contents: write`인지 점검 |
| Threads 게시 자체가 실패한다 | 액세스 토큰 만료 여부 확인. 휴간일(페이지 없음)에는 의도적으로 건너뜁니다 |
| 시트에 접속기록이 안 생긴다 | 웹앱 주소 + `?action=log` 로 열어 `{"ok":false,"error":"no_uid"}`가 나오는지 확인. 새 버전 배포 여부와 `GAS_URL` 일치 여부 확인 |
| `요청한 파일이 없습니다` | 배포가 삭제되었거나 주소가 틀림. 배포 관리에서 현재 웹앱 URL 확인 |
| 피드백 메일 알림이 안 온다 | `tjAuthorizeMail` 권한 승인 여부, 스팸함 확인 (시트 기록은 메일과 무관하게 저장됨) |
| 카드/슬라이드의 글자가 □로 보인다 | 워크플로의 `fonts-noto-cjk` 설치 단계 확인 (카드 생성이 실패해도 발행은 계속됨) |
| 일본어 한자에 후리가나가 없다 | AI 응답 문제. `esc_ruby()`는 태그 짝이 맞지 않으면 후리가나를 제거해 페이지가 깨지는 것을 막습니다. 반복되면 `prompt.txt` 점검 |

---

## 10. 설계 메모

- **후리가나**: `<ruby>漢字<rt>よみ</rt></ruby>`. HTML 출력은 `esc_ruby()`(ruby/rt 태그만 복원), 카페 본문·시트 등 순수 텍스트는 `strip_ruby()`로 후리가나 제거.
- **저장소 용량**: 이미지(카드)는 main에 저장하지 않습니다. 날짜별 HTML(약 수십 KB)과 `archive.json`만 쌓입니다. Threads용 슬라이드는 덮어쓰기되는 `threads-media` 브랜치에만 존재합니다.
- **개인정보**: 접속기록은 기기별 익명 ID(앞 8자)만 저장하며 구글 계정·이름·이메일은 저장하지 않습니다.
- **아침 발행의 이중 안전장치**: Apps Script 호출(주력) + GitHub 예약(보험) + 수집 재시도·대기 + 배포 감시·재실행. 이미 발행한 날은 어느 실행이든 곧바로 끝나므로 중복 게시 걱정은 없습니다. 같은 이름의 실행은 `concurrency`로 순서대로 처리됩니다.
- **Pages 배포**: 저장소 Pages 소스는 "GitHub Actions"입니다. 지도 API 키 노출을 막기 위해 `deploy-pages.yml`이 배포 시점에 키를 치환하므로 이 설정과 워크플로를 바꾸지 마세요.
- **시간**: 모든 날짜는 한국 시간(KST) 기준입니다. 회차 번호(第N回)는 화면에 표시하지 않습니다.
