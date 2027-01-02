# 일본어 단어·한자 사전 (jiten)

일본어 단어를 찾고 한자를 한 자씩 익히는 웹앱입니다. 일본어를 처음 배우는 분도 바로 쓸 수 있게 화면을 두 개로 간단히 구성했습니다.

- 앱 주소: https://statepark62.github.io/jiten/
- 한자: 일본 상용한자 2,136자
- 단어: 표제어 56,956개 (한국어 뜻)

## 주요 기능

| 화면 | 기능 |
|---|---|
| 검색 | 일본어·가나·로마자·한국어로 한자와 단어를 함께 찾습니다. 문장을 넣으면 단어로 나누어 보여 줍니다. |
| 검색 › 손으로 써서 찾기 | 읽는 법을 모르는 한자를 그려서 찾습니다. |
| 한자 순서대로 | 일본 초등 1학년부터 중학 이후까지 학년별로 봅니다. |
| 한자 상세 | 훈음·음독·훈독, 획순 번호와 따라 쓰기, 관련 단어 |

## 파일 구성

```
index.html      앱 본체(화면과 한자 자료)
words.js        단어 자료
sp-sign.js      앱 공통 서명
signature.svg   README용 서명 그림
README.md       이 문서
icons/          즐겨찾기·홈 화면 아이콘
```

## 자료 고치기 (구글 시트)

연결된 구글 시트의 `한자` 탭과 `단어수정` 탭을 고친 뒤 앱을 새로고침하면 반영됩니다. 다시 배포할 필요는 없습니다.

## 자료 출처와 라이선스

| 자료 | 출처 | 라이선스 |
|---|---|---|
| 단어와 한국어 뜻 | 국립국어원 [한국어기초사전](https://krdict.korean.go.kr/) ([공개 사본](https://github.com/spellcheck-ko/korean-dict-nikl-krdict)) | [CC BY-SA 2.0 KR](https://creativecommons.org/licenses/by-sa/2.0/kr/) |
| 읽기·획수 | [KANJIDIC2](https://www.edrdg.org/wiki/index.php/KANJIDIC_Project) © EDRDG | CC BY-SA 4.0 |
| 획순 | [KanjiVG](https://kanjivg.tagaini.net/) © Ulrich Apel | CC BY-SA 3.0 |
| 신자체·정자 대응 | [OpenCC](https://github.com/BYVoid/OpenCC) | Apache-2.0 |
| 상용한자 목록 | [kanji-data](https://github.com/davidluzgouveia/kanji-data) | MIT |
| 한국 훈음 | [libhangul](https://github.com/libhangul/libhangul) 한자 사전 | BSD-3-Clause (전문은 앱 하단) |

- 단어 자료는 일본어 대역어를 표제어로 거꾸로 엮어 바꾼 것이며, `words.js`도 CC BY-SA 2.0 KR 조건으로 배포합니다.
- 한국 훈음은 대표 훈음을 AI가 골라 손질했으며 전수 검수 전입니다.

---

<p align="center"><img src="signature.svg" alt="Park Sangtae · © 2027 Sangtae PARK" width="300"></p>
