# 그래픽 에셋 작업 인계서 (2026-12-16)

> 다른 PC(메인 작업 PC) 또는 다음 세션에서 Claude Code / Antigravity 어느 쪽으로든 작업을 바로 이어서 진행하기 위한 현황 기록입니다.
> 모든 에셋 규격과 개별 체크리스트의 정본은 `docs/art_style_guide.md`와 `docs/art_prompts/*.md`입니다.

---

## 1. 작업 중단 시점 및 사유

- **중단 시각:** 2026-12-16 16:29 (원격 작업 PC)
- **직전 진행 작업:** 트랙 B(Antigravity)로 UI 1단계 공통 부품 12장 + 4스테이지 몬스터 2종 생성 완료 후, 5스테이지 미생성 몬스터 3종(`page_imp`, `void_wraith`, `void_bug`) 생성 착수
- **중단 사유:** Antigravity 이미지 생성 모델 할당량 소진 (`HTTP 429 RESOURCE_EXHAUSTED` / `503 UNAVAILABLE`, 2026-12-16 20:45 KST경 리셋 예정). 5스테이지 3종 파일은 아직 생성되지 않음.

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
| `docs/art_prompts/bosses.md` | 스테이지 배경 5종 + 보스 5종(P1~P3, 총 15장) 영문 프롬프트 블록 전체 작성 완료 |
| `docs/art_prompts/partners.md` | 미생성 동료 백뷰 8인(록사나~다온)의 5블록 구조(`POSE_BATTLE_BACK`, `IDENTITY_BACK`, `OUTFIT_BACK`) 작성 완료 |

---

## 4. 카테고리별 에셋 진행 현황

| 분류 | 시트 문서 | 확정 | 테스트(검수 대기) | 폐기 예정(재생성) | 미생성 | 비고 |
|---|---|---|---|---|---|---|
| 몬스터 15종 | `docs/art_prompts/monsters.md` | 0 | 2 (`homunculus_guard`, `twin_hound`) | 10 (`moss_pebble` ~ `lab_rat`) | 3 (`page_imp`, `void_wraith`, `void_bug`) | 15종 프롬프트 완료 |
| UI 1단계 (공통) | `docs/art_prompts/ui.md` | 0 | 12 (전체) | 0 | 0 | 검수·확정 후 코드 반영 가능 |
| UI 2단계 (아웃게임) | `docs/art_prompts/ui.md` | 0 | 0 | 0 | 7 | 프롬프트 미작성 (`UI_MATERIAL` 유지) |
| UI 3단계 (전투 HUD) | `docs/art_prompts/ui.md` | 0 | 0 | 0 | 9 (6항목) | 프롬프트 미작성 (`UI_MATERIAL` 유지) |
| 스테이지 배경 | `docs/art_prompts/bosses.md` | 0 | 0 | 0 | 5 | 프롬프트 완료 (9:16, `--rembg` 미사용) |
| 스테이지 보스 | `docs/art_prompts/bosses.md` | 0 | 0 | 0 | 15 (5종 × P1~P3) | 프롬프트 완료 (P2/P3은 P1 첨부) |
| 동료 컷인 | `docs/art_prompts/partners.md` | 11 | 0 | 0 | 0 | 완료 |
| 동료 전투 백뷰 | `docs/art_prompts/partners.md` | 3 (카스미·에이다·비요른) | 0 | 0 | 8 (록사나~다온) | 프롬프트 완료 (첨부 없음 5블록 + 좌우 반전본) |

---

## 5. 다음 PC / 다음 세션 재개 순서

이어서 작업할 때는 아래 순서대로 진행하면 됩니다. (사용자가 트랙 A/B 중 사용할 경로를 지정)

1. **5스테이지 미생성 몬스터 3종 생성** (`assets/monsters/`) — *(직전 중단 지점)*
   - `monster_page_imp.png`: `fairy_base.png` 화풍 참고 첨부 + **규칙 1 날개 복사 금지 문구 포함** (`Do not copy the wings of the attached image; draw the wings exactly as described in the text.`)
   - `monster_void_wraith.png`: `fairy_base.png` 화풍 참고 첨부
   - `monster_void_bug.png`: `fairy_base.png` 화풍 참고 첨부
   - 모두 1:1 정사각형, 흰 배경 생성 후 배경 제거(`--rembg`), 저장 후 `docs/art_prompts/monsters.md` 체크리스트 갱신.
2. **몬스터 1~4스테이지 폐기 대상 10종 재생성 (파일 덮어쓰기 교체)** (`moss_pebble` ~ `lab_rat`)
   - `docs/art_prompts/monsters.md`의 수정 완료된 프롬프트 블록 사용 (`fairy_base.png` 첨부, `spark_bat`·`storm_harpy`·`thunder_griffon` 등 날개 개체는 날개 복사 금지 문구 포함 권장).
3. **보스 5종(15장) + 배경 5종 생성** (`docs/art_prompts/bosses.md`)
   - 배경(`bg_stage_1~5.png`): 9:16, `--rembg` 미사용 (워터마크 확인 필요). 2026-12-16 세로 반복 스크롤용 부감 시점으로 프롬프트 교체, 생성 후 위아래 끝 이음매 확인 (`bosses.md` 3장).
   - 보스(`boss_N_phase_1~3.png`): P1은 `fairy_base.png` 첨부, P2·P3은 P1 이미지(`boss_N_phase_1.png`) 첨부.
4. **동료 백뷰 8인 생성** (`docs/art_prompts/partners.md`)
   - 첨부 없이 5블록 텍스트 전용 생성 후, 좌우 반전본과 함께 `_left.png` / `_right.png` 쌍으로 저장.
5. **UI 2단계(7종) · 3단계(9장) 프롬프트 작성 및 생성** (`docs/art_prompts/ui.md`)
   - `UI_MATERIAL` 공통 블록 유지, 액자형 프레임(`ui_panel_partner`, `*_frame`)은 중앙 흰 배경 유지 문구 적용.
6. **전체 에셋 생성 완료 후 플레이 테스트 및 일괄 검수·수정**
   - 모든 이미지가 갖춰진 뒤 실제 게임 플레이 테스트를 통해 품질·규격·비율을 확인하고 필요한 에셋만 수정·확정.

---

## 6. 다른 PC에서 작업 시 환경 주의사항

- `CLAUDE.local.md`는 `.gitignore` 대상이므로 새 PC에 복사되지 않습니다. 트랙 A(`asset_bridge.py`) 또는 로컬 `rembg` 후처리 시 새 PC의 Python 3.13 + `rembg[cpu]` 경로를 확인하세요 (`CLAUDE.md` 3항).
- 작업이 모두 완료되어 이 인계서가 더 이상 필요 없어지면 삭제해도 됩니다.
