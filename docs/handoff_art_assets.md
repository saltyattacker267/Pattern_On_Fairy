# 그래픽 에셋 작업 인계서 (2026-12-24 갱신)

> 어느 PC, 어느 세션에서든 "이어서 진행해줘"라고 하면 0번 항목부터 읽습니다 (`CLAUDE.md` 5장). 코드 작업 목록은 `docs/handoff_code.md`에 있습니다.
> 어느 PC에서든 Claude Code / Antigravity 어느 쪽으로든 작업을 바로 이어서 진행하기 위한 현황 기록입니다.
> 모든 에셋 규격과 개별 체크리스트의 정본은 `docs/art_style_guide.md`와 `docs/art_prompts/*.md`입니다.

---

## 0. 최신 상태 (2026-12-24)

### 지금 할 일

1. **UI 2·3단계 나머지 12장 생성 → STOP 8.** 1~4번은 확정했고 5번부터 남았다 (할당량 초과로 중단, 2026-12-24 14:28 이후 재개 가능. 아래 메시지를 그대로 다시 보내면 이어진다). 백뷰는 확인할 요소가 많아 뒤로 미루고 UI를 먼저 한다 (2026-12-24 사용자 요청). 지시서와 진행표: `docs/art_prompts/batch_ui_rest.md`.
   - 사용자가 agy(Antigravity)에 보낼 메시지 (그대로 복사):
     ```
     docs/art_prompts/batch_ui_rest.md 파일을 읽고, 진행표에서 "미생성"인 항목을 위에서부터 순서대로 작업 규칙에 따라 생성해줘.

     - 모두 12장이야. 1장씩 순서대로, 에셋당 1회만 생성해. 서브에이전트에도 1회 생성 후 바로 반환하도록 지시해.
     - 프롬프트는 3장의 전문을 그대로 쓰고, 이미지는 첨부하지 마. 비율은 진행표에 적힌 대로 해.
     - 배경 제거는 rembg가 설치된 Python 3.13으로 해. 이 PC의 경로는 C:\Users\김준\myenv_313\Scripts\python.exe 야. 시작하기 전에 rembg를 불러올 수 있는지 먼저 확인하고, 안 되면 생성하지 말고 알려줘.
     - 1장을 저장할 때마다 바로 진행표를 "완료"로 바꿔.
     - 할당량 초과(429)가 나오면 재시도하지 말고 멈춘 뒤 중단 기록에 적고 알려줘.
     - 12장이 끝나면 STOP 8로 멈춰. 다음 에셋 생성, 다른 문서나 코드 수정, 커밋, 푸시는 하지 마.
     ```
   - 생성되면 Claude Code가 검수한다: 액자형 가운데가 투명한지, 변에 장식이 없어 9-slice로 늘려도 깨지지 않는지, 게이지 채움이 액자 없이 띠만 나왔는지, 앞선 16장과의 통일감과 바탕 밝기, 실제 화면에 얹은 합성.
   - STOP 8 통과 후 파일럿 4장까지 16장을 게임에 한 번에 연결한다 (계획 보고와 승인 먼저, `docs/handoff_code.md`).
2. **(보류) 록사나 전투 백뷰 파일럿 1장 생성 → STOP 5.** 사용자가 백뷰를 검수할 여유가 있을 때 시작한다. 지시서와 진행표: `docs/art_prompts/batch_back_pilot.md`.
   - 사용자가 agy(Antigravity)에 보낼 메시지 (그대로 복사):
     ```
     docs/art_prompts/batch_back_pilot.md 파일을 읽고, 진행표의 battle_back_roxana 1장을 작업 규칙에 따라 생성해줘.

     - 1회만 생성해. 서브에이전트에도 1회 생성 후 바로 반환하도록 지시해.
     - 프롬프트는 3장의 전문을 그대로 쓰고, 이미지는 첨부하지 마. 비율은 세로 3:4야.
     - 배경 제거는 rembg가 설치된 Python 3.13으로 해. 이 PC의 경로는 C:\Users\김준\myenv_313\Scripts\python.exe 야. 시작하기 전에 rembg를 불러올 수 있는지 먼저 확인하고, 안 되면 생성하지 말고 알려줘.
     - 저장하면 바로 진행표를 "완료"로 바꿔.
     - 할당량 초과(429)가 나오면 재시도하지 말고 멈춘 뒤 중단 기록에 적고 알려줘.
     - 끝나면 STOP 5로 멈춰. 다른 동료 생성, 다른 문서나 코드 수정, 커밋, 푸시는 하지 마.
     ```
   - 다른 PC에서는 Python 경로가 다를 수 있다 (예: `C:\Users\kjblu\AppData\Local\Python\pythoncore-3.13-64\python.exe`).
   - 생성되면 Claude Code가 검수한다: 비율과 투명 배경, 얼굴이 보이지 않는지, 날개 뿌리와 화살통·활이 읽히는지, 기존 백뷰 3인과 나란히 놓았을 때 크기·화풍이 맞는지.
   - 승인되면 고개 방향에 맞춰 `assets/characters/partners/battle_back_roxana_left.png` / `_right.png`(좌우 반전본)로 저장하고 `docs/art_prompts/partners.md`에 기록한다.
