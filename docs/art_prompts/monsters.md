# 스테이지 몬스터 15종 - 캐릭터 시트

- 저장 폴더: `assets/monsters/`
- 파일 규격: `monster_[아이디].png` (몬스터당 1장. 2026-12-10 폼별 이미지 `monster_[아이디]_form_[A~C].png`에서 변경)
- 시점: `VIEW_MONSTER` (정면)
- 공통 블록 및 작업 규칙은 `docs/art_style_guide.md`, 궤적 및 기믹 규칙은 기획서 6장을 따른다.
- 무리 대형 원칙 (2026-12-10 변경, 기획서 6.1): 인게임에서는 같은 스프라이트를 대형의 각 노드에 소형으로 1마리씩 배치한다. 폼은 포즈가 아닌 노드 대형이므로, 스프라이트는 궤적을 표현하지 않는 기본 전신 자세 1장으로 생성한다.
  - 소형으로 축소되므로 실루엣이 단순하고 뚜렷해야 한다.
  - **1:1 비율 (2026-12-10 추가):** 노드 칸은 정사각형이므로 몬스터 몸 전체가 가로·세로 1:1에 가깝게 들어가야 한다. 납작하거나 길쭉한 자세는 칸에 맞추면 작게 보이고 여백이 생긴다. 프롬프트에 정사각형 화면 구성을 명시한다.
  - **정면 중립 자세:** 무리는 사방으로 이동하므로 한쪽 방향을 보는 측면 구도나 이동 중 자세를 쓰지 않는다. 정면을 보고 선 기본 자세로 생성한다.
  - 아래 표의 "(구) 포즈" 칸은 이전 설계(한 마리의 자세로 궤적 표현)의 기록이며 사용하지 않는다. 폼 이름은 대형 이름으로 그대로 쓴다.
- 몬스터별 IDENTITY / PALETTE 영문 블록은 생성 착수 시 작성한다.

```
노드 번호   7 8 9   (2026-12-10 숫자패드 배치로 변경)
           4 5 6
           1 2 3
```

---

## 1스테이지: 이끼 덮인 고성 정원

| 등급 | 아이디 | 몬스터 | 컨셉 |
|---|---|---|---|
| 일반 | `moss_pebble` | 모스 페블 | 이끼가 돋은 돌멩이 정령 |
| 중갑 | `gargoyle_sentinel` | 가고일 센티넬 | 요새를 지키던 석상 방패병 |
| 강습 | `mossthorn_boar` | 이끼뿔 멧돼지 | 이끼 덮인 뿔을 가진 돌진형 멧돼지 (보스 기믹 예습: 좌우 반전) |

| 아이디 | 폼 | 이름 | 대형 노드 | (구) 포즈 |
|---|---|---|---|---|
| `moss_pebble` | A | 굴러오기 | `1-2-3` | 바닥선을 따라 가로로 구르는 자세 |
| | B | 튀어오르기 | `1-5-3` | 왼쪽 아래에서 튀어 올라 정점을 찍고 오른쪽 아래로 떨어지는 ∧ 궤도 |
| `gargoyle_sentinel` | A | 방패 방어 | `7-4-1-2` | 거대한 방패를 왼쪽에 세우고 몸을 숙인 L자 자세 |
| | B | 할버드 내려찍기 | `7-8-9-6` | 할버드를 머리 위로 가로질러 휘두르고 오른쪽으로 내려찍는 ┐ 자세 |
| | C | 꼬리 휘두르기 | `4-5-6-3` | 돌꼬리를 수평으로 휘두른 뒤 오른쪽 아래로 튕기는 자세 |
| `mossthorn_boar` | A | 돌진 후 들이받기 | `1-2-3-6-9` | 바닥을 따라 돌진한 뒤 오른쪽으로 치솟는 J자 자세 |
| | B | 퍼올려 내리찍기 | `1-5-9-6-3` | 뿔로 대각선 위로 퍼올린 뒤 오른쪽으로 내리찍는 자세 |
| | C | 급선회 | `7-8-9-5-1` | 위쪽을 가로질러 달리다 대각선으로 꺾어 되돌아오는 7자 자세 |

### 프롬프트 블록

#### 모스 페블 (`moss_pebble`)
- 조합: [화풍 참고 지시문] + LAYER_SPRITE_HEAD + VIEW_MONSTER + IDENTITY + POSE + PALETTE + STYLE_BASE + LAYER_SPRITE_TAIL
- `fairy_base.png`를 화풍 참고로 첨부했다 (가이드 규칙 1).

