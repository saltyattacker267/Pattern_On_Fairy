# 스테이지 보스 5종 및 배경 - 캐릭터 시트

- 보스 저장 폴더: `assets/bosses/` (파일 규격, 2026-12-21 변경: 아이들 `boss_[스테이지]_idle.png`, 그로기 `boss_[스테이지]_groggy.png`, 연출용 `boss_[스테이지]_extra_[이름].png`, 구조물 매듭 `boss_[스테이지]_struct_joint.png`, 구조물 선분 `boss_[스테이지]_struct_segment.png` (골렘만 `_segment_h` / `_segment_v`). 이전 `boss_[스테이지]_phase_[1~3].png` 규격 폐기)
- 배경 저장 폴더: `assets/backgrounds/` (파일 규격: `bg_stage_[스테이지]_sky.png`, `bg_stage_[스테이지]_ground.png`, `bg_prop_[스테이지]_[이름].png`, 2026-12-17 변경)
- 보스 시점: `VIEW_MONSTER` / 배경: 가이드 1.2 배경 조합 (3D 백뷰 원근 3분할)
- 공통 블록 및 작업 규칙은 `docs/art_style_guide.md`, 궤적/기믹/연출 규칙은 기획서 3.5 및 6장을 따른다.
- 보스별 IDENTITY / PALETTE 영문 블록은 생성 착수 시 작성한다.
- 노드 번호는 숫자패드 배치(윗줄 `7 8 9`, 가운데 `4 5 6`, 아랫줄 `1 2 3`)를 따른다 (2026-12-10 변경, 기획서 상단 참조).
- 보스 전투 방식 (2026-12-21 사용자 결정, 기획서 4.6): 보스 일러스트는 궤적을 표현하지 않는다. 패턴 구간에는 흐릿한 보스가 필드를 튕겨 다니고, 앞에 나온 구조물이 궤적 모양을 그린다. HP가 페이즈 기준선에 닿으면 구조물이 사라지고 선명한 그로기 이미지로 바뀐다.
- 일러스트 원칙: 아이들, 그로기, 연출용 모두 동일 IDENTITY를 유지하고, 필드 2×2 칸에 들어가는 1:1 정사각형으로 그린다. 2×2 규격만 맞으면 연출용 일러스트를 상황에 따라 추가로 쓸 수 있다.
- 페이즈 분노 표현: 보스 이미지를 페이즈별로 바꾸지 않고, 구조물 발광 강화(코드)로 표현한다. 이전 페이즈 이미지 원칙(2026-12-12, 페이즈마다 몸집이 커지는 P1~P3 3장)은 폐기한다.

---

## 1. 보스 목록

| 스테이지 | 지역 | 보스 | 컨셉 | 기믹 |
|---|---|---|---|---|
| 1 | 이끼 덮인 고성 정원 | 골렘 타이탄 | 폐허가 된 요정 요새의 고대 석상 수호자. 가슴의 공허 균열로 폭주 | 좌우 반전 |
| 2 | 뇌운의 절벽 섬 | 스톰 와이번 | 요정 기병의 비룡이 공허에 물들어 폭풍을 부름 | 측면 강습 |
| 3 | 독안개 늪 | 스파이더 퀸 | 공허의 알을 품은 늪의 거대 여왕 거미 | 매달려 회전 |
| 4 | 버려진 연금술 공방 | 키메라 비스트 | 왕실 연금술사의 실험체(사자/뱀/박쥐 날개)가 공허 촉매로 거대화 | 쌍두 연격 + 도약 |
| 5 | 공허에 잠긴 요정 왕궁 | 아케인 오버로드 | 금지된 마도서와 융합한 공허의 군주 (최종 보스) | 은폐 + 종합 |

## 2. 보스 구조물 및 페이즈별 궤적 (2026-12-21 변경)

구조물은 보스 정체성과 연결된 소재 1종이며, 노드 위 **매듭**과 노드 사이 **선분** 조각으로 조립한다 (가이드 1.2.3, 기획서 1.4·4.6). 3페이즈 모두 같은 구조물 세트를 쓰고 발광 강도만 코드로 올린다.

| 보스 | 구조물 소재 | 매듭 (노드 위) | 선분 (노드 사이) | P1 궤적 | P2 궤적 | P3 궤적 |
|---|---|---|---|---|---|---|
| 골렘 타이탄 | 무너진 요새의 석조 성벽 | 석조 기둥 머리 | 성벽 (가로·세로 2장) | ㅣ자 `7-4-1` | L자 `7-4-1-2-3` | ㄷ자 `9-8-7-4-1-2-3` |
| 스톰 와이번 | 번개 줄기 | 번개 방전 구체 | 번개 줄기 | 낙뢰 `8-5-2` | 활공 `4-7-8-9-6` | 번개 Z자 `7-8-9-5-1-2-3` |
| 스파이더 퀸 | 거미줄 실 | 거미줄 매듭 | 굵은 거미줄 실 | 독니 `1-5-9` | 다리 `4-5-6-3-2` | 오각 거미줄 `8-4-1-2-3-6-8` (닫힘) |
| 키메라 비스트 | 실험체 구속 사슬 | 족쇄 고리 | 황동 사슬 | 심장 박동 `4-5-9` | 갈고리 발톱 `7-8-9-6-3` | 연속 도약 N자 `1-4-7-5-3-6-9` |
| 아케인 오버로드 | 금빛 룬 마법진 선 | 룬 원판 | 룬 문양 띠 | 왜곡 코어 `7-5-3-6` | 마도서 펼침 M자 `1-4-7-5-9-6-3` | 나선 마법진 `7-8-9-6-3-2-1-4-5` |

- 키메라 비스트는 사용자 결정(2026-12-21)으로 구속 사슬을 쓴다 (대안이던 공허 촉매 유리관은 미채택).
- 이전 "페이즈별 외형" 표(자세로 궤적을 표현하는 P1~P3 외형 변화)는 2026-12-21 폐기했다. 3×3 그리드를 겹쳐 검증한 결과 11장 중 2~3장만 궤적이 읽혔다 (기획서 1.4 변경 사유).