3. **STOP 5 통과 후:** 나머지 동료 7인 지시서를 만들어 STOP 6까지 진행한다 (기획서 1.5).
4. **사용자 결정 필요:** 폐기한 옛 배경 `assets/backgrounds/bg_stage_1~5.png` 5장. 새 배경이 모두 승인되어 삭제할 수 있지만 아직 지우지 않았다.
5. **코드 작업을 하려면** `docs/handoff_code.md`에서 고른다. 이미지 작업과 따로 진행할 수 있다.

작업 방식: Claude가 `docs/art_prompts/batch_*.md` 지시서 작성 → 사용자가 agy에 한 줄 명령 → agy는 생성만 → Claude가 검수 → 사용자 승인 → 기록·커밋. 조금 아쉬운 이미지는 여유가 있을 때 다시 만들고 넘어간다.

### 지금까지의 기록

- **트랙 C 추가: Google AI Studio API** — `gemini_api_bridge.py` (환경 변수 `GEMINI_API_KEY`, Python 3.13에 `google-genai` 설치 필요, `gemini-3-pro-image`, 1:1). 현재 API 월 지출 한도 초과(429) 상태로 미사용.
- **보스 파일럿(골렘 4장) 2차 생성 완료 (2/2 마지막 회차) → STOP 1 통과.** 트랙 B(Antigravity `image-generator` 1:1, 1장씩 1회 생성 + 로컬 `myenv_313` `rembg` 배경 제거)로 `boss_1_struct_joint.png`, `boss_1_struct_segment_h.png`, `boss_1_struct_segment_v.png`, `boss_1_groggy.png` 4장을 덮어씀. 1차 파일 4장은 `assets/_raw/*_v1.png`로 백업, 2차 배경 제거 전 원본 4장은 `assets/_raw/*_v2.png`로 저장. 세부 검수 메모는 `docs/art_prompts/bosses.md` 5장 체크리스트 아래 2026-12-23 기록 참조.
- **STOP 1 통과 (2026-12-23 사용자 승인).** 꺾임 조각 불필요, `segment_h`는 코드에서 72%로 축소해 사용.
- **보스 나머지 13장 생성 완료 → STOP 2 통과 (2026-12-23 사용자 승인).** 기록과 코드 배율: `docs/art_prompts/bosses.md` 5장.
- **배경 파일럿 3장 → STOP 3 통과 (2026-12-23 사용자 승인).** 기록: `docs/art_prompts/bosses.md` 5장.
- **배경 나머지 22장 → STOP 4 통과 (2026-12-24 사용자 승인).** 3·4스테이지 바닥은 이음매 보정본으로 교체했다. 기록: `docs/art_prompts/bosses.md` 5장, 코드 반영 항목: `docs/handoff_code.md`.
- **UI 2·3단계 파일럿 4장 → STOP 7 통과 (2026-12-24 사용자 승인).** 게이지 채움은 액자까지 그려져 안쪽 띠만 잘라 썼고, 채움 전용 재질 블록 `UI_MATERIAL_FILL`을 추가했다. 기록: `docs/art_prompts/ui.md` 3.4.

---

## 1. 작업 중단 시점 및 사유