**IDENTITY**
```
A small mossy stone spirit: a smooth, compact rounded granite pebble body (nearly spherical 1:1 silhouette, not flat or wide), thick lush patches of dark green moss and tiny clover sprouts covering its top, two small round gemstone eyes set symmetrically into the front of the stone looking straight forward, two short stubby stone nubs for arms sticking out slightly on its left and right sides, with one small edge of its lower granite body subtly darkened and stained deep dusk-violet as a faint mark of void taint.
```

**PALETTE**
```
Palette: cool slate grey and weathered granite stone, mossy forest green and olive accents.
```

**POSE** (2026-12-16 무리용 1:1 정면 중립 자세로 갱신)
```
Pose: facing directly forward toward the viewer in a balanced symmetrical neutral upright stance, compact round body filling the 1:1 square evenly, stubby stone arms held slightly out at both sides, sturdy alert posture.
```

#### 가고일 센티넬 (`gargoyle_sentinel`)
- 조합: [화풍 참고 지시문] + LAYER_SPRITE_HEAD + VIEW_MONSTER + IDENTITY + POSE + PALETTE + STYLE_BASE + LAYER_SPRITE_TAIL
- `fairy_base.png`를 화풍 참고로 첨부했다 (가이드 규칙 1).

**IDENTITY**
```
A stocky, heavily-built stone gargoyle sentinel statue from a ruined castle garden: weathered dark slate-grey carved granite body with thick mossy green patches and tiny ivy vines on its shoulders and stone crest, stout armored chest and broad shoulders, short curved stone horns, fierce carved gargoyle face with two small round gemstone eyes looking straight ahead, compact folded stone bat wings with subtly darkened shadowy-indigo wingtips framing its back to keep a bold square 1:1 silhouette, a thick stubby stone tail curled neatly behind one leg, holding a heavy rectangular mossy carved stone shield upright on its left side whose old carved emblem is faintly stained dark void-ink black, and gripping a short chunky weathered iron-and-stone halberd upright on its right side.
```

**PALETTE**
```
Palette: weathered dark slate grey and granite stone, mossy forest green and olive vines, tarnished iron.
```

**POSE** (2026-12-16 무리용 1:1 정면 중립 자세)
```
Pose: facing directly forward toward the viewer in a solid, planted front-facing guard stance, compact heavy silhouette fitting cleanly inside a 1:1 square (neither overly tall nor wide), sturdy feet planted evenly, clear readable silhouette even when scaled down small.
```

#### 이끼뿔 멧돼지 (`mossthorn_boar`)
- 조합: [화풍 참고 지시문] + LAYER_SPRITE_HEAD + VIEW_MONSTER + IDENTITY + POSE + PALETTE + STYLE_BASE + LAYER_SPRITE_TAIL
- `fairy_base.png`를 화풍 참고로 첨부했다 (가이드 규칙 1).

**IDENTITY**
```
A burly, heavily-built wild boar monster from a ruined mossy castle garden: thick bristly dark umber and charcoal-brown fur covered along its broad hunched shoulders and back with dense patches of forest-green moss, tangled dark thorny briar vines with faint void-darkened plum thorns twisting around its horns, and rough mossy stone-bark ridges; massive symmetrically curved weathered ivory-grey tusks with subtly blackened tips jutting upward from its snout and thick thorny moss-covered horns curving symmetrically outward and upward from its brow; fierce wild boar face staring straight forward with two small round eyes, broad dark snout, pointed notched ears; sturdy armored front legs and cloven hooves planted solidly ahead.
```

**PALETTE**
```
Palette: dark umber brown and charcoal fur, weathered grey-ivory tusks, mossy forest green and olive thorny vines, dark slate stone-bark accents.
```

**POSE** (2026-12-16 무리용 1:1 정면 중립 자세)
```
Pose: facing directly forward toward the viewer in a solid, symmetrical front-facing braced stance, head slightly lowered showing both horns and tusks symmetrically, compact heavy rounded silhouette fitting cleanly inside a 1:1 square (neither overly tall nor wide), clear bold readable silhouette even when scaled down small.
```

## 2스테이지: 뇌운의 절벽 섬

| 등급 | 아이디 | 몬스터 | 컨셉 |
|---|---|---|---|
| 일반 | `spark_bat` | 스파크 박쥐 | 정전기를 두른 작은 박쥐 |
| 암살 | `storm_harpy` | 폭풍 하피 | 폭풍 속에서 낚아채는 암살자 하피 |
| 강습 | `thunder_griffon` | 썬더 그리폰 | 번개를 두른 그리폰 (보스 기믹 예습: 측면 진입) |