---|---|---|---|---|
| 골렘 타이탄 | P1 | ㅣ자 | `7-4-1` | 여유 상태: 한쪽에 우뚝 선 석상 기둥 자세 (반전 시 반대쪽으로 무게 중심 이동) |
| | P2 | L자 | `7-4-1-2-3` | 분노: 몸을 낮추고 방패 팔을 바닥에 내린 L자 자세 |
| | P3 | ㄷ자 | `9-8-7-4-1-2-3` | 격노: 양팔을 크게 벌려 몸 전체로 ㄷ자 테두리를 이룬 거대한 전신 |
| 스톰 와이번 | P1 | 낙뢰 | `8-5-2` | 여유 상태: 날개를 접고 머리부터 꼬리까지 세로로 선 자세 |
| | P2 | 활공 | `4-7-8-9-6` | 분노: 양 날개를 ∩ 아치로 펼친 활공 자세 |
| | P3 | 번개 Z자 | `7-8-9-5-1-2-3` | 격노: 날개를 최대로 펴고 Z자 번개를 휘감은 자세 |
| 스파이더 퀸 | P1 | 독니 | `1-5-9` | 여유 상태: 독니를 드러내고 사선으로 매달린 자세 |
| | P2 | 다리 | `4-5-6-3-2` | 분노: 꺾인 다리를 휘두르는 공격 자세 |
| | P3 | 오각 거미줄 | `8-4-1-2-3-6-8` (닫힘) | 격노: 오각형 거미줄 위에 몸을 최대로 펼친 자세 |
| 키메라 비스트 | P1 | 심장 박동 | `4-5-9` | 여유 상태: 가슴의 연금 심장이 느리게 맥박치는 웅크린 자세 |
| | P2 | 갈고리 발톱 | `7-8-9-6-3` | 분노: 앞발을 ㄱ자로 휘두르는 발톱 공격 |
| | P3 | 연속 도약 N자 | `1-4-7-5-3-6-9` | 격노: 뛰어오르고 내리꽂고 다시 뛰어오르는 N자 동세 |
| 아케인 오버로드 | P1 | 왜곡 코어 | `7-5-3-6` | 여유 상태: 일그러진 공허 핵을 품은 작은 형체 |
| | P2 | 마도서 펼침 M자 | `1-4-7-5-9-6-3` | 분노: 정면으로 펼친 거대 마도서와 소용돌이치는 페이지 |
| | P3 | 나선 마법진 | `7-8-9-6-3-2-1-4-5` | 격노: 중심으로 말려드는 나선 마법진을 두른 거대한 전신 |

---

## 3. 스테이지 배경 프롬프트 블록 (2026-12-17 변경: 3D 백뷰 원근 3분할)

- 용도 (2026-12-17 사용자 결정, 기획서 3.4): 전투 화면 전체에 까는 3D 백뷰 원근 배경. 카메라가 요정 뒤에서 앞을 보고, 지형이 지평선 쪽에서 화면 아래쪽으로 다가온다. 스테이지마다 아래 세 가지를 만든다.
  - 하늘·지평선 `bg_stage_N_sky.png`: `[LAYER_BG_SKY_HEAD] + [SKY] + [STYLE_BASE_UI] + [LAYER_BG_TAIL]`, 가로 16:9, `--rembg` 미사용. 고정 레이어.
  - 원근 바닥 `bg_stage_N_ground.png`: `[LAYER_BG_GROUND_HEAD] + [GROUND] + [STYLE_BASE_UI] + [LAYER_BG_TAIL]`, 1:1, `--rembg` 미사용. 위아래·좌우가 모두 이어지는 반복 이미지.
  - 양옆 장식 `bg_prop_N_[이름].png` 3종: `[LAYER_PROP_HEAD] + [PROP] + [STYLE_BASE_UI] + [LAYER_SPRITE_TAIL]`, 세로 3:4, `--rembg` 사용. 좌우 반전본은 게임에서 뒤집어 쓰므로 따로 저장하지 않는다.
- 블록 원문과 작성 원칙(바닥에 세워진 물체 금지, 부정문 명사 금지, 이음매·대칭 확인)은 `docs/art_style_guide.md` 1.2와 2장을 따른다.
- 바닥은 가운데에 몬스터·룬 노드가 올라가므로 빛을 받더라도 중간 이하 밝기의 차분한 색으로 하고, 반듯한 바둑판 줄눈처럼 3×3 노드와 헷갈리는 규칙적인 격자를 피한다. 가까운 쪽은 가독성 막이 덮는다 (기획서 3.4). (2026-12-21 변경: 이전에는 "어둡고 차분한 색")
- 하늘의 아래쪽 안개 색과 바닥의 색조를 맞춰 지평선에서 자연스럽게 이어지게 한다.
- 몬스터 가독성 (2026-12-21 추가, 가이드 1.2): 몬스터 필드 뒤에 오는 하늘 아래쪽과 먼 바닥은 디테일·대비를 낮추고 옅은 안개로 몬스터보다 밝게 날린다. 스테이지 몬스터와 같은 재질·색이 몬스터 필드 뒤에 크게 깔리지 않게 한다. 아래 3.1~3.5 블록은 2026-12-21 빛 컨셉으로 다시 썼다.
- 2026-12-16 부감 세로 반복 1장 블록(`bg_stage_N.png`)은 폐기했다. 생성본 5장은 새 에셋이 확정되면 삭제한다.

### 3.0 스테이지별 빛 컨셉 (2026-12-21 사용자 결정)

배경은 빛을 최대한 살린다. 몬스터 필드 뒤(하늘 아래쪽, 지평선, 먼 바닥)를 화면에서 가장 밝고 흐린 영역으로 두어 몬스터 가독성(가이드 1.2)과 신비로운 톤(가이드 규칙 14)을 함께 맞춘다. 이전 블록의 어두운 황혼·한밤 하늘과 공허 표현은 폐기했다.

| 스테이지 | 빛 | 지평선 안개 색 |
|---|---|---|
| 1 고성 정원 | 새벽빛 (첫 햇살, 아침 안개) | 밝은 옅은 금색 + 옅은 이끼 녹색 |
| 2 뇌운 절벽 섬 | 뇌광 (구름 속에서 터지는 번개가 하늘 전체를 밝힘) | 밝은 은빛 청회색 |
| 3 독안개 늪 | 초록색 아지랑이 (빛이 퍼지는 옅은 녹색 안개) | 밝은 옅은 비취색 |
| 4 연금술 공방 (실내) | 곳곳에 밝혀진 횃불 (따뜻한 호박색 불빛과 연기 안개) | 밝은 따뜻한 호박색 |
| 5 요정 왕궁 | 석양이 드리운 황혼 (무너진 천장 너머 노을) | 밝은 장밋빛 금색 |

- 켈틱 문양 (가이드 규칙 14): 1스테이지 석조 기둥·아치, 5스테이지 왕궁 기둥·아치·바닥 상감에만 가볍게 쓴다.
- 횃불·번개 같은 빛은 하늘과 바닥 묘사에 넣는다. 배경 제거하는 장식 스프라이트에는 `glow` 계열 표현을 쓰지 않고 `lit by ~ light`로 빛을 받는 상태만 쓴다 (가이드 규칙 7).
- 바닥은 반복 이미지라 국소적인 빛 웅덩이가 반복되어 보일 수 있으므로 빛을 고르게 받는 것으로 쓴다 (`LAYER_BG_GROUND_HEAD`의 even lighting).

### 3.1 1스테이지 - 이끼 덮인 고성 정원 (새벽빛)

