# 스테이지 보스 5종 및 배경 - 캐릭터 시트

- 보스 저장 폴더: `assets/bosses/` (파일 규격: `boss_[스테이지]_phase_[1~3].png`, 페이즈당 1폼)
- 배경 저장 폴더: `assets/backgrounds/` (파일 규격: `bg_stage_[스테이지].png`)
- 보스 시점: `VIEW_MONSTER` / 배경: 가이드 1.2 배경 조합
- 공통 블록 및 작업 규칙은 `docs/art_style_guide.md`, 궤적/기믹/연출 규칙은 기획서 3.5 및 6장을 따른다.
- 보스별 IDENTITY / PALETTE 영문 블록은 생성 착수 시 작성한다.
- 노드 번호는 숫자패드 배치(윗줄 `7 8 9`, 가운데 `4 5 6`, 아랫줄 `1 2 3`)를 따른다 (2026-12-10 변경, 기획서 상단 참조).
- 페이즈 이미지 원칙: 같은 보스의 3페이즈는 동일 IDENTITY를 유지하고, 페이즈가 진행될수록 분노해 몸집이 커지는 변화(발광 강화, 근육·날개·마력 팽창)를 추가한다 (2026-12-12 변경: 손상 컨셉 폐기). P2 이후는 P1 이미지를 기준 이미지로 첨부한다.

---

## 1. 보스 목록

| 스테이지 | 지역 | 보스 | 컨셉 | 기믹 |
|---|---|---|---|---|
| 1 | 이끼 덮인 고성 정원 | 골렘 타이탄 | 폐허가 된 요정 요새의 고대 석상 수호자. 가슴의 공허 균열로 폭주 | 좌우 반전 |
| 2 | 뇌운의 절벽 섬 | 스톰 와이번 | 요정 기병의 비룡이 공허에 물들어 폭풍을 부름 | 측면 강습 |
| 3 | 독안개 늪 숲 | 스파이더 퀸 | 공허의 알을 품은 늪의 거대 여왕 거미 | 매달려 회전 |
| 4 | 버려진 연금술 공방 | 키메라 비스트 | 왕실 연금술사의 실험체(사자/뱀/박쥐 날개)가 공허 촉매로 거대화 | 쌍두 연격 + 도약 |
| 5 | 공허에 잠긴 요정 왕궁 | 아케인 오버로드 | 금지된 마도서와 융합한 공허의 군주 (최종 보스) | 은폐 + 종합 |

## 2. 페이즈별 외형

| 보스 | 페이즈 | 이름 | 궤적 | 외형 변화 |
|---|---|---|---|---|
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

## 3. 스테이지 배경 프롬프트 블록 (`assets/backgrounds/bg_stage_N.png`)

- 조합: `[LAYER_BG_HEAD] + [SCENE] + [STYLE_BASE] + [LAYER_BG_TAIL]` (`--rembg` 미사용, 세로 9:16)
- 용도 (2026-12-16 사용자 결정, 기획서 3.4): 전투 화면 전체에 깔고 위에서 아래로 반복 스크롤한다. 그래서 위아래 끝이 이어지는 **세로 반복 이미지**여야 한다.
- 시점: 하늘과 지평선이 없는 높은 부감 시점(날아가며 아래 지형을 내려다봄). 정면 시점이나 위쪽에 하늘·빈터를 둔 액자형 구도는 위아래를 이으면 하늘과 땅이 맞닿아 쓰지 않는다 (2026-12-16 이전 블록 폐기).
- 구성: 지형 요소는 위아래 방향으로 고르게 흩어 놓고, 큰 단일 대상(건물 한 채, 큰 원형 문양 하나 등)이 위아래 끝에 걸리지 않게 한다. 장식은 좌우 가장자리에 두고 가운데 세로 띠는 어둡고 차분하게 비워 몬스터·룬 노드 시인성을 지킨다. 구역별 어둡기는 게임에서 가독성 막으로 따로 덮는다.
- 생성 후 위아래 끝 이음매를 확인하고, 이어지지 않으면 위아래 끝을 섞는 후처리를 한다 (2026-12-17 확정 방식: 위아래 16% 겹침 구간에서 최소 오차 경계 컷(Image Quilting DP) + 2밴드 라플라시안 블렌딩 후 H/2 롤링 검수).