| 아이디 | 폼 | 이름 | 대형 노드 | (구) 포즈 |
|---|---|---|---|---|
| `spark_bat` | A | 날갯짓 | `7-5-9` | 양 날개를 위로 쳐든 ∨ 자세 |
| | B | 활강 | `7-5-3` | 왼쪽 위에서 오른쪽 아래로 미끄러지는 사선 활강 |
| `storm_harpy` | A | 낚아채기 | `7-5-3-2` | 사선으로 급강하하며 발톱으로 낚아채는 자세 |
| | B | 상승 기류 | `1-4-5-8` | 계단식으로 솟구치는 자세 |
| | C | 칼깃 베기 | `9-5-1-2` | 날개깃을 사선으로 휘둘러 베는 자세 |
| `thunder_griffon` | A | 번개 발톱 | `7-8-5-6-3` | 번개처럼 꺾이는 지그재그 발톱 공격 |
| | B | 선회 비행 | `8-4-5-6-2` (가안, 2026-12-10 닫힌 궤적 `8-4-2-6-8`에서 교체) | 마름모 궤도로 원을 그리며 선회하는 자세 |
| | C | 벌린 부리 | `7-4-2-6-9` | 부리와 날개를 크게 벌려 위협하는 자세 |

### 프롬프트 블록

#### 스파크 박쥐 (`spark_bat`)
- 조합: [화풍 참고 지시문] + LAYER_SPRITE_HEAD + VIEW_MONSTER + IDENTITY + POSE + PALETTE + STYLE_BASE + LAYER_SPRITE_TAIL
- `fairy_base.png`를 화풍 참고로 첨부했다 (가이드 규칙 1).

**IDENTITY**
```
A small static-charged storm bat monster from a thundercloud cliff island: compact plump dark navy-indigo furry bat body, oversized notched pointed bat ears with spiked yellow-gold static fur tufts, fierce round bright eyes and tiny fangs, two leathery dark slate-blue bat wings traced with jagged golden lightning-bolt veins tinged faintly with dark void-violet static along the outer membrane edges, framed compactly on both sides to form a bold 1:1 square silhouette, short clawed bat feet tucked below.
```

**PALETTE**
```
Palette: dark navy indigo fur, storm slate blue wing membranes, bright golden-yellow lightning markings.
```

**POSE** (2026-12-16 무리용 1:1 정면 중립 자세)
```
Pose: facing directly forward toward the viewer in a balanced symmetrical hovering neutral stance, wings arched compactly around its body filling the 1:1 square evenly, clear bold silhouette even when scaled down small.
```

#### 폭풍 하피 (`storm_harpy`)
- 조합: [화풍 참고 지시문] + LAYER_SPRITE_HEAD + VIEW_MONSTER + IDENTITY + POSE + PALETTE + STYLE_BASE + LAYER_SPRITE_TAIL
- `fairy_base.png`를 화풍 참고로 첨부했다 (가이드 규칙 1).

**IDENTITY**
```
A fierce storm harpy assassin monster from a thundercloud cliff island: compact predatory bird-woman monster with storm-grey and deep slate-blue plumage whose longest primary feather tips are subtly dipped in dark void-ink indigo, sharp swept-back feather head crest, fierce feline-avian face with bright eyes, weathered dark leather chest harness with brass buckles and a small dark void-etched medallion at the sternum, blade-sharp metallic storm-grey primary wing feathers with crisp golden lightning chevron stripes folded high and arched symmetrically behind her shoulders to create a bold 1:1 square silhouette, powerful armored eagle talons gripping forward cleanly below.
```

**PALETTE**
```
Palette: storm cloud grey, deep slate blue, steel feather tips, weathered dark brown leather, golden lightning markings.
```

**POSE** (2026-12-16 무리용 1:1 정면 중립 자세)
```
Pose: facing directly forward toward the viewer in a compact balanced mid-air predatory ready stance, body upright and centered filling the 1:1 square evenly, clear bold readable silhouette even when scaled down small.
```

#### 썬더 그리폰 (`thunder_griffon`)
- 조합: [화풍 참고 지시문] + LAYER_SPRITE_HEAD + VIEW_MONSTER + IDENTITY + POSE + PALETTE + STYLE_BASE + LAYER_SPRITE_TAIL
- `fairy_base.png`를 화풍 참고로 첨부했다 (가이드 규칙 1).

**IDENTITY**
```
A powerful thunder griffon monster from a thundercloud cliff island: muscular compact beast with a fierce dark storm-grey eagle head, sharp hooked bronze-gold beak, feathered ear tufts, intense eyes staring straight ahead, broad tawny-charcoal lion chest and powerful armored front legs ending in darkened obsidian-black void-tainted eagle talons planted squarely, large storm-blue feathered wings with crisp golden lightning-bolt patterns and subtle shadowy-plum storm streaks arched symmetrically behind its shoulders to fill a compact 1:1 square frame, tufted lion tail curled neatly behind.
```

**PALETTE**
```
Palette: storm slate grey, deep navy-blue feathers, dark charcoal-tawny fur, burnished bronze-gold beak and lightning patterns.
```