**SKY (`bg_stage_1_sky.png`)**
```
Scene: an ancient overgrown fairy fortress garden at dawn stretching toward the horizon, distant soft silhouettes of crumbling moss-draped granite towers and broken archways on the far horizon, the first light of dawn flooding the whole sky in pale gold and soft rose fading up into clear pale blue, gentle sunbeams slanting through the morning mist, the low fog below the horizon in luminous pale gold and soft mossy green, the sky near the horizon the brightest part of the image, soft low-contrast distant details.
```
**GROUND (`bg_stage_1_ground.png`)**
```
Ground: weathered grey granite flagstones of irregular sizes and shapes with mossy cracks between them, patches of emerald moss, wild clover and creeping ivy tendrils, scattered small fallen pebbles and leaves, evenly washed in soft warm dawn light with pale gold highlights and cool mossy shadows, calm medium-dark tones.
```
**PROP**
- `bg_prop_1_pillar.png`
```
Object: a tall crumbling carved granite garden pillar with a broken top and faint carved Celtic knotwork bands, wrapped in thick emerald ivy vines and patches of moss, weathered grey stone lit by soft warm dawn light.
```
- `bg_prop_1_arch.png`
```
Object: a ruined fragment of a moss-draped granite fortress archway with faint carved Celtic spiral motifs on its stones, one standing side with half of the broken arch curving overhead, ivy hanging from the stones, weathered grey stone lit by soft warm dawn light.
```
- `bg_prop_1_oak.png`
```
Object: a gnarled ancient oak tree with a twisted trunk and a dense emerald leaf canopy, moss on the bark, thick roots spreading at the base, lit by soft warm dawn light.
```

### 3.2 2스테이지 - 뇌운의 절벽 섬 (뇌광)

**SKY (`bg_stage_2_sky.png`)**
```
Scene: a vast sea of storm clouds stretching toward the horizon, distant floating slate-rock cliff islands with tiny ruined stone watchtowers on the far horizon, brilliant forked lightning bursting inside the cloud banks and lighting the whole stormy sky from within in pale gold and silvery blue, luminous silvery storm light filling the air, the low fog below the horizon in bright silvery blue-grey, the sky near the horizon the brightest part of the image, soft low-contrast distant details.
```
**GROUND (`bg_stage_2_ground.png`)**
```
Ground: a dense flat sea of storm-blue and silver-grey thunderclouds seen from above, soft rolling cloud tops of varied sizes spread evenly, pale gold lightning light shining inside many scattered clouds and lighting their tops, soft blue shadows between the cloud tops, calm medium tones.
```
**PROP**
- `bg_prop_2_crag.png`
```
Object: a floating jagged dark slate-rock crag with windswept cliff grass on top and small rocks crumbling from its pointed underside, lit by cold silvery lightning light.
```
- `bg_prop_2_tower.png`
```
Object: a weathered ruined stone watchtower standing on a small floating slate-rock island, broken battlements at the top, cliff grass around its base, the rock island tapering to a jagged point underneath, lit by cold silvery lightning light.
```
- `bg_prop_2_deadtree.png`
```
Object: a storm-bent dead tree with bare twisted dark branches leaning to one side, growing from a small floating chunk of slate rock, lit by cold silvery lightning light.
```

### 3.3 3스테이지 - 독안개 늪 (초록색 아지랑이)

**SKY (`bg_stage_3_sky.png`)**
```
Scene: a dense ancient swamp forest stretching toward the horizon, distant silhouettes of towering cypress trees draped with hanging moss along the far horizon, a luminous shimmering haze of pale green mist filling the air, soft light diffusing through it in bright jade and pale lime green, faint shafts of light between the trees, the low fog below the horizon in luminous pale jade green, the sky near the horizon the brightest part of the image, soft low-contrast distant details. Overall bright, softly glowing high-key light across the whole image, with only a few small pale shadows.
```
**GROUND (`bg_stage_3_ground.png`)**
```
Ground: murky reflective swamp water mirroring a pale green haze, covered with scattered patches of duckweed and lily pads, small mossy mud islets of varied sizes with tiny plum-purple and muted chartreuse toadstools, floating twigs, thin wisps of pale jade-green mist drifting over the surface, evenly lit teal and olive tones, calm medium-dark tones.
```
**PROP**
- `bg_prop_3_cypress.png`
```
Object: a tall gnarled swamp cypress tree with long curtains of hanging moss and twisted knobby roots at its base, lit by soft pale green hazy light.
```
- `bg_prop_3_toadstool.png`
```
Object: a cluster of giant swamp toadstools of different heights, plum-purple and muted chartreuse caps with pale olive-green spots, growing from a small mossy mud mound, lit by soft pale green hazy light.
```
- `bg_prop_3_stump.png`
```
Object: a broken dead tree snag with splintered top, rotting bark draped with hanging moss, sprawling twisted roots at the base, lit by soft pale green hazy light.
```

### 3.4 4스테이지 - 버려진 연금술 공방 (횃불)

**SKY (`bg_stage_4_sky.png`)**
```
Scene: the far end of an endless abandoned royal alchemy workshop hall stretching toward the horizon, distant soaring gothic vaulted stone arches and rows of dusty shelves fading into the distance, countless torches burning in iron wall brackets and braziers all along the hall, filling the air with warm amber firelight and a hazy golden smoke, the low haze below the horizon in luminous warm amber, the far end of the hall near the horizon the brightest part of the image, soft low-contrast distant details. Overall bright, softly glowing high-key light across the whole image, with only a few small pale shadows.
```
**GROUND (`bg_stage_4_ground.png`)**
```
Ground: a cracked stone workshop floor of irregular worn flagstones in varied sizes, small scattered faint weathered bronze alchemical rune marks, spilled glass shards, small puddles of muted emerald liquid, scattered loose parchment scraps, dust in the cracks, evenly washed in warm amber torchlight with cool slate shadows in the cracks, calm medium-dark tones.
```
**PROP**
- `bg_prop_4_shelf.png`
```
Object: a tall dark wooden alchemy shelf crowded with dusty glass alembics, flasks of muted emerald and amber liquid and old books, a tarnished brass pipe running up its side, a burning torch in an iron bracket on its side, lit by warm amber torchlight.
```
- `bg_prop_4_boiler.png`
```
Object: a tall tarnished brass and copper alchemical boiler column with riveted plates, coiled pipes, gauges and a small open furnace door showing warm amber fire, lit by warm amber torchlight.
```
- `bg_prop_4_retort.png`
```
Object: a heavy dark wooden workbench stand holding large copper retorts and a tall glass distillation apparatus with muted emerald liquid, tarnished brass clamps and tubes, lit by warm amber torchlight.
```

### 3.5 5스테이지 - 요정 왕궁 (석양이 드리운 황혼)