### 3.1 1스테이지 배경 (`bg_stage_1.png`) - 이끼 덮인 고성 정원
```
An ancient overgrown fairy fortress garden at twilight seen from high above while flying forward: crumbling moss-draped granite wall tops, broken archway ruins and carved pillar stumps running along the left and right edges, thick emerald ivy vines and wild clover spilling over cracked flagstone paths, a long dark mossy flagstone courtyard running down the calm center, patches of misty dusk-indigo shadow and faint mossy teal light, small wisps of violet void haze creeping between the stones.
```

### 3.2 2스테이지 배경 (`bg_stage_2.png`) - 뇌운의 절벽 섬
```
A floating thundercloud cliff island seen from high above while flying forward: jagged dark slate-rock cliff edges and weathered stone watchtower ruins running along the left and right edges, windswept dark cliff grass clinging to the rocks, a deep chasm of brooding storm-indigo and slate-grey thunderclouds filling the calm center far below, distant muted golden forked lightning flickering deep inside the cloud banks.
```

### 3.3 3스테이지 배경 (`bg_stage_3.png`) - 독안개 늪 숲
```
A dense ancient poison-mist swamp forest at night seen from high above while flying forward: gnarled dark cypress canopies and twisted roots draped with hanging moss running along the left and right edges, clusters of dark plum-purple and muted chartreuse toadstools on mossy islets, a winding channel of dark reflective swamp water running down the calm center, drifting low pale olive-green and deep violet swamp fog.
```

### 3.4 4스테이지 배경 (`bg_stage_4.png`) - 버려진 연금술 공방
```
An endless abandoned royal alchemy workshop hall seen from high above while flying forward: tops of tall wooden shelves crowded with dusty glass alembics, tarnished brass pipes and copper retorts running along the left and right edges, a long cracked dark stone floor running down the calm center etched with small scattered weathered bronze alchemical rune marks, moody midnight-indigo moonlight pooling on the floor with muted emerald reflections.
```

### 3.5 5스테이지 배경 (`bg_stage_5.png`) - 공허에 잠긴 요정 왕궁
```
An endless void-submerged fairy palace hall seen from high above while flying forward: tops of shattered royal-blue marble and antique-gold filigree pillars cracked by deep violet void fissures running along the left and right edges, torn velvet banners and drifting ancient parchment pages, a long broken marble floor running down the calm center crumbling away into a dark obsidian-indigo and deep violet starry void beneath.
```

---

## 4. 보스 프롬프트 블록 (`assets/bosses/boss_N_phase_1~3.png`)

- P1 조합: `[화풍 참고 지시문 (fairy_base.png 첨부)] + [LAYER_SPRITE_HEAD (square 1:1 명시)] + [VIEW_MONSTER] + [IDENTITY] + [POSE_P1] + [PALETTE] + [STYLE_BASE] + [LAYER_SPRITE_TAIL]` (`--rembg`)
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

---

## 5. 에셋 체크리스트

상태: `미생성` / `테스트` / `확정`. 확정 시 채택된 이미지를 만든 최종 프롬프트 전문을 기록한다.

| 스테이지 | 배경 `bg_stage_N.png` | 보스 P1 | 보스 P2 | 보스 P3 |
|---|---|---|---|---|
| 1 | 테스트 (2026-12-17, 세로 이음매 후처리 완료, 확인 대기) | 테스트 (2026-12-17, 확인 대기) | 미생성 | 미생성 |
| 2 | 테스트 (2026-12-17, 세로 이음매 후처리 완료, 확인 대기) | 테스트 (2026-12-17, 확인 대기) | 테스트 (2026-12-17, 확인 대기) | 미생성 |
| 3 | 테스트 (2026-12-17, 세로 이음매 후처리 완료, 확인 대기) | 테스트 (2026-12-17, 확인 대기) | 미생성 | 미생성 |
| 4 | 테스트 (2026-12-17, 세로 이음매 후처리 완료, 확인 대기) | 테스트 (2026-12-17, 확인 대기) | 미생성 | 미생성 |
| 5 | 테스트 (2026-12-17, 세로 이음매 후처리 완료, 확인 대기) | 테스트 (2026-12-17, 확인 대기) | 미생성 | 미생성 |