**POSE** (2026-12-16 무리용 1:1 정면 중립 자세)
```
Pose: facing directly forward toward the viewer in a solid, symmetrical planted front stance, compact muscular body and arched wings filling the 1:1 square evenly, clear bold silhouette even when scaled down small.
```

## 3스테이지: 독안개 늪 숲

| 등급 | 아이디 | 몬스터 | 컨셉 |
|---|---|---|---|
| 일반 | `toadstool_mite` | 독버섯 진드기 | 독버섯 갓을 등에 진 진드기 |
| 암살 | `shadow_mantis` | 그림자 사마귀 | 늪 안개에 숨어 낫을 휘두르는 사마귀 |
| 강습 | `bog_jumper` | 늪 도약거미 | 거미줄을 타고 도약하는 거미 (보스 기믹 예습: 회전) |

| 아이디 | 폼 | 이름 | 대형 노드 | (구) 포즈 |
|---|---|---|---|---|
| `toadstool_mite` | A | 기어오르기 | `7-4-1` | 왼쪽 세로로 기어가는 자세 |
| | B | 폴짝 뛰기 | `4-8-6` | 작게 ∧ 궤도로 뛰는 자세 |
| `shadow_mantis` | A | 낫 휘두르기 | `7-8-5-3` | 낫을 위로 휘둘러 사선으로 내려긋는 자세 |
| | B | 낫 치켜들기 | `1-4-7-8` | 낫을 왼쪽 위로 치켜든 Γ 자세 |
| | C | 찌르기 | `1-5-9-6` | 사선으로 찌른 뒤 끝을 꺾는 자세 |
| `bog_jumper` | A | 도약 | `1-4-7-8-9` | 왼쪽으로 솟구쳐 위쪽을 가로지르는 Γ 자세 |
| | B | 줄 타고 내려오기 | `8-5-2-3-6` | 거미줄을 타고 내려와 오른쪽으로 감아올리는 J 자세 |
| | C | 독침 | `7-5-3-6-9` | 사선으로 찌른 뒤 오른쪽 위로 튕기는 √ 자세 |

### 프롬프트 블록

#### 독버섯 진드기 (`toadstool_mite`)
- 조합: [화풍 참고 지시문] + LAYER_SPRITE_HEAD + VIEW_MONSTER + IDENTITY + POSE + PALETTE + STYLE_BASE + LAYER_SPRITE_TAIL
- `fairy_base.png`를 화풍 참고로 첨부했다 (가이드 규칙 1).

**IDENTITY**
```
A small toxic toadstool mite monster from a poison-mist swamp forest: a compact plump beetle-like swamp mite carrying a huge bulbous earthy plum-brown mushroom cap speckled with toxic chartreuse-green spots and a few dark void-violet corrupted spore blotches near the rim, cream-beige underside gills; underneath the rim of the mushroom cap are its dark olive-brown chitin face, two small round glossy eyes, tiny curved mandibles, and six short stubby armored insect legs planted symmetrically on both sides.
```

**PALETTE**
```
Palette: dark plum purple mushroom cap, toxic chartreuse-green spots, earthy swamp olive-brown chitin, muted cream gills.
```

**POSE** (2026-12-16 무리용 1:1 정면 중립 자세)
```
Pose: facing directly forward toward the viewer in a balanced symmetrical neutral standing stance, compact rounded mushroom-and-mite silhouette filling the 1:1 square evenly, clear bold silhouette even when scaled down small.
```

#### 그림자 사마귀 (`shadow_mantis`)
- 조합: [화풍 참고 지시문] + LAYER_SPRITE_HEAD + VIEW_MONSTER + IDENTITY + POSE + PALETTE + STYLE_BASE + LAYER_SPRITE_TAIL
- `fairy_base.png`를 화풍 참고로 첨부했다 (가이드 규칙 1).

**IDENTITY**
```
A menacing shadow mantis assassin monster from a poison-mist swamp forest: sleek armored praying mantis creature with dark swamp-olive and deep charcoal-teal chitin plates, jagged leaf-like shoulder spines, triangular mantis head with two sharp glossy compound eyes and swept antennae, two huge curved serrated bone-olive scythe forearms whose sharp blade tips are darkened with shadowy void-black corrosion, held symmetrically inward and upright in a tight defensive-ambush guard framing its torso, four sturdy insect legs planted symmetrically in a compact low crouch so the whole creature fits tightly inside a 1:1 square.
```

**PALETTE**
```
Palette: dark swamp olive, deep charcoal teal, tarnished bone-green scythe edges, toxic lime accents.
```

**POSE** (2026-12-16 무리용 1:1 정면 중립 자세)
```
Pose: facing directly forward toward the viewer in a compact symmetrical front-facing ambush stance, scythe forearms folded cleanly close to its sides filling the 1:1 square evenly, clear bold silhouette even when scaled down small.
```