**SKY (`bg_stage_5_sky.png`)**
```
Scene: the far end of a vast ruined fairy palace hall stretching toward the horizon, distant silhouettes of shattered royal-blue marble pillars and a broken vaulted roof open to the sky, a sweeping sunset twilight sky beyond in warm amber, rose and soft lavender fading upward, long golden sunset light streaming through the broken roof and archways, faint antique-gold glints on far ruins, the low haze below the horizon in luminous warm rose-gold, the sky near the horizon the brightest part of the image, soft low-contrast distant details. Overall bright, softly glowing high-key light across the whole image, with only a few small pale shadows.
```
**GROUND (`bg_stage_5_ground.png`)**
```
Ground: irregular cracked royal-blue marble floor slabs of varied sizes fitted closely together, thin worn antique-gold Celtic knotwork inlay lines on some slabs, a few thin dark violet fissures, scattered drifting parchment pages and small marble debris, evenly washed in warm amber and rose sunset light with soft lavender shadows, calm medium tones.
```
**PROP**
- `bg_prop_5_pillar.png`
```
Object: a tall shattered royal-blue marble palace pillar with worn antique-gold Celtic knotwork bands, its upper part broken off, a few thin dark violet fissures, lit by warm sunset light.
```
- `bg_prop_5_banner.png`
```
Object: a tall antique-gold royal banner pole with a torn deep crimson-violet velvet banner hanging from it, frayed edges and faded gold embroidery, lit by warm sunset light.
```
- `bg_prop_5_arch.png`
```
Object: a broken fragment of a royal-blue marble palace archway with worn antique-gold Celtic knotwork trim, its edges crumbling into small pieces, a few thin dark violet fissures, lit by warm sunset light.
```

---

## 4. 보스 프롬프트 블록 (`assets/bosses/`)

- 2026-12-21 변경 (기획서 4.6):
  - 아이들 `boss_N_idle.png`: 기존 각 보스의 P1 생성본을 이름만 바꿔 재사용한다. 아래 POSE_P1이 그 생성 기록이다.
  - 그로기 `boss_N_groggy.png`: 아이들 이미지 첨부 + 그로기 POSE로 생성한다 (4.7). 헤롱거림 표시 `fx_groggy_dizzy.png`도 4.7에 있다.
  - 연출용 `boss_N_extra_[이름].png`: 기존 P2/P3 생성본 중 연출에 쓸 만한 것을 이름만 바꿔 남긴다 (5장 체크리스트).
  - 아래 POSE_P2/P3 블록은 폐기된 페이즈 궤적 자세의 생성 기록이다. 새로 생성할 때 쓰지 않는다.
  - 구조물 조각은 4.6의 STRUCT 블록으로 생성한다.
- (폐기 기록) P1 조합: `[화풍 참고 지시문 (fairy_base.png 첨부)] + [LAYER_SPRITE_HEAD (square 1:1 명시)] + [VIEW_MONSTER] + [IDENTITY] + [POSE_P1] + [PALETTE] + [STYLE_BASE] + [LAYER_SPRITE_TAIL]` (`--rembg`)
- P2 / P3 조합: `[동일 보스 성장 지시문 (boss_N_phase_1.png 첨부)] + [LAYER_SPRITE_HEAD (square 1:1 명시)] + [VIEW_MONSTER] + [IDENTITY] + [POSE_P2/P3] + [PALETTE] + [STYLE_BASE] + [LAYER_SPRITE_TAIL]` (`--rembg`)
  - P2/P3 지시문: `Same boss monster as the attached image, grown larger and more enraged in a higher combat phase, keeping the exact same creature identity, materials, colors, and art style, while changing the pose and expanding its size as described below.`

### 4.1 1스테이지 보스: 골렘 타이탄 (`boss_1`) - 폐허의 수호자

**IDENTITY**
```
A colossal ancient stone guardian golem from a ruined fairy fortress: towering carved dark granite body covered in thick emerald moss, creeping ivy vines, and tarnished antique-gold fairy crest carvings; broad blocky stone pauldrons, a weathered carved stone helm-like head with two deep-set gemstone eyes staring straight forward, a massive carved granite slab shield fused to its left forearm, and a heavy square stone war-pillar fist on its right arm. A single jagged dark violet void crack splits the center of its granite chest, driving the ancient statue into a rampage.
```
**PALETTE**
```
Palette: weathered dark granite and slate grey stone, mossy forest green and olive ivy, tarnished antique gold carvings.
```
**POSE_P1 (`boss_1_phase_1.png`, ㅣ자 `7-4-1`)**
```
Pose: composed towering pillar stance aligned boldly along the left vertical line of the 1:1 square (nodes 7-4-1). Standing tall and upright with its massive body weighted to the left, left stone shield arm held straight and vertical down the left flank, right arm resting solidly at its side, calm imposing sentinel posture with a narrow void crack in its chest.
```
**POSE_P2 (`boss_1_phase_2.png`, L자 `7-4-1-2-3`)**
```
Pose: enraged hulking L-shaped guard stance filling the 1:1 square (nodes 7-4-1-2-3). Grown bulkier with the dark violet void crack on its chest widening sharply; torso dropped low along the left vertical side (7-4-1) while its massive granite slab shield arm slams and extends straight horizontally across the entire bottom edge to the right (1-2-3), forming an unmistakable bold L-shape silhouette.
```
**POSE_P3 (`boss_1_phase_3.png`, ㄷ자 `9-8-7-4-1-2-3`)**
```
Pose: berserk colossal C-shaped/bracket-shaped rage stance filling the entire 1:1 square (nodes 9-8-7-4-1-2-3). Massively swollen granite frame with its chest void crack split wide open; colossal right stone pillar arm raised and sweeping horizontally across the entire top edge from right to left (9-8-7), towering armored torso anchoring the left vertical side (7-4-1), and giant granite shield arm and crouched legs sweeping horizontally across the bottom edge (1-2-3), creating an unmistakable bold ㄷ-shape frame.
```

### 4.2 2스테이지 보스: 스톰 와이번 (`boss_2`) - 폭풍의 비룡

**IDENTITY**
```
A fierce ancient storm wyvern corrupted by the void: sleek heavily-scaled dark storm-slate and midnight-blue draconic beast wearing weathered tattered golden-trimmed royal cavalry barding straps across its neck and chest; horned dragon skull-crest with piercing eyes staring straight ahead, razor-beaked snout, immense leathery storm-indigo wings patterned with crisp jagged golden lightning-bolt veins and subtle dark void-plum storm marbling along the outer wingtips, armored raptor talons, and a long whip-like barbed draconic tail tipped with a metallic lightning-prong fin.
```
**PALETTE**
```
Palette: dark storm slate blue, midnight indigo scales, weathered antique gold cavalry barding, crisp golden-yellow lightning markings.
```
**POSE_P1 (`boss_2_phase_1.png`, 낙뢰 `8-5-2`)**
```
Pose: composed vertical hovering stance aligned straight down the center vertical axis of the 1:1 square (nodes 8-5-2). Horned dragon head poised at top center (8), scaled chest centered (5) with wings folded tightly and symmetrically against its flanks, and long barbed tail hanging straight down to bottom center (2), forming a crisp vertical spear-like silhouette.
```
**POSE_P2 (`boss_2_phase_2.png`, 활공 `4-7-8-9-6`)**
```
Pose: enraged wide arching glide stance forming a bold upper arch across the 1:1 square (nodes 4-7-8-9-6). Grown larger with flared neck spines; massive storm wings unfurled dramatically into a sweeping dome arch from mid-left wingtip (4) up through left shoulder (7), fierce roaring head at top center (8), right shoulder (9), and sweeping down to mid-right wingtip (6), forming an unmistakable ∩-arch silhouette.
```
**POSE_P3 (`boss_2_phase_3.png`, 번개 Z자 `7-8-9-5-1-2-3`)**
```
Pose: berserk colossal Z-shaped storm stance filling the entire 1:1 square (nodes 7-8-9-5-1-2-3). Massively expanded draconic wings wreathed in crisp dark-inked golden lightning arcs; upper wing ridge and horns spanning horizontally across the entire top edge (7-8-9), muscular serpentine torso slashing diagonally from top-right through center to bottom-left (9-5-1), and massive barbed tail sweeping horizontally across the bottom edge (1-2-3), forming an unmistakable bold Z-shape silhouette.
```