- **중단 시각:** 2026-12-17 14:18
- **직전 진행 작업:** 트랙 B(Antigravity)로 보스 잔여분 중 5장 추가 생성·배경 제거 완료 (`boss_1_phase_2`, `boss_1_phase_3`, `boss_2_phase_3`, `boss_3_phase_2`, `boss_3_phase_3`) → **1~3스테이지 보스 P1~P3 전체 완료**, 누적 보스 11/15장 완료(검수 대기)
  - 참고 (이전 오전 세션): 몬스터 15종 전체 완료, 스테이지 배경 부감 5종 `bg_stage_1~5.png` 폐기 표기, 보스 P1 5종 + `boss_2_phase_2` 완료.
- **중단 사유:** Antigravity 이미지 생성 모델 주간 할당량 소진 (`HTTP 429 RESOURCE_EXHAUSTED`, 약 **140시간 26분** 후인 **2026-12-23 10:44 KST경** 리셋 예정).
  - 보스 15장 중 4·5스테이지 P2/P3 4장 미생성, 신규 3D 백뷰 원근 배경 25장 미생성.
  - 즉시 작업을 이어가려면 트랙 A(`asset_bridge.py` + Gemini 웹)로 전환하여 진행 가능.
  - 추후 트랙 B 재개 시 유의: `image-generator` 서브에이전트가 자체 포즈 보정 재시도로 1에셋당 2회 이상 호출하면 할당량이 빠르게 소진되므로, 일괄 플레이 테스트 검수 방침에 맞춰 **1회 생성 후 즉시 반환**하도록 지시하는 것이 유리함.

---

## 2. 커밋 시 반영할 사용자 결정 사항 (2026-12-16)

현재 워크스페이스에 생성된 미추적(untracked) PNG가 총 24장 있습니다.

1. **폐기 예정 테스트 이미지 10장 (`assets/monsters/`) — 임시 포함 커밋**
   - 파일: `monster_moss_pebble.png`, `monster_gargoyle_sentinel.png`, `monster_mossthorn_boar.png`, `monster_spark_bat.png`, `monster_storm_harpy.png`, `monster_thunder_griffon.png`, `monster_toadstool_mite.png`, `monster_shadow_mantis.png`, `monster_bog_jumper.png`, `monster_lab_rat.png`
   - 사유: 오전(10:46~11:14) 1차 생성본으로 **규칙 13** 위반(호박색 눈·보라 균열 포함)에 따라 `docs/art_prompts/monsters.md`에 폐기 예정·재생성 필요로 표기됨.
   - **사용자 결정:** 삭제하지 않고 **임시로 포함하여 커밋**한다. 추후 재생성 시 파일을 덮어쓰는 방식으로 교체한다.
2. **신규 테스트 이미지 14장 — 일괄 생성 후 플레이 테스트 시 검수**
   - `assets/ui/` 12장 (UI 1단계 공통 부품 전체): `ui_panel_base`, `ui_btn_primary`, `ui_btn_secondary`, `ui_btn_danger`, `ui_header_title`, `ui_panel_resource`, `ui_icon_stamina`, `ui_icon_gem`, `ui_btn_home`, `ui_btn_pause`, `ui_gauge_bar_frame`, `ui_gauge_bar_fill`
   - `assets/monsters/` 2장 (4스테이지 수정 프롬프트 기준): `monster_homunculus_guard.png`, `monster_twin_hound.png`
   - **사용자 결정:** 개별 검수·확정은 보류하고 그대로 커밋한다. **모든 이미지가 생성된 뒤 실제 플레이 테스트를 하면서 일괄 검수·수정**한다.

---

## 3. 문서·프롬프트 정비 완료 현황

아래 문서 수정은 완료되어 있으며, 바로 생성에 쓸 수 있는 상태입니다.