#### 늪 도약거미 (`bog_jumper`)
- 조합: [화풍 참고 지시문] + LAYER_SPRITE_HEAD + VIEW_MONSTER + IDENTITY + POSE + PALETTE + STYLE_BASE + LAYER_SPRITE_TAIL
- `fairy_base.png`를 화풍 참고로 첨부했다 (가이드 규칙 1).

**IDENTITY**
```
A burly bog jumper spider monster from a poison-mist swamp forest: heavy compact dark charcoal-brown and mossy swamp-green bristly jumping spider body, rounded striped abdomen rising behind its head marked with an eerie distorted dark-plum void eyespot pattern, cluster of glossy bright spider eyes (two large forward eyes flanked by smaller eyes) staring directly ahead, thick dark venomous chelicerae fangs tipped with murky dark-violet and acid-green venom, eight chunky armored striped spider legs tucked tightly and symmetrically around its body ready to spring, creating a bold compact 1:1 square silhouette.
```

**PALETTE**
```
Palette: dark charcoal plum, mossy swamp green, toxic chartreuse-lime fang tips and leg bands.
```

**POSE** (2026-12-16 무리용 1:1 정면 중립 자세)
```
Pose: facing directly forward toward the viewer in a compact symmetrical crouched ready-to-leap stance, legs tightly framing the body to fill the 1:1 square evenly, clear bold silhouette even when scaled down small.
```

## 4스테이지: 버려진 연금술 공방

| 등급 | 아이디 | 몬스터 | 컨셉 |
|---|---|---|---|
| 일반 | `lab_rat` | 실험체 쥐 | 연금 약품에 오염된 실험용 쥐 |
| 중갑 | `homunculus_guard` | 호문쿨루스 갑주병 | 연금 갑주를 두른 인조 병사 |
| 강습 | `twin_hound` | 쌍두 사냥개 | 머리가 둘인 키메라 사냥개 (보스 기믹 예습: 좌우 반전 연속) |

| 아이디 | 폼 | 이름 | 대형 노드 | (구) 포즈 |
|---|---|---|---|---|
| `lab_rat` | A | 종종걸음 | `1-2-3` | 바닥을 따라 종종 달리는 자세 |
| | B | 뛰어오르기 | `1-5-9` | 왼쪽 아래에서 오른쪽 위로 뛰어오르는 사선 자세 |
| `homunculus_guard` | A | 방패 밀치기 | `4-5-6-9` | 방패를 수평으로 밀친 뒤 올려치는 자세 |
| | B | 망치 내려치기 | `7-8-5-2` | 망치를 들어 중앙으로 내려치는 자세 |
| | C | 증기 분사 | `1-2-5-8` | 등의 배관에서 증기가 위로 솟구치는 ⅃ 자세 |
| `twin_hound` | A | 도약 물기 | `1-4-7-5-3` | 왼쪽으로 뛰어올랐다가 사선으로 덮치는 자세 |
| | B | 덮치기 | `9-8-7-5-3` | 위쪽을 가로질러 달린 뒤 사선으로 내리꽂는 자세 |
| | C | 꼬리 휘감기 | `8-5-2-1-4` | 중앙으로 내려와 왼쪽으로 휘감아 올리는 자세 |

### 프롬프트 블록

#### 실험체 쥐 (`lab_rat`)
- 조합: [화풍 참고 지시문] + LAYER_SPRITE_HEAD + VIEW_MONSTER + IDENTITY + POSE + PALETTE + STYLE_BASE + LAYER_SPRITE_TAIL
- `fairy_base.png`를 화풍 참고로 첨부했다 (가이드 규칙 1).

**IDENTITY**
```
A mutated alchemical lab rat monster from an abandoned alchemy workshop: plump scruffy dusty-grey and warm taupe-ochre fur (not pure white) with a small dark stain near its shoulder strap, hunched sturdy body, oversized notched dusty-pink ears, fierce glossy eyes, bared buck teeth and whiskers, wearing a battered brown leather workshop harness with brass buckles and a small corked glass vial filled with murky emerald-green potion swirled with dark void-violet reagent strapped to its shoulder, stubby clawed paws planted squarely, curled dusky-pink tail neatly tucked behind its body.
```

**PALETTE**
```
Palette: dusty slate grey and warm taupe fur, weathered brown leather, tarnished brass, emerald-green potion vial.
```

**POSE** (2026-12-16 무리용 1:1 정면 중립 자세)
```
Pose: facing directly forward toward the viewer in a compact symmetrical front-facing crouched stance, rounded body filling the 1:1 square evenly, clear bold silhouette even when scaled down small.
```