### 4.3 3스테이지 보스: 스파이더 퀸 (`boss_3`) - 독늪의 여왕

> **색 변경 (2026-12-29 사용자 결정):** 보스 색이 보라로 몰려 있어 거미는 독 초록으로 바꿨다. 껍질은 짙은 이끼 초록, 알주머니는 독 연두, 눈은 주황 그대로다. 그림은 다시 생성하지 않고 `idle`과 `groggy`의 보라색만 초록으로 바꿨다 (바꾸기 전 파일은 `assets/_raw/boss_3_idle_purple.png`, `boss_3_groggy_purple.png`). 아래 블록으로 다시 생성할 때는 plum·violet을 `dark mossy green`·`glossy toxic lime-green`으로 바꿔 쓴다.

**IDENTITY**
```
A terrifying giant swamp spider queen brooding corrupted void eggs: colossal dark charcoal-plum and mossy toxic-green armored arachnid carapace crowned with jagged chitin horns, cluster of glossy bright spider eyes staring straight ahead, huge dripping dark venomous fangs tipped in toxic chartreuse-green, eight long segmented razor-barbed chitin legs banded with swamp moss and toxic olive, and a swollen ornate dark plum abdomen patterned with deep violet void egg-sacs.
```
**PALETTE**
```
Palette: dark charcoal plum, mossy swamp green, toxic chartreuse-lime venom accents, muted bone-grey silk strands.
```
**POSE_P1 (`boss_3_phase_1.png`, 독니 `1-5-9`)**
```
Pose: poised diagonal hanging ambush stance aligned cleanly along the diagonal axis from bottom-left to top-right of the 1:1 square (nodes 1-5-9). Dripping barbed forelegs reaching toward bottom-left (1), bared venomous fangs and clustered eyes locked at center (5), and armored abdomen with raised rear legs extending cleanly toward top-right (9).
```
**POSE_P2 (`boss_3_phase_2.png`, 다리 `4-5-6-3-2`)**
```
Pose: enraged hooking leg-strike stance across the 1:1 square (nodes 4-5-6-3-2). Grown larger with swollen abdomen and flared venomous fangs; broad arachnid torso and extended armored barbed legs spanning horizontally across the middle row (4-5-6), then bending sharply downward along the right side (6-3) and hooking inward to bottom center (3-2).
```
**POSE_P3 (`boss_3_phase_3.png`, 오각 거미줄 `8-4-1-2-3-6-8` 닫힘)**
```
Pose: berserk colossal spider queen spread at full terrifying scale over a crisp dark-inked geometric pentagonal silk web frame filling the entire 1:1 square (closed loop nodes 8-4-1-2-3-6-8). Swollen body centered inside the web while her eight enormous razor-barbed legs grip the bold pentagonal web perimeter: top apex (8), mid-left corner (4), bottom-left to bottom-right base (1-2-3), mid-right corner (6), closing cleanly back to top apex (8).
```

### 4.4 4스테이지 보스: 키메라 비스트 (`boss_4`) - 금단의 실험체

**IDENTITY**
```
A monstrous royal alchemist's chimera experiment enlarged by a void catalyst: massive muscular dark russet-charcoal lion body bound in heavy riveted tarnished-brass alchemical harnesses and stitched leather straps, ferocious maned lion head with piercing eyes, huge dark leathery bat wings sprouting from its broad shoulders, a giant venomous dark emerald-and-bronze hooded serpent growing as its long powerful tail, and an exposed brass-caged alchemical heart chamber in its chest tinted dark void-violet and emerald from the corrupted catalyst.
```
**PALETTE**
```
Palette: dark russet charcoal fur, tarnished antique brass harnesses, weathered brown leather, dark plum-black bat wings, emerald-bronze serpent scales.
```
**POSE_P1 (`boss_4_phase_1.png`, 심장 박동 `4-5-9`)**
```
Pose: composed crouched predatory stance aligned along nodes 4-5-9 of the 1:1 square. Muscular crouched lion shoulder anchored at mid-left (4), brass-caged alchemical void heart chest centered (5), and the coiled venomous serpent tail rearing diagonally up to top-right (9), compact restrained posture.
```
**POSE_P2 (`boss_4_phase_2.png`, 갈고리 발톱 `7-8-9-6-3`)**
```
Pose: enraged claw-hook strike stance forming a bold upper-right ㄱ-shape across the 1:1 square (nodes 7-8-9-6-3). Grown larger with bulging alchemical muscles and flared bat wings; roaring lion head and hissing serpent head lunging horizontally across the top row (7-8-9) while its colossal hooked clawed forelimb sweeps straight down the right edge (9-6-3).
```
**POSE_P3 (`boss_4_phase_3.png`, 연속 도약 N자 `1-4-7-5-3-6-9`)**
```
Pose: berserk colossal leaping N-shaped rampage stance filling the entire 1:1 square (nodes 1-4-7-5-3-6-9). Massively swollen chimera frame with full wingspan; powerful muscular hind leg climbing straight up the left edge (1-4-7), roaring lion torso and chest plunging diagonally from top-left through center to bottom-right (7-5-3), and colossal venomous serpent neck and head rearing straight up the right edge (3-6-9), creating an unmistakable bold N-shape silhouette.
```

### 4.5 5스테이지 보스: 아케인 오버로드 (`boss_5`) - 공허의 군주

**IDENTITY**
```
The supreme final boss, the Void Overlord fused with a forbidden royal grimoire: imposing regal figure clad in floating ornate tarnished-gold and deep royal-indigo palace plate armor and tattered royal plum robes, crowned with a shattered asymmetric antique-gold fairy king crown above a shadowed hooded visor housing two piercing eyes; a massive dark violet void core floats inside his fractured armored chest, flanked by hovering aged-parchment pages inscribed with crisp dark ink runes and a colossal leather-and-gold forbidden grimoire bound to his power.
```
**PALETTE**
```
Palette: deep royal indigo, tarnished antique gold, dark obsidian-plum robes, warm aged tan-ochre parchment pages, vivid deep violet and dark indigo inside the void core.
```
**POSE_P1 (`boss_5_phase_1.png`, 왜곡 코어 `7-5-3-6`)**
```
Pose: restrained floating sovereign stance aligned along nodes 7-5-3-6 of the 1:1 square. Compact hovering silhouette with tilted shattered crown-horn angling from top-left (7) through his central fractured dark violet void core (5) down the sloped royal grimoire spine to bottom-right (3), with one armored rune-casting hand lifted cleanly to mid-right (6).
```
**POSE_P2 (`boss_5_phase_2.png`, 마도서 펼침 M자 `1-4-7-5-9-6-3`)**
```
Pose: enraged grand grimoire stance forming a monumental bold M-shape across the 1:1 square (nodes 1-4-7-5-9-6-3). Grown larger with expanded royal void armor and billowing dark indigo robes; holding open a colossal forbidden grimoire directly in front of him whose towering arched stacks of floating aged-parchment pages rise straight up the left edge (1-4-7), dip into his central crowned head and void core (7-5-9), and sweep straight down the right edge (9-6-3), forming an unmistakable M-shape silhouette.
```
**POSE_P3 (`boss_5_phase_3.png`, 나선 마법진 `7-8-9-6-3-2-1-4-5`)**
```
Pose: berserk colossal final-form majesty filling the entire 1:1 square (nodes 7-8-9-6-3-2-1-4-5). Towering fully-expanded Void Overlord armored figure framed by a bold, crisp dark-inked geometric antique-gold and deep-violet spiral arcane rune circle coiling tightly around his entire body: sweeping clockwise along the top edge (7-8-9), down the right edge (6-3), across the bottom edge (2-1), up mid-left (4), and spiraling cleanly into his massive fractured dark violet void core at exact center (5).
```