| 파일 | 반영 내용 |
|---|---|
| `CLAUDE.md` | 에셋 생성 투트랙(트랙 A Asset Bridge / 트랙 B Antigravity) 규약 추가 |
| `docs/pattern_on_fairy_plan.md` | 3.6 그래픽 UI 원칙(9-slice, 액자형 프레임, 글자 미포함·원형 버튼 기호 예외, 1~3단계 제작 순서) 추가 |
| `docs/art_style_guide.md` | 투트랙 설명, `STYLE_BASE_UI`, 1.2.2 UI 부품 조합 규칙, **규칙 13**(획일적 공통 요소 금지·개체별 국소 공허 표현) 추가 |
| `docs/art_prompts/monsters.md` | 몬스터 15종 전체 IDENTITY / PALETTE / POSE를 규칙 13 + 1:1 정면 중립 자세로 갱신 완료 |
| `docs/art_prompts/ui.md` | `LAYER_UI_HEAD`, `UI_MATERIAL`(미드나이트 로열 네이비 법랑 + 앤티크 골드·브러시드 스틸 베벨) 확정, 1단계 12장 프롬프트 작성 완료 |
| `docs/art_prompts/bosses.md` | 스테이지 배경 3분할(하늘·바닥·장식 3종, 스테이지당 5장, 2026-12-17 교체) + 보스 5종(P1~P3, 총 15장) 영문 프롬프트 블록 전체 작성 완료 |
| `docs/art_prompts/partners.md` | 미생성 동료 백뷰 8인(록사나~다온)의 5블록 구조(`POSE_BATTLE_BACK`, `IDENTITY_BACK`, `OUTFIT_BACK`) 작성 완료 |

---

## 4. 카테고리별 에셋 진행 현황

| 분류 | 시트 문서 | 확정 | 테스트(검수 대기) | 폐기 예정(재생성) | 미생성 | 비고 |
|---|---|---|---|---|---|---|
| 몬스터 15종 | `docs/art_prompts/monsters.md` | 0 | 15 (전체) | 0 | 0 | 15종 전체 생성 완료 (검수 대기) |
| UI 1단계 (공통) | `docs/art_prompts/ui.md` | 0 | 12 (전체) | 0 | 0 | 검수·확정 후 코드 반영 가능 |
| UI 2단계 (아웃게임) | `docs/art_prompts/ui.md` | 6 | 0 | 0 | 1 | 지시서 `batch_ui_rest.md` |
| UI 3단계 (전투 HUD) | `docs/art_prompts/ui.md` | 2 | 0 | 0 | 7 | 지시서 `batch_ui_rest.md` |
| 스테이지 배경 | `docs/art_prompts/bosses.md` | 25 (하늘 5 + 바닥 5 + 장식 15) | 0 | 5 (옛 부감 `bg_stage_1~5.png`, 삭제 대상) | 0 | 2026-12-24 STOP 4 통과 |
| 스테이지 보스 | `docs/art_prompts/bosses.md` | 0 | 8 (아이들 5 + 연출용 3, 옛 생성본 이름 변경) | 0 | 그로기 5 + 구조물 조각 11 | 2026-12-21 보스 전투 개편(기획서 4.6): 페이즈 궤적 자세 방식 폐기, 옛 3장 삭제, 4·5스테이지 P2/P3 생성 취소 |
| 동료 컷인 | `docs/art_prompts/partners.md` | 11 | 0 | 0 | 0 | 완료 |
| 동료 전투 백뷰 | `docs/art_prompts/partners.md` | 3 (카스미·에이다·비요른) | 0 | 0 | 8 (록사나~다온) | 프롬프트 완료 (첨부 없음 5블록 + 좌우 반전본) |

---

## 5. 다음 PC / 다음 세션 재개 순서

> **2026-12-21 변경: 작업 순서와 확인 지점(STOP)은 기획서 1.5가 정본이다.** 아트 담당은 기획서 1.5의 STOP에서 반드시 멈추고 사용자 확인을 받는다. 다음 작업은 **보스 파일럿(골렘 4장) → STOP 1** 또는 **배경 파일럿(1스테이지 3장) → STOP 3**이다. UI 2·3단계는 파일럿 4장 → STOP 7부터 진행한다. 아래 목록은 옛 기록이며, 기획서 1.5와 다르면 기획서 1.5를 따른다.

이어서 작업할 때는 아래 순서대로 진행하면 됩니다. (사용자가 트랙 A/B 중 사용할 경로를 지정)

1. ~~**5스테이지 미생성 몬스터 3종 생성**~~ — **완료 (2026-12-16 22:34)**
2. ~~**몬스터 3스테이지 잔여 1종(`shadow_mantis`) 재생성**~~ — **완료 (2026-12-17 09:08)**
   - 참고: `monster_bog_jumper.png`는 1차 생성본으로 저장됨(추후 일괄 플레이 테스트 시 뒷다리 주변 미세 잔상·복부 문양 검수 대상).