#### 호문쿨루스 갑주병 (`homunculus_guard`)
- 조합: [화풍 참고 지시문] + LAYER_SPRITE_HEAD + VIEW_MONSTER + IDENTITY + POSE + PALETTE + STYLE_BASE + LAYER_SPRITE_TAIL
- `fairy_base.png`를 화풍 참고로 첨부한다 (가이드 규칙 1).

**IDENTITY**
```
A stocky, heavily armored alchemical homunculus guard from an abandoned alchemy workshop: stout artificial soldier encased in riveted dark iron and tarnished antique-brass plate armor with faint dark void-tarnish seeping along a few armor seams, domed riveted iron visor helmet with two bright eye slits staring straight ahead, bulky rounded brass shoulder pauldrons with two short curved copper exhaust pipes rising neatly behind its shoulders, small alchemy glass gauges embedded in its belt filled with murky emerald and dark violet reagent, gripping a chunky riveted iron-and-brass war hammer upright in its right gauntlet and holding a heavy hexagonal brass-rimmed iron alchemy shield upright on its left arm, sturdy armored boots planted wide.
```

**PALETTE**
```
Palette: dark forged iron, tarnished antique brass and copper, weathered brown leather straps, emerald glass accents.
```

**POSE** (2026-12-16 무리용 1:1 정면 중립 자세)
```
Pose: facing directly forward toward the viewer in a solid, symmetrical front-facing guard stance, compact heavy square silhouette fitting cleanly inside a 1:1 square, clear bold silhouette even when scaled down small.
```

#### 쌍두 사냥개 (`twin_hound`)
- 조합: [화풍 참고 지시문] + LAYER_SPRITE_HEAD + VIEW_MONSTER + IDENTITY + POSE + PALETTE + STYLE_BASE + LAYER_SPRITE_TAIL
- `fairy_base.png`를 화풍 참고로 첨부한다 (가이드 규칙 1).

**IDENTITY**
```
A fierce two-headed chimera hound monster from an abandoned alchemy workshop: compact muscular dark charcoal-russet wolf-hound beast with two snarling wolf heads side by side facing straight forward, matching fierce eyes, pointed notched ears, and bared fangs stained faintly dark plum at the tips; wearing heavy riveted brown leather and tarnished brass alchemy collars with small cracked glass catalyst vials filled with dark void-tinted reagent clipped to the chest harness; broad muscular shoulders and four sturdy clawed hound legs planted squarely in a symmetrical crouched pounce-ready stance filling the 1:1 square cleanly.
```

**PALETTE**
```
Palette: dark charcoal and russet-brown fur, weathered brown leather, tarnished brass collars, emerald potion accents.
```

**POSE** (2026-12-16 무리용 1:1 정면 중립 자세)
```
Pose: facing directly forward toward the viewer in a solid symmetrical crouched stance, both heads facing directly ahead, compact heavy silhouette fitting cleanly inside a 1:1 square, clear bold silhouette even when scaled down small.
```

## 5스테이지: 공허에 잠긴 요정 왕궁

| 등급 | 아이디 | 몬스터 | 컨셉 |
|---|---|---|---|
| 일반 | `page_imp` | 페이지 임프 | 금지된 마도서에서 떨어져 나온 요마 |
| 중갑 | `void_wraith` | 공허 갑주 망령 | 왕궁 근위대 갑주에 깃든 공허의 망령 |
| 강습 | `void_bug` | 보이드 버그 | 공허 균열에서 쏟아지는 갑충 (보스 기믹 예습: 은폐) |

| 아이디 | 폼 | 이름 | 대형 노드 | (구) 포즈 |
|---|---|---|---|---|
| `page_imp` | A | 책장 넘기기 | `7-8-9` | 위쪽을 가로질러 펄럭이는 자세 |
| | B | 꼬리불꽃 | `4-2-6` | 꼬리불꽃이 아래로 처지는 작은 ∨ 자세 |
| `void_wraith` | A | 대검 내려베기 | `8-5-2-3` | 대검을 중앙으로 내려베고 끝을 오른쪽으로 꺾는 자세 |
| | B | 횡베기 | `7-4-5-6` | 대검을 내려 수평으로 베는 자세 |
| | C | 방패 밀치기 | `9-6-5-4` | 방패를 오른쪽에서 왼쪽으로 밀치는 자세 |
| `void_bug` | A | 지그재그 돌진 | `9-8-5-4-1` | 지그재그로 꺾이며 돌진하는 자세 |
| | B | 공허 소용돌이 | `7-8-4-5-3` (가안, 2026-12-10 닫힌 궤적 `7-8-5-4-7`에서 교체) | 작은 사각 궤도로 맴도는 자세 |
| | C | 갈퀴 다리 | `1-4-5-6-3` | 다리를 ∩ 모양으로 펼친 자세 |