### 4.6 구조물 STRUCT 블록 (2026-12-21 추가)

조합 (가이드 1.2.3): `[LAYER_STRUCT_JOINT_HEAD 또는 LAYER_STRUCT_SEGMENT_HEAD] + [STRUCT 묘사] + [보스 PALETTE] + [STYLE_BASE_UI] + [LAYER_SPRITE_TAIL]` (`--rembg`). 첨부 없이 텍스트로만 생성하고, 골렘 3장을 파일럿으로 먼저 생성해 조립 미리보기로 방향을 승인받은 뒤 나머지를 진행한다.

**골렘 타이탄 (`boss_1`)**
- JOINT: `A squat square carved dark granite fortress pillar cap seen from the front, a thick stone block with a tarnished antique-gold fairy crest carving at its center and emerald moss in its cracks.`
- SEGMENT_H: `A section of a ruined fortress wall made of stacked dark granite blocks, emerald moss and creeping ivy along its top edge, lit from above.`
- SEGMENT_V: `A section of a ruined fortress wall standing upright, stacked dark granite blocks running vertically, emerald moss and creeping ivy along its sides, lit from above.`

**스톰 와이번 (`boss_2`)**
- JOINT: `A crackling round burst of golden-yellow lightning discharge with short forked sparks spreading evenly in all directions, a dark storm-indigo core, crisp dark ink outlines.`
- SEGMENT: `A single thick jagged golden-yellow lightning bolt with a dark storm-indigo core, crisp dark ink outlines, its small zigzags staying within a constant thickness.`

**스파이더 퀸 (`boss_3`)**
- JOINT: `A dense round knot of thick muted bone-grey spider silk strands wound tightly together like a small cocoon.`
- SEGMENT: `A thick twisted rope of muted bone-grey spider silk strands with tiny toxic chartreuse-lime dew drops along it.`

**키메라 비스트 (`boss_4`)**
- JOINT: `A heavy round tarnished antique brass shackle ring with riveted plates and a small alchemical seal lock.`
- SEGMENT: `A heavy chain of tarnished antique brass links lying perfectly straight, the links alternating face-on and edge-on.`

**아케인 오버로드 (`boss_5`)**
- JOINT: `A round antique-gold rune disc engraved with concentric arcane circles and angular runes on a deep royal indigo face.`
- SEGMENT: `A straight deep royal indigo ribbon band edged with antique-gold trim and engraved with a row of angular golden runes.`

### 4.7 그로기 POSE 및 헤롱거림 표시 (2026-12-21 추가)

- 컨셉 (사용자 결정): 쓰러진 모습이 아니라 비틀거리거나 자세가 무너진 모습. 보스가 아직 살아 있다는 긴장감을 유지하면서 "지금이 기회"라는 신호를 준다. 그로기 상태의 강조는 공용 헤롱거림 표시가 맡는다 (기획서 4.6).
- 조합: `[그로기 지시문 (boss_N_idle.png 첨부)] + [LAYER_SPRITE_HEAD (square 1:1 명시)] + [VIEW_MONSTER] + [IDENTITY] + [POSE_GROGGY] + [PALETTE] + [STYLE_BASE] + [LAYER_SPRITE_TAIL]` (`--rembg`)
  - 그로기 지시문: `Same boss monster as the attached image, keeping the exact same creature identity, materials, colors, size and art style, changing only the pose as described below.`
- 가이드 규칙 3(바닥 상호작용 자세는 반영되기 어려움) 때문에 무릎 꿇기 자세가 반영되는지 골렘으로 먼저 확인한다.
- 톤: 가이드 규칙 14(화려함 절제)를 따른다. 아이들 이미지를 첨부하므로 기존 톤이 유지된다.

| 보스 | 자세 | 무너진 포인트 |
|---|---|---|
| 골렘 타이탄 | 한쪽 무릎을 꿇고 방패 팔을 늘어뜨림 | 머리가 앞으로 처지고 가슴 균열이 드러남 |
| 스톰 와이번 | 공중에서 옆으로 기울고, 한쪽 날개는 접혀 처지고 다른 날개로 버팀 | 목과 꼬리가 힘없이 처짐 |
| 스파이더 퀸 | 한쪽 다리들이 꺾여 몸통이 옆으로 기울어짐 | 독니가 벌어진 채 늘어지고 앞다리가 흐트러짐 |
| 키메라 비스트 | 앞다리가 꺾여 앞으로 주저앉음 | 사자 머리가 숙여지고, 뱀 꼬리와 날개가 처짐 |
| 아케인 오버로드 | 공중에서 기울어지며 한 손으로 머리를 짚음 | 왕관이 비뚤어지고 마도서가 손에서 미끄러짐 |

**POSE_GROGGY (`boss_1_groggy.png`)**
```
Pose: staggered and off-balance inside the 1:1 square, dropped down onto one knee with the other leg bent and its foot planted, the granite slab shield arm hanging heavily down at its side, the pillar fist lowered, the stone head drooping forward and tilted to one side, the void crack on its chest exposed, a dazed and unsteady guardian.
```
**POSE_GROGGY (`boss_2_groggy.png`)**
```
Pose: dazed and lurching in mid-air inside the 1:1 square, body tilted sideways, one wing half-folded and sagging low while the other wing stays spread wide straining to hold balance, the neck drooping with the horned head lolling to one side, the long barbed tail hanging limp.
```
**POSE_GROGGY (`boss_3_groggy.png`)**
```
Pose: staggered and off-balance inside the 1:1 square, the legs on one side buckled so the body tilts heavily toward that side, the legs on the other side splayed out unevenly, the fangs hanging slack and parted, the forelegs drooping in disarray.
```
**POSE_GROGGY (`boss_4_groggy.png`)**
```
Pose: staggered inside the 1:1 square, the front legs buckled so the chest sinks forward and low while the hind legs stay standing, the lion head drooping heavily, the serpent tail hanging limp, the bat wings half-folded and sagging.
```
**POSE_GROGGY (`boss_5_groggy.png`)**
```
Pose: reeling in mid-air inside the 1:1 square, body tilted off-balance, one armored hand clutching his head, the shattered crown knocked askew, the grimoire slipping from his other hand with a few loose pages drifting, the dark violet void core dimmed.
```