3. ~~**보스 잔여 4장 생성**~~ — **취소 (2026-12-21 보스 전투 개편, 기획서 4.6).** 다음 보스 작업은 `docs/art_prompts/bosses.md` 4.6 구조물 STRUCT 블록으로 골렘 조각 3장 파일럿을 먼저 생성해 사용자 승인을 받는 것이다. 그로기 POSE는 컨셉 미정이므로 생성하지 않는다. 아래는 옛 기록이다.
   - (옛 기록) 보스 잔여 4장 생성 (`docs/art_prompts/bosses.md`) — *(직전 중단 지점, 1~3스테이지 보스 9장 + 4·5스테이지 P1 2장 = 총 11장 완료)*
   - 미생성 4장: `boss_4_phase_2`, `boss_4_phase_3`, `boss_5_phase_2`, `boss_5_phase_3`
   - 모두 해당 보스의 P1 이미지(`boss_N_phase_1.png`) 첨부 + 성장 지시문, 1:1 정사각형, 흰 배경 생성 후 배경 제거.
   - 참고(일괄 검수 대상): `boss_1_phase_3`(ㄷ자보다 정면 돌격/오른팔 치켜듦 구도에 가까움), `boss_2_phase_3`(몸통 Z 대각선 약함·번개 발광 테두리)는 2차 재시도 중 할당량 소진으로 1차 생성본을 저장함. 플레이 테스트 시 궤적 시인성 확인.
4. **스테이지 배경 25장 새로 생성** (`docs/art_prompts/bosses.md` 3장, 2026-12-17 변경)
   - 사용자 의도는 3D 백뷰 원근 배경이다 (기획서 3.4). 2026-12-16 부감 세로 반복 블록은 Claude Code가 잘못 해석해 작성한 것이었고, 그 생성본 `bg_stage_1~5.png` 5장은 평면 지도처럼 보이고 대칭 반복 무늬가 있어 폐기한다. 새 에셋이 확정되면 삭제한다.
   - 스테이지마다 하늘 `bg_stage_N_sky.png`(16:9, 배경 제거 없음), 바닥 `bg_stage_N_ground.png`(1:1, 위아래·좌우 반복, 배경 제거 없음), 장식 `bg_prop_N_[이름].png` 3종(3:4, 배경 제거)을 만든다. 첨부 이미지 없이 텍스트만으로 생성한다.
   - 바닥은 생성 후 2×2로 이어 붙여 이음매와 대칭·만화경 무늬를 확인한다. 이음매만 어긋나면 기존 후처리를 위아래·좌우에 적용하고, 대칭·반복 무늬가 보이면 다시 생성한다 (`docs/art_style_guide.md` 1.2).
5. **동료 백뷰 8인 생성** (`docs/art_prompts/partners.md`)
   - 첨부 없이 5블록 텍스트 전용 생성 후, 좌우 반전본과 함께 `_left.png` / `_right.png` 쌍으로 저장.
6. **UI 2단계(7종) · 3단계(9장) 프롬프트 작성 및 생성** (`docs/art_prompts/ui.md`)
   - `UI_MATERIAL` 공통 블록 유지, 액자형 프레임(`ui_panel_partner`, `*_frame`)은 중앙 흰 배경 유지 문구 적용.
7. **전체 에셋 생성 완료 후 플레이 테스트 및 일괄 검수·수정**
   - 모든 이미지가 갖춰진 뒤 실제 게임 플레이 테스트를 통해 품질·규격·비율을 확인하고 필요한 에셋만 수정·확정.

---

## 6. 다른 PC에서 작업 시 환경 주의사항

- `CLAUDE.local.md`는 `.gitignore` 대상이므로 새 PC에 복사되지 않습니다. 트랙 A(`asset_bridge.py`) 또는 로컬 `rembg` 후처리 시 새 PC의 Python 3.13 + `rembg[cpu]` 경로를 확인하세요 (`CLAUDE.md` 3항).
- 이 인계서의 0번 항목은 작업을 이어가는 기준이므로 삭제하지 않습니다 (`CLAUDE.md` 5장).