### 프롬프트 블록

#### 페이지 임프 (`page_imp`)
- 조합: [화풍 참고 지시문] + LAYER_SPRITE_HEAD + VIEW_MONSTER + IDENTITY + POSE + PALETTE + STYLE_BASE + LAYER_SPRITE_TAIL
- `fairy_base.png`를 화풍 참고로 첨부한다 (가이드 규칙 1).

**IDENTITY**
```
A mischievous forbidden-grimoire page imp monster from a void-submerged fairy palace: compact plump dark charcoal-slate imp body with small curved obsidian horns, big pointed ears, wicked grin and bright eyes; sprouting two large folded warm aged-parchment paper wings from its back (rich warm tan-ochre aged parchment color, edged with singed soot-black borders and covered in crisp dark ink arcane runes with small blotches of dark void-violet forbidden ink); tattered warm parchment strips wrapped around its waist like a loincloth, tiny dark clawed hands and feet tucked compactly, a thin dark pointed tail curled neatly behind.
```

**PALETTE**
```
Palette: dark indigo charcoal, warm aged ochre-tan parchment, dark ink runes, crimson-gold singed edges.
```

**POSE** (2026-12-16 무리용 1:1 정면 중립 자세)
```
Pose: facing directly forward toward the viewer in a balanced symmetrical hovering neutral stance, parchment wings arched neatly to fill the 1:1 square evenly, clear bold silhouette even when scaled down small.
```

#### 공허 갑주 망령 (`void_wraith`)
- 조합: [화풍 참고 지시문] + LAYER_SPRITE_HEAD + VIEW_MONSTER + IDENTITY + POSE + PALETTE + STYLE_BASE + LAYER_SPRITE_TAIL
- `fairy_base.png`를 화풍 참고로 첨부한다 (가이드 규칙 1).

**IDENTITY**
```
A haunted royal palace guard armor wraith monster from a void-submerged fairy palace: stocky imposing ornate tarnished silver and deep royal-blue plate armor with antique gold royal filigree trim, crested royal knight visor helmet and armor joints filled with dense shadowy void-black darkness instead of a physical body and two sharp eyes peering from inside the helmet, tattered deep royal-blue and charcoal tabard hanging at the waist, gripping a chunky ornate royal greatsword upright in its right gauntlet and holding a bold gold-trimmed royal kite shield upright on its left arm, heavy armored greaves planted solidly.
```

**PALETTE**
```
Palette: tarnished polished silver, deep royal indigo and midnight blue, antique gold filigree, dark plum tabard.
```

**POSE** (2026-12-16 무리용 1:1 정면 중립 자세)
```
Pose: facing directly forward toward the viewer in a solid, symmetrical front-facing guard stance, compact heavy square silhouette fitting cleanly inside a 1:1 square, clear bold silhouette even when scaled down small.
```

#### 보이드 버그 (`void_bug`)
- 조합: [화풍 참고 지시문] + LAYER_SPRITE_HEAD + VIEW_MONSTER + IDENTITY + POSE + PALETTE + STYLE_BASE + LAYER_SPRITE_TAIL
- `fairy_base.png`를 화풍 참고로 첨부한다 (가이드 규칙 1).

**IDENTITY**
```
A heavily armored void scarab-beetle monster from a void-submerged fairy palace: compact burly dark obsidian-slate glossy chitin carapace adorned with sharp antique-gold geometric rune ridges and subtle iridescent deep-violet void markings etched along the wing-shell seam, massive symmetrical curved horned stag-beetle mandibles framing its head, cluster of fierce glossy eyes looking straight forward, six thick segmented razor-clawed chitin legs tucked symmetrically around its body to form a bold compact 1:1 square silhouette.
```

**PALETTE**
```
Palette: dark obsidian indigo, deep royal violet chitin, antique gold rune ridges.
```

**POSE** (2026-12-16 무리용 1:1 정면 중립 자세)
```
Pose: facing directly forward toward the viewer in a solid, symmetrical crouched ready stance, mandibles and armored legs filling the 1:1 square evenly, clear bold silhouette even when scaled down small.
```

---

## 에셋 체크리스트

상태: `미생성` / `테스트` / `확정`. 확정 시 채택된 이미지를 만든 최종 프롬프트 전문을 기록한다. 몬스터당 1장이다 (2026-12-10 변경).