**헤롱거림 표시 `fx_groggy_dizzy.png` (보스 공용 1장)**
- 모양: 작은 앤티크 골드 별 3~4개가 옅은 보라 궤도선을 따라 고리 모양으로 도는 표시. 만화식 노란 별이 아니라 게임 톤에 맞춘다. 회전·흔들림·위치(보스별 머리 기준점)는 코드로 처리한다.
- 조합: `[LAYER_ICON_HEAD] + [묘사] + [PALETTE] + [STYLE_BASE_UI] + [LAYER_SPRITE_TAIL]` (`--rembg`, 가이드 1.2.1)
- 가이드 규칙 14에 따라 화려하지 않게 만든다.
- 묘사:
```
A dizzy daze marker: four small five-pointed stars of softly worn antique gold spaced evenly around a thin tilted oval orbit ring of muted violet, seen slightly from above, the center of the ring left empty.
```
- PALETTE:
```
Palette: softly worn antique gold, muted dusky violet, dark ink outlines.
```

---

## 5. 에셋 체크리스트

상태: `미생성` / `테스트` / `확정`. 확정 시 채택된 이미지를 만든 최종 프롬프트 전문을 기록한다.

| 스테이지 | 아이들 `_idle` | 그로기 `_groggy` | 매듭 `_struct_joint` | 선분 `_struct_segment` | 연출용 `_extra_[이름]` |
|---|---|---|---|---|---|
| 1 | 테스트 (P1 재사용) | 승인 (2차) | 승인 (2차) | `_h` 승인 (2차, 72% 축소 사용) / `_v` 승인 (2차) | `raise` 테스트 (옛 P3) |
| 2 | `wingspread`를 기본 모습으로 사용 (2026-12-27 사용자 요청) | 승인 | 승인 (85% 축소 사용) | 승인 (160% 확대 사용) | `wingspread` 테스트 (옛 P2), `storm` 테스트 (옛 P3) |
| 3 | 교체 예정 (정면) | 정면 확정 후 교체 | 교체 예정 (거미줄) | 교체 예정 (거미줄) | - |
| 4 | 테스트 (P1 재사용) | 승인 | 승인 (77% 축소 사용) | 승인 (120% 확대 사용) | - |
| 5 | 테스트 (P1 재사용) | 승인 | 승인 (79% 축소 사용) | 승인 (120% 확대 사용) | - |

- 2026-12-27 스파이더 퀸 교체 결정 (사용자): 대각선으로 서 있어 다른 곳을 보는 듯하고, 구조물이 거미줄이 아니라 밧줄로 보인다. 새 프롬프트는 `docs/art_prompts/batch_spider_fix.md`.
- 공용 헤롱거림 표시 `fx_groggy_dizzy.png`: 승인

- 2026-12-21 골렘 파일럿 1차 (Google AI Studio API, `gemini_api_bridge.py`, `gemini-3-pro-image`): 4장 생성, STOP 1 보고. 사용자 판단: 4장 모두 재생성 필요(2회째가 마지막).
  - joint: 정면이 아니라 비스듬한 입방체. segment_h: 굵기 높이의 53%(목표 20%), 금색 그리폰·방패 부조. segment_v: 굵기 46%, 위아래 기둥 머리·받침 때문에 세로 반복 시 끊김, 사자 부조라 가로와 장식 불일치. groggy: 무릎 꿇기 미반영, 아이들과 거의 같음.
  - L자 조립 미리보기: 꺾이는 곳은 매듭이 덮어 꺾임 조각은 불필요해 보임. 가로 조각을 90° 돌려 세로에 쓰는 안도 검토했으나 보류(사용자: 둘 다 남겨 두고 한쪽이 정말 아니면 폐기).
  - 2차 프롬프트 수정(원인 점검): 선분 PALETTE에서 `tarnished antique gold carvings` 제외(부조 유도), joint는 `every direction`·`pillar cap` 대신 정면 평면 돌 판, 선분은 `wall section`·`standing upright` 대신 낮고 가는 띠 + 단순 블록, segment_v는 위아래 끝까지 이어지게. groggy는 무릎 꿇기 유지(사용자 결정), `from head to feet`·`symmetrical framing`·`staring straight forward`·`towering`·`rampage`·`same size` 제거, `the pose must clearly differ from the attached image` 추가. 전문은 `gemini_api_bridge.py`의 `*_v2` 작업.
  - 2차 생성은 API 월 지출 한도 초과(429)로 미실행. 1차 결과는 `assets/bosses/`에 그대로 있음.

- 2026-12-23 골렘 파일럿 2차 (트랙 B, Antigravity `image-generator` 1:1, 1장씩 1회 생성 + 로컬 `rembg` 배경 제거): 4장 생성 완료(2/2 마지막 회차), STOP 1 재검수 대기.
  - 백업·원본: 기존 1차 4장은 `assets/_raw/<파일명>_v1.png`로 백업, 2차 배경 제거 전 원본은 `assets/_raw/<파일명>_v2.png`에 저장, 투명 PNG(1024×1024 RGBA, 여백 자르기·회전·비율 변경 없음)를 `assets/bosses/`에 덮어씀 (`segment_v`·`groggy`는 1차 호출에서 HTTP 503 서버 용량 오류로 미생성되어 동일 조건으로 재호출해 1장 생성).
  - joint: 완전한 정면 평면 타일, 폭·높이 각 60.5%(정중앙). 다만 중앙 요정 문장이 프롬프트의 `small`보다 크게 새겨짐.
  - segment_h: 굵기 석재 본체 기준 26.6%(이끼 포함 29.2%)로 목표 20%보다 다소 굵음. 좌우 가장자리 100% 접촉(좌·우 모두 y=379~650, 272px로 정확히 일치), 부조 없음.
  - segment_v: 굵기 석재 본체 기준 18.4~18.5%(덩굴 포함 24.5%)로 목표 20%에 근접. 상하 가장자리 100% 접촉(상단 188px, 하단 189px), 부조 없음. 두 선분의 화풍·석재 질감은 비슷하나 `segment_h`가 본체 기준 약 1.44배 더 굵고 블록 크기·비율에 차이가 있으며, `segment_v` 상하 끝단 블록 모서리가 미세하게 둥글게 마감됨.
  - groggy: 한쪽 무릎을 꿇고 반대 다리를 세운 자세로 `boss_1_idle.png`와 확연히 다름(동일 개체·꺼진 눈·노출된 가슴 균열 유지). 다만 고개의 옆 기울임(`tilted to one side`)은 미미하고 방패는 수직으로 세운 각도가 일부 유지됨.
  - **STOP 1 통과 (2026-12-23 사용자 승인).** 나중에 이상하면 여유가 있을 때 다시 만든다. L자 조립 미리보기에서 꺾이는 곳을 매듭이 덮어 꺾임 조각은 만들지 않는다. 가로·세로 모두 반복 이음새는 거의 보이지 않는다.
  - 코드 반영 항목: `segment_h`는 세로와 굵기·벽돌 크기가 맞도록 비율을 유지한 채 72%로 축소해 그린다 (굵기 약 27% → 약 19%, 배율은 Config).

