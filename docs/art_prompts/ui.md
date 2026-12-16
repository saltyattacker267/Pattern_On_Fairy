# UI 아이콘 및 UI 부품 - 프롬프트 시트

- 저장 폴더: `assets/ui/`
- 조합 순서:
  - 아이콘: `docs/art_style_guide.md` 1.2.1 (`[LAYER_ICON_HEAD] + [대상 묘사] + [PALETTE] + [STYLE_BASE_UI] + [LAYER_SPRITE_TAIL]`, `--rembg`)
  - UI 부품: `docs/art_style_guide.md` 1.2.2 (`[LAYER_UI_HEAD] + [부품 묘사] + [UI_MATERIAL] + [PALETTE] + [STYLE_BASE_UI] + [LAYER_SPRITE_TAIL]`, `--rembg`)
- 첨부 이미지 없음 (텍스트만).
- UI 부품의 제작 규격(글자 미포함, 9-slice, 버튼 상태, 게이지 틀/채움 분리, 파일명)은 기획서 3.6을 따른다.

## 1. 공통 블록

**LAYER_ICON_HEAD**
```
Game item icon, a single object centered and filling most of a square 1:1 frame, front three-quarter view of the object, no text, no letters, no watermark, no borders, no ground shadow, no background effects.
```

**LAYER_UI_HEAD** (2026-12-16 추가, UI 부품 공통)
```
Game UI element, a single flat interface piece centered in the frame, viewed straight on with no perspective tilt, no text, no letters, no numbers, no symbols, no watermark, no ground shadow, no background effects.
```
- 9-slice 불투명 패널은 부품 묘사에 아래 문장을 덧붙인다 (art_style_guide 1.2.2).
```
Plain empty center area, ornaments only at the four corners, straight undecorated edges between the corners.
```
- 액자형 프레임(가운데가 투명하게 뚫린 부품)은 위 문장 대신 아래 문장을 덧붙인다 (2026-12-16 추가).
```
Hollow open frame: only the border is drawn, the inside of the frame is completely open with the plain white background showing through, ornaments only at the four corners, straight undecorated edges between the corners.
```

**UI_MATERIAL** (UI 부품 공통 재질·색감, 2026-12-16 agy 작성: 짙은 미드나이트 로열 네이비 법랑 바탕 + 앤티크 골드·브러시드 스틸 베벨 테두리, 모서리 금장 덩굴 필리그리 장식)
```
Material and finish: rich matte midnight royal-navy slate enamel surfaces framed by heavy beveled antique tarnished-gold metal borders with subtle brushed-silver inner trim and delicate carved antique-gold filigree scrollwork accents, warm vintage European craftsmanship.
```
- agy가 UI 전체의 공통 재질과 색감을 정해 이 블록에 영문으로 적고, 한 줄 한국어 요약과 작성일을 함께 남긴다.
- 모든 UI 부품 프롬프트에 이 블록을 그대로 넣어 한 세트로 통일한다. 부품별 PALETTE는 이 블록과 어긋나지 않는 범위에서만 쓴다.

**원형 버튼 기호 예외** (2026-12-16 사용자 결정)
- `ui_btn_home.png`, `ui_btn_pause.png`는 LAYER_UI_HEAD의 `no symbols`를 빼고, 부품 묘사에 기호(집 모양 / 일시정지 두 줄 막대)를 넣는다. 글자와 숫자는 여전히 넣지 않는다.

## 2. 아티팩트 아이콘 (계정 장비, 기획서 2.1)

