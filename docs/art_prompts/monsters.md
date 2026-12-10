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
A small mossy stone spirit: a smooth, rounded granite pebble body about the size of a melon, thick patches of moss and tiny clover sprouts covering its top, two small round amber gemstone eyes set into the stone, short stubby stone nubs for arms. A thin jagged crack across its side reveals dark violet void stone inside, the mark of void corruption.
```

**PALETTE**
```
Palette: cool slate grey and weathered granite stone, mossy forest green and olive accents, amber gem eyes, deep violet and indigo inside the void crack.
```

**POSE** (폐기: 폼 A 굴러오기용으로 작성한 자세. 가로로 납작하고 오른쪽을 향해 무리용으로 맞지 않음. 무리용 POSE는 재생성 시 작성)
```
Pose: mid-roll from left to right, the body squashed into a wide, low, horizontally stretched oval shape, tilted forward in the rolling direction, moss tufts swept back toward the left, stubby arms tucked tight against its sides.
```
- 결과에서 확정된 디테일 (가이드 규칙 5): 공허 균열은 왼쪽 옆구리의 X자 모양이고, 안쪽에 별가루 같은 점이 있다. 눈과 오른팔이 몸 오른쪽에 몰린 3/4 측면 구도로 생성되었다.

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

---

## 에셋 체크리스트

상태: `미생성` / `테스트` / `확정`. 확정 시 채택된 이미지를 만든 최종 프롬프트 전문을 기록한다. 몬스터당 1장이다 (2026-12-10 변경).

| 스테이지 | 아이디 | 스프라이트 `monster_[아이디].png` |
|---|---|---|
| 1 | `moss_pebble` | 미생성 (2026-12-10 폼 A 이미지 폐기, 1:1 정면 중립 자세로 재생성 필요) |
| 1 | `gargoyle_sentinel` | 미생성 |
| 1 | `mossthorn_boar` | 미생성 |
| 2 | `spark_bat` | 미생성 |
| 2 | `storm_harpy` | 미생성 |
| 2 | `thunder_griffon` | 미생성 |
| 3 | `toadstool_mite` | 미생성 |
| 3 | `shadow_mantis` | 미생성 |
| 3 | `bog_jumper` | 미생성 |
| 4 | `lab_rat` | 미생성 |
| 4 | `homunculus_guard` | 미생성 |
| 4 | `twin_hound` | 미생성 |
| 5 | `page_imp` | 미생성 |
| 5 | `void_wraith` | 미생성 |
| 5 | `void_bug` | 미생성 |

### 확정 프롬프트 기록
- `monster_moss_pebble.png` (폐기, 2026-12-10. 폼 A용으로 생성해 무리 방식 전환 후 파일명만 바꿔 썼으나, 가로로 납작한 비율과 오른쪽을 향한 측면 구도가 정사각형 노드 칸에 맞지 않아 삭제. 파일은 커밋 `767d774`에서 확인 가능. IDENTITY와 PALETTE는 재사용한다): `assets/characters/fairy/fairy_base.png` 첨부, 1회 생성. 화풍·디자인·가로로 긴 실루엣은 의도대로 나왔고 배경 제거도 깨끗하다. 단 회전감이 약해 "구른다"보다 오른쪽으로 미끄러지는 느낌에 가깝고, 정면이 아닌 3/4 측면으로 생성되었다. 추후 교체할 수 있는 임시 확정이다 (사용자 결정). 최종 프롬프트 전문:
  `Match the art style of the attached image (a different character). Full body character illustration, entire figure inside the frame from head to feet, centered, no text, no letters, no watermark, no borders, no ground shadow, no background effects. Orthographic 2D front view, facing the viewer directly, symmetrical framing. A small mossy stone spirit: a smooth, rounded granite pebble body about the size of a melon, thick patches of moss and tiny clover sprouts covering its top, two small round amber gemstone eyes set into the stone, short stubby stone nubs for arms. A thin jagged crack across its side reveals dark violet void stone inside, the mark of void corruption. Pose: mid-roll from left to right, the body squashed into a wide, low, horizontally stretched oval shape, tilted forward in the rolling direction, moss tufts swept back toward the left, stubby arms tucked tight against its sides. Palette: cool slate grey and weathered granite stone, mossy forest green and olive accents, amber gem eyes, deep violet and indigo inside the void crack. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges on the body, clothing, props and wings (American cartoon inspired dynamic linework), but thin, soft, delicate lineart on the face for a gentler expression, combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, strong dramatic chiaroscuro lighting with deep, clearly defined form shadows on the body and clothing, pronounced volumetric three-dimensional shading. isolated on solid white background`