| 스테이지 | 아이디 | 스프라이트 `monster_[아이디].png` |
|---|---|---|
| 1 | `moss_pebble` | 미생성 (2026-12-16 테스트 이미지 폐기 예정: 기획에 없던 공통 요소(호박색 눈, 보라 균열) 포함. 해당 문구를 뺀 프롬프트로 재생성 필요) |
| 1 | `gargoyle_sentinel` | 미생성 (2026-12-16 테스트 이미지 폐기 예정: 기획에 없던 공통 요소(호박색 눈, 보라 균열) 포함. 해당 문구를 뺀 프롬프트로 재생성 필요) |
| 1 | `mossthorn_boar` | 미생성 (2026-12-16 테스트 이미지 폐기 예정: 기획에 없던 공통 요소(호박색 눈, 보라 균열) 포함. 해당 문구를 뺀 프롬프트로 재생성 필요) |
| 2 | `spark_bat` | 미생성 (2026-12-16 테스트 이미지 폐기 예정: 기획에 없던 공통 요소(호박색 눈, 보라 균열) 포함. 해당 문구를 뺀 프롬프트로 재생성 필요) |
| 2 | `storm_harpy` | 미생성 (2026-12-16 테스트 이미지 폐기 예정: 기획에 없던 공통 요소(호박색 눈, 보라 균열) 포함. 해당 문구를 뺀 프롬프트로 재생성 필요) |
| 2 | `thunder_griffon` | 미생성 (2026-12-16 테스트 이미지 폐기 예정: 기획에 없던 공통 요소(호박색 눈, 보라 균열) 포함. 해당 문구를 뺀 프롬프트로 재생성 필요) |
| 3 | `toadstool_mite` | 미생성 (2026-12-16 테스트 이미지 폐기 예정: 기획에 없던 공통 요소(호박색 눈, 보라 균열) 포함. 해당 문구를 뺀 프롬프트로 재생성 필요) |
| 3 | `shadow_mantis` | 미생성 (2026-12-16 테스트 이미지 폐기 예정: 기획에 없던 공통 요소(호박색 눈, 보라 균열) 포함. 해당 문구를 뺀 프롬프트로 재생성 필요) |
| 3 | `bog_jumper` | 미생성 (2026-12-16 테스트 이미지 폐기 예정: 기획에 없던 공통 요소(호박색 눈, 보라 균열) 포함. 해당 문구를 뺀 프롬프트로 재생성 필요) |
| 4 | `lab_rat` | 미생성 (2026-12-16 테스트 이미지 폐기 예정: 기획에 없던 공통 요소(호박색 눈, 보라 균열) 포함. 해당 문구를 뺀 프롬프트로 재생성 필요) |
| 4 | `homunculus_guard` | 테스트 (2026-12-16, 수정 프롬프트 기준 생성, 확인 대기) |
| 4 | `twin_hound` | 테스트 (2026-12-16, 수정 프롬프트 기준 생성, 확인 대기) |
| 5 | `page_imp` | 미생성 |
| 5 | `void_wraith` | 미생성 |
| 5 | `void_bug` | 미생성 |

### 확정 프롬프트 기록
- `monster_moss_pebble.png` (폐기, 2026-12-10. 폼 A용으로 생성해 무리 방식 전환 후 파일명만 바꿔 썼으나, 가로로 납작한 비율과 오른쪽을 향한 측면 구도가 정사각형 노드 칸에 맞지 않아 삭제. 파일은 커밋 `767d774`에서 확인 가능. IDENTITY와 PALETTE는 재사용한다): `assets/characters/fairy/fairy_base.png` 첨부, 1회 생성. 화풍·디자인·가로로 긴 실루엣은 의도대로 나왔고 배경 제거도 깨끗하다. 단 회전감이 약해 "구른다"보다 오른쪽으로 미끄러지는 느낌에 가깝고, 정면이 아닌 3/4 측면으로 생성되었다. 추후 교체할 수 있는 임시 확정이다 (사용자 결정). 최종 프롬프트 전문:
  `Match the art style of the attached image (a different character). Full body character illustration, entire figure inside the frame from head to feet, centered, no text, no letters, no watermark, no borders, no ground shadow, no background effects. Orthographic 2D front view, facing the viewer directly, symmetrical framing. A small mossy stone spirit: a smooth, rounded granite pebble body about the size of a melon, thick patches of moss and tiny clover sprouts covering its top, two small round amber gemstone eyes set into the stone, short stubby stone nubs for arms. A thin jagged crack across its side reveals dark violet void stone inside, the mark of void corruption. Pose: mid-roll from left to right, the body squashed into a wide, low, horizontally stretched oval shape, tilted forward in the rolling direction, moss tufts swept back toward the left, stubby arms tucked tight against its sides. Palette: cool slate grey and weathered granite stone, mossy forest green and olive accents, amber gem eyes, deep violet and indigo inside the void crack. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges on the body, clothing, props and wings (American cartoon inspired dynamic linework), but thin, soft, delicate lineart on the face for a gentler expression, combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, strong dramatic chiaroscuro lighting with deep, clearly defined form shadows on the body and clothing, pronounced volumetric three-dimensional shading. isolated on solid white background`