이미지를 생성하지 않는다 (2026-12-13 사용자 결정). 코드로 그린 단순 SVG 실루엣(`js/ui/ArtifactIcons.js`)을 등급 색(일반 #A8ADB5 / 고급 #4DA3FF / 희귀 #B66BFF)으로 칠한다.

| 아이디 | 아티팩트 | 상태 |
|---|---|---|
| `crown` | 요정왕의 왕관 | 코드 아이콘 |
| `sword` | 의장검 | 코드 아이콘 |
| `pendant` | 펜던트 | 코드 아이콘 |
| `pouch` | 요정 가루 주머니 | 코드 아이콘 |
| `lantern` | 반딧불 랜턴 | 코드 아이콘 |

## 3. UI 부품 (기획서 3.6, 2026-12-16 추가)

- 부품별 묘사(형태)와 PALETTE 블록은 생성 착수 시 작성한다. 재질·색감은 UI_MATERIAL을 따른다. 기획서와 이 시트에 없는 공통 모티프를 임의로 넣지 않는다 (art_style_guide 규칙 13).
- 형식: `9-slice` = 늘어나는 불투명 패널 / `액자형` = 가운데가 뚫린 9-slice 프레임 / `고정` = 1:1 단일 이미지 / `게이지` = 틀(`_frame`, 액자형)과 채움(`_fill`) 2장.
- 상태: `미생성` / `테스트` / `확정`. 확정 시 최종 프롬프트 전문을 아래 기록란에 남긴다.

### 3.1 1단계: 공통 부품

| 파일 | 부품 | 쓰이는 곳 | 형식 | 상태 |
|---|---|---|---|---|
| `ui_panel_base.png` | 기본 패널 | 모달, 카드, 정보 창 공용 | 9-slice | 테스트 (2026-12-16) |
| `ui_btn_primary.png` | 주 버튼 | 시작, 확인 등 주요 동작 | 9-slice | 테스트 (2026-12-16) |
| `ui_btn_secondary.png` | 보조 버튼 | 취소, 일반 메뉴 동작 | 9-slice | 테스트 (2026-12-16) |
| `ui_btn_danger.png` | 위험 버튼 | 포기, 판매, 초기화 | 9-slice | 테스트 (2026-12-16) |
| `ui_header_title.png` | 화면 제목 헤더 띠 | 각 화면 상단 제목 | 9-slice | 테스트 (2026-12-16) |
| `ui_panel_resource.png` | 재화 표시줄 틀 | 피로도, Gem 표시줄 | 9-slice | 테스트 (2026-12-16) |
| `ui_icon_stamina.png` | 피로도 아이콘 | 재화 표시줄, 소비 표기 | 고정 | 테스트 (2026-12-16) |
| `ui_icon_gem.png` | Gem 아이콘 | 재화 표시줄, 보상 표기 | 고정 | 테스트 (2026-12-16) |
| `ui_btn_home.png` | HOME 원형 버튼 (집 기호 포함) | 전투 외 모든 화면 | 고정 | 테스트 (2026-12-16) |
| `ui_btn_pause.png` | 일시정지 원형 버튼 (❚❚ 기호 포함) | 전투 화면 | 고정 | 테스트 (2026-12-16) |
| `ui_gauge_bar_frame.png` / `ui_gauge_bar_fill.png` | 가로 게이지 틀·채움 | HP 바, 퀘스트 진행 막대 등 공용 | 게이지 | 테스트 (2026-12-16) |

#### 1단계 공통 부품 프롬프트 블록 (2026-12-16 작성)

- **`ui_panel_base.png`** (9-slice, 1:1):
  - 부품 묘사: `A square rectangular ornate dialog panel box with thick beveled antique-gold outer frame, slim brushed-silver inner bevel line, small symmetrical antique-gold filigree scrollwork brackets tucked strictly at the four corners, and a smooth flat dark midnight royal-navy enamel interior. Plain empty center area, ornaments only at the four corners, straight undecorated edges between the corners.`
  - PALETTE: `Color palette: deep midnight royal navy, dark slate indigo, antique tarnished gold, brushed silver.`
- **`ui_btn_primary.png`** (9-slice, 가로형):
  - 부품 묘사: `A wide horizontal rectangular primary action button with thick beveled antique-gold metal border, subtle brushed-silver inner rim, small ornate antique-gold corner filigree clasps strictly at the four corners, and a rich deep royal-blue to indigo-violet satin enamel center face. Plain empty center area, ornaments only at the four corners, straight undecorated edges between the corners.`
  - PALETTE: `Color palette: rich royal blue, deep indigo-violet, antique tarnished gold, brushed silver.`
- **`ui_btn_secondary.png`** (9-slice, 가로형):
  - 부품 묘사: `A wide horizontal rectangular secondary action button with brushed antique-silver and muted-bronze beveled metal border, small understated corner rivets and filigree clasps strictly at the four corners, and a calm matte dark slate-navy enamel center face. Plain empty center area, ornaments only at the four corners, straight undecorated edges between the corners.`
  - PALETTE: `Color palette: dark slate navy, muted steel indigo, brushed antique silver, muted tarnished bronze.`
- **`ui_btn_danger.png`** (9-slice, 가로형):
  - 부품 묘사: `A wide horizontal rectangular danger action button with heavy tarnished antique-gold and dark bronze beveled border, sharp angular corner metal brackets strictly at the four corners, and a rich deep crimson-burgundy enamel center face. Plain empty center area, ornaments only at the four corners, straight undecorated edges between the corners.`
  - PALETTE: `Color palette: deep royal crimson, dark burgundy, tarnished antique gold, dark bronze.`
- **`ui_header_title.png`** (9-slice, 가로형):
  - 부품 묘사: `A wide horizontal decorative title banner strip with double beveled antique-gold top and bottom trim, ornate symmetrical antique-gold corner scroll finials strictly at the four corners, and a flat dark midnight royal-navy enamel center band. Plain empty center area, ornaments only at the four corners, straight undecorated edges between the corners.`
  - PALETTE: `Color palette: deep midnight royal navy, antique tarnished gold, brushed silver, dark slate indigo.`
- **`ui_panel_resource.png`** (9-slice, 가로형):
  - 부품 묘사: `A sleek compact horizontal resource counter bar frame with slim beveled antique-gold outer trim, tiny neat corner metal clasps strictly at the four corners, and a recessed very dark midnight-slate enamel center band. Plain empty center area, ornaments only at the four corners, straight undecorated edges between the corners.`
  - PALETTE: `Color palette: very dark midnight slate, deep navy, antique tarnished gold, subtle brushed silver.`
- **`ui_icon_stamina.png`** (고정 1:1, `LAYER_ICON_HEAD` 사용):
  - 대상 묘사: `A faceted stylized antique-gold and warm amber lightning bolt vitality emblem set inside a sleek beveled tarnished-gold metal edge trim, bold crisp iconic silhouette readable at tiny UI size.`
  - PALETTE: `Color palette: bright warm amber gold, burnished antique gold, dark bronze edge shading.`
- **`ui_icon_gem.png`** (고정 1:1, `LAYER_ICON_HEAD` 사용):
  - 대상 묘사: `A richly faceted classic diamond-cut royal sapphire and sky-cyan crystal gem with crisp bevel reflections and deep indigo internal shadow facets, bold iconic silhouette readable at tiny UI size.`
  - PALETTE: `Color palette: vivid sapphire blue, bright sky cyan, deep royal indigo, pale ice-blue facet highlights.`
- **`ui_btn_home.png`** (고정 1:1, `LAYER_UI_HEAD`에서 `no symbols` 제외):
  - 부품 묘사: `A circular medallion button with a thick beveled antique-gold metal ring rim, four tiny cardinal notches on the rim, a rich matte midnight royal-navy enamel circular face, and a crisp bold embossed antique-gold classic house silhouette symbol centered cleanly inside.`
  - PALETTE: `Color palette: deep midnight royal navy, antique tarnished gold, brushed silver highlights.`
- **`ui_btn_pause.png`** (고정 1:1, `LAYER_UI_HEAD`에서 `no symbols` 제외):
  - 부품 묘사: `A circular medallion button with a thick beveled antique-gold metal ring rim, four tiny cardinal notches on the rim, a rich matte midnight royal-navy enamel circular face, and two crisp bold embossed antique-gold vertical rectangular pause bars centered symmetrically inside.`
  - PALETTE: `Color palette: deep midnight royal navy, antique tarnished gold, brushed silver highlights.`
- **`ui_gauge_bar_frame.png`** (게이지 틀, 액자형, 가로형):
  - 부품 묘사: `A sleek horizontal rectangular progress gauge bar frame with beveled antique-gold metal border and small brushed-silver corner clasps. Hollow open frame: only the border is drawn, the inside of the frame is completely open with the plain white background showing through, ornaments only at the four corners, straight undecorated edges between the corners.`
  - PALETTE: `Color palette: antique tarnished gold, brushed silver, dark bronze inner bevel.`
- **`ui_gauge_bar_fill.png`** (게이지 채움, 가로형):
  - 부품 묘사: `A clean flat horizontal rectangular progress bar fill strip with rich painted warm amber-gold metallic beveled surface texture and a crisp dark ink outline, completely uniform straight horizontal middle from left to right with no corner ornaments so it can be clipped smoothly to any width.`
  - PALETTE: `Color palette: rich warm amber gold, burnished honey gold, deep bronze-gold bottom bevel shading.`

### 3.2 2단계: 아웃게임 화면별 부품

| 파일 | 부품 | 쓰이는 곳 | 형식 | 상태 |
|---|---|---|---|---|
| `ui_btn_lobby_menu.png` | 로비 메뉴 버튼 | 로비 (일반 전투, 무한 전투, 캐릭터 등) | 9-slice | 미생성 |
| `ui_panel_stage_card.png` | 스테이지 카드 | 스테이지 선택 | 9-slice | 미생성 |
| `ui_panel_party_slot.png` | 편성 슬롯 | 편성 | 9-slice | 미생성 |
| `ui_panel_codex_tile.png` | 도감 타일 | 캐릭터 도감 | 9-slice | 미생성 |
| `ui_panel_summon_banner.png` | 소환 배너 | 소환 | 9-slice | 미생성 |
| `ui_panel_quest_row.png` | 퀘스트 행 | 퀘스트 | 9-slice | 미생성 |
| `ui_panel_result.png` | 결과 박스 | 결과 화면 | 9-slice | 미생성 |

### 3.3 3단계: 전투 HUD 부품

| 파일 | 부품 | 쓰이는 곳 | 형식 | 상태 |
|---|---|---|---|---|
| `ui_header_battle.png` | 진행 헤더 틀 | 상단 STAGE / TARGET / TYPE | 9-slice | 미생성 |
| `ui_gauge_monster_hp_frame.png` / `_fill.png` | 몬스터 HP 바 | 몬스터 필드 | 게이지 | 미생성 |
| `ui_gauge_player_hp_frame.png` / `_fill.png` | 플레이어 HP 바 | 플레이어 필드 | 게이지 | 미생성 |
| `ui_panel_partner.png` | 동료 세로 패널 틀 | 컨트롤 존 좌우 (컷인 크롭 위에 덧씌움) | 액자형 | 미생성 |
| `ui_gauge_energy_frame.png` / `_fill.png` | 동료 에너지 게이지 (세로) | 동료 패널 | 게이지 | 미생성 |
| `ui_panel_combo.png` | 콤보 표시 틀 | 상단 몬스터 정보 영역, 밧줄 타이머 아래 가운데 (2026-12-13 UI 개편 `balance.js` comboY) | 9-slice | 미생성 |

### 3.4 확정 프롬프트 기록

(없음)
