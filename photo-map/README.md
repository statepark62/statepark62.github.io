# 여행 사진 도구

여행에서 찍은 사진과 동영상을 **날짜별로 정리**하고, **촬영 위치를 지도에 표시**하는 웹 도구입니다.

접속: https://statepark62.github.io/photo-map/

## 주요 기능

### 📝 사진을 날짜별로 정리

파일 이름을 `연월일_시간_장소` 형식으로 바꿉니다. 이름순으로 정렬하면 날짜순이 됩니다.

예: `20250315_142530_나라_도다이지.jpg`

| 메뉴 | 하는 일 |
|---|---|
| 📁 폴더 전체 | 폴더 안의 모든 사진·동영상 이름 변경 |
| ✅ 몇 장만 | 체크한 파일만 이름 변경 |
| ↩️ 원래대로 | 바꾸기 전 이름으로 복원 |

### 🗺️ 사진 선택 및 지도표시

- 사진을 고르면 지도에 자동으로 표시합니다. 파일 이름은 바뀌지 않습니다.
- 핀 숫자는 촬영 순서이며, 마우스를 올리면 썸네일이 보입니다.
- 결과를 HTML 또는 PDF로 저장할 수 있습니다.

## 사용 환경

- 파일 이름 변경: PC의 **크롬** 또는 **엣지**
- 인터넷 연결 필요

<details>
<summary><b>주의사항 (펼치기)</b></summary>

- 원본 파일 이름이 바로 바뀝니다. 처음에는 **사본 폴더**로 시험하세요. 하위 폴더는 처리하지 않습니다.
- 폴더에 생기는 `rename_log.txt`는 복원에 필요하므로 지우지 마세요.
- 메신저로 받은 사진은 위치·촬영 정보가 없을 수 있습니다.
- 지도의 선은 촬영 지점을 순서대로 이은 것으로, 실제 이동 경로와 다릅니다.
- 장소 이름은 자동 검색 결과이므로 확인이 필요합니다.
- HEIC 사진과 HEVC 동영상은 미리보기가 안 보일 수 있습니다.

</details>

<details>
<summary><b>개인정보 (펼치기)</b></summary>

- 사진과 동영상 파일은 서버로 전송하지 않고 브라우저 안에서 처리합니다.
- 장소 이름을 찾기 위해 **촬영 좌표**를 OpenStreetMap(Nominatim)에 전송합니다.
- 지도를 볼 때 지도 서버에 접속합니다.
- 저장한 HTML·PDF에는 썸네일과 위치 정보가 들어 있으니 공유할 때 주의하세요.

</details>

<details>
<summary><b>지원 형식 (펼치기)</b></summary>

- 사진: JPG, PNG, HEIC, HEIF, TIFF, WEBP
- 동영상: MP4, MOV, M4V, 3GP

</details>

<details>
<summary><b>사용한 자료 (펼치기)</b></summary>

- [Leaflet](https://leafletjs.com): 지도 표시
- [exifr](https://github.com/MikeKovarik/exifr): 사진 촬영 정보 읽기
- [MapLibre GL JS](https://maplibre.org), [maplibre-gl-leaflet](https://github.com/maplibre/maplibre-gl-leaflet): 벡터 지도
- [OpenFreeMap](https://openfreemap.org): 일반 지도 (© OpenMapTiles, OpenStreetMap)
- [국토지리원 지도 타일](https://maps.gsi.go.jp/development/ichiran.html): 일본 지도
- Esri World Imagery: 위성사진
- [Nominatim](https://operations.osmfoundation.org/policies/nominatim/): 지명 검색

</details>