- 2026-12-23 보스 나머지 13장 (트랙 B, 지시서 `docs/art_prompts/batch_boss_rest.md`): 전부 1회 생성 완료, **STOP 2 통과 (2026-12-23 사용자 승인)**.
  - 코드 반영 항목: 노드 1칸 기준으로 비율을 유지한 채 배율을 조정한다 (Config [임시값]). 와이번 매듭 85%·선분 160%, 키메라 매듭 77%·선분 120%, 오버로드 매듭 79%·선분 120%. 헤롱거림 표시는 고리가 많이 기울어 있으므로 회전 대신 세로로 눌러 머리 위 고리처럼 보이게 하고 살짝 흔든다.

- 2026-12-21 기존 생성본 정리: `boss_N_phase_1.png` 5장은 `boss_N_idle.png`로, `boss_1_phase_3.png`는 `boss_1_extra_raise.png`, `boss_2_phase_2.png`는 `boss_2_extra_wingspread.png`, `boss_2_phase_3.png`는 `boss_2_extra_storm.png`로 이름을 바꿨다. `boss_1_phase_2.png`(방패를 바닥에 눕힌 어색한 자세), `boss_3_phase_2.png`(아이들과 거의 같음), `boss_3_phase_3.png`(거미줄이 일러스트에 붙어 구조물 분리 원칙과 충돌)는 삭제했다. 미생성이던 4·5스테이지 P2/P3 4장은 생성하지 않는다.

배경 (2026-12-17 3분할로 변경. 이전 부감 세로 반복 `bg_stage_1~5.png`는 5장 모두 폐기, 새 에셋 확정 후 삭제):

| 스테이지 | 하늘 `_sky` | 바닥 `_ground` | 장식 1 | 장식 2 | 장식 3 |
|---|---|---|---|---|---|
| 1 | 승인 (약 1.9배 확대 사용) | 승인 | `pillar` 승인 | `arch` 승인 | `oak` 승인 |
| 2 | 승인 (안개막 약 45%) | 승인 | `crag` 승인 | `tower` 승인 | `deadtree` 승인 |
| 3 | 승인 | 승인 (이음매 보정본 사용) | `cypress` 승인 | `toadstool` 승인 | `stump` 승인 |
| 4 | 승인 (안개막, 농도 미정) | 승인 (이음매 보정본 사용) | `shelf` 승인 | `boiler` 승인 | `retort` 승인 |
| 5 | 승인 (자르는 위치 오른쪽, 안개막 농도 미정) | 승인 | `pillar` 승인 | `banner` 승인 | `arch` 승인 |

- 2026-12-23 배경 파일럿 3장 (트랙 B, 지시서 `docs/art_prompts/batch_bg_pilot.md`): 1회 생성, **STOP 3 통과 (사용자 승인)**. 바닥은 2×2 반복에서 이음매와 대칭이 보이지 않아 후처리하지 않는다. 합성 미리보기에서 몬스터와 보스 구조물 가독성을 확인했다.
  - 코드 반영 항목: `bg_stage_1_sky`는 이미지 속 지평선이 위에서 약 35%에 있어, 화면 너비의 약 1.9배로 확대하고 지평선 높이를 맞춰 그린다 (좌우는 잘림). 스테이지별 지평선 비율과 확대율은 Config로 둔다. 하늘과 바닥이 만나는 경계에는 안개를 덧그려 선이 보이지 않게 한다.

- 2026-12-23 배경 나머지 22장 (트랙 B, 지시서 `docs/art_prompts/batch_bg_rest.md`): 22장 모두 1회 생성 완료, **STOP 4 통과 (2026-12-24 사용자 승인)**. 1~5번은 2026-12-23에 먼저 승인했다.
  - `bg_stage_2_sky`: 고친 지평선 문구로 지평선이 위에서 약 93%에 생성되어, 확대 없이 화면 너비에 맞춰도 위쪽이 비지 않는다. 구름이 어두워 몬스터와 색이 비슷하므로 코드에서 몬스터 필드의 밝은 안개막을 약 45%로 덮는다 (스테이지별 Config).
  - 3~5스테이지 SKY 블록 끝에 밝기 문장(`Overall bright, softly glowing high-key light ...`)을 추가했다. 화풍 블록의 강한 명암 표현이 하늘을 어둡게 만드는 것을 줄이기 위해서다.
  - 6~18번 생성, Claude Code 검수 완료, 2026-12-24 사용자 승인. 13장 모두 비율이 맞고, 장식 8장은 배경이 깨끗하게 제거됐으며 잘린 곳이 없다.
  - 하늘 평균 밝기(0~255): 2스테이지 106, 3스테이지 183, 4스테이지 72, 5스테이지 100. 밝기 문장의 효과는 3스테이지에서만 뚜렷하다.
  - `bg_stage_3_sky`: 밝고 보스가 잘 보인다. 늪보다는 넓은 숲처럼 보이고 하늘이 단순하다.
  - `bg_stage_4_sky`: 어두워서 반투명하게 겹친 보스가 배경에 묻힌다. 다시 만들지 않고 2스테이지처럼 코드에서 밝은 안개막을 덮는 것을 제안했다 (농도 미정).
  - `bg_stage_5_sky`: 소실점이 가운데보다 오른쪽에 있어, 세로 화면에서는 자르는 위치를 오른쪽으로 옮겨야 한다 (스테이지별 Config 제안).
  - `bg_stage_3_ground`, `bg_stage_4_ground`: 2×2 반복에서 3스테이지는 세로 이음매가 희미하고, 4스테이지는 위아래 이음매의 밝기 차이가 뚜렷하다. 마주 보는 가장자리의 색·밝기 차이만 이미지 전체에 완만하게 나눠 없앤 보정본에서는 이음매가 거의 보이지 않는다. 2026-12-24 사용자 승인으로 보정본을 `assets/backgrounds/`의 같은 파일에 덮어썼다 (보정 전 이미지는 커밋 a2e34cd에 있다).
  - 19~22번 (2026-12-24 생성·검수·승인): 비율이 맞고, 장식 3장은 배경이 깨끗하게 제거됐으며 잘린 곳이 없다. `bg_stage_5_ground`는 2×2 반복에서 이음매와 대칭이 보이지 않아 보정하지 않는다. 노을빛은 약하고 파란색이 진해, 합성 미리보기에서 일반 몬스터는 잘 보이지만 반투명한 보스는 바닥에 묻힌다. 코드에서 노을색 밝은 안개막을 덮는다 (농도 미정). `bg_prop_5_banner`는 깃발이 깃대 양쪽으로 갈라지고 끝에 왕관이 붙었지만 채택했다.
