# 보스 등장 WARNING 연출 이미지 5장 생성 작업 지시서 (Antigravity용, 2026-12-31)

이 파일만 읽고 그대로 실행한다. 지금 코드로만 그린 보스 등장 경보(단색 띠와 빨간 글자)를 그림으로 바꾼다. 글자, 움직임, 빛은 Claude Code가 코드로 더하므로 그림에는 넣지 않는다.

## 1. 작업 규칙

1. 아래 진행표에서 상태가 `미생성`인 항목을 위에서부터 1장씩 순서대로 생성한다. `완료`인 항목은 건너뛴다.
2. 프롬프트는 3장의 전문을 수정·요약·추가 없이 그대로 쓴다. 이미지는 첨부하지 않는다. 1·4·5번은 가로 16:9, 2·3번은 1:1이다.
3. 에셋당 이미지 1장만 생성한다. 결과가 마음에 들지 않아도 다시 생성하지 않는다. 서브에이전트에도 1회 생성 후 즉시 반환하도록 지시한다.
4. 저장
   - 배경 제거 전 원본: `assets/_raw/` 아래 진행표의 원본 파일명. **반드시 남긴다**.
   - 배경 제거(rembg)한 투명 PNG: 진행표의 저장 위치.
   - 여백 자르기, 회전, 크기 비율 변경, 틈 직접 지우기를 하지 않는다.
   - 배경 제거는 rembg가 설치된 Python 3.13으로 한다. 시작하기 전에 rembg를 불러올 수 있는지 확인하고, 안 되면 생성하지 말고 사용자에게 알린다.
5. 1장을 저장할 때마다 **바로** 진행표의 상태를 `완료`로 바꾼다.
6. 결과물 평가는 하지 않는다. 검수는 Claude Code가 한다.
7. 이 파일의 진행표와 중단 기록 외의 문서와 코드는 수정하지 않는다. 커밋과 푸시도 하지 않는다.
8. 5장이 모두 `완료`가 되면 멈춘다(STOP 10). 다른 에셋은 생성하지 않는다.

### 중단과 재개

- 할당량 초과(429): 재시도하지 않고 바로 멈춘다. 중단 기록에 시각, 마지막 완료 파일, 할당량이 풀리는 시각을 적고 사용자에게 알린다.
- 서버 오류(503 등)로 이미지가 나오지 않은 경우: 생성 횟수로 세지 않는다. 같은 조건으로 2번까지 다시 호출하고, 그래도 안 되면 위와 같이 기록하고 멈춘다.
- 원본은 있는데 투명 PNG가 저장되지 않았으면 다시 생성하지 않고 배경 제거부터 이어서 한다.
- 재개: 같은 명령을 다시 받으면 진행표의 첫 `미생성` 항목부터 이어서 한다.

## 2. 진행표

| 번호 | 내용 | 저장 위치 | 원본 파일명 | 상태 |
|---|---|---|---|---|
| 1 | 룬 사슬 띠 (화면 위아래를 가로지름, 가로 16:9) | `assets/bosses/fx_warn_band.png` | `fx_warn_band_v1.png` | 완료 |
| 2 | 가시 룬 고리 (천천히 회전) | `assets/bosses/fx_warn_ring.png` | `fx_warn_ring_v1.png` | 완료 |
| 3 | 공허의 눈 (고리 가운데서 떠짐) | `assets/bosses/fx_warn_eye.png` | `fx_warn_eye_v1.png` | 완료 |
| 4 | WARNING 글자 받침 (가로 16:9, 글자 없음) | `assets/bosses/fx_warn_plate.png` | `fx_warn_plate_v1.png` | 완료 |
| 5 | 보스 이름 카드 틀 (가로 16:9, 글자 없음) | `assets/ui/ui_boss_card.png` | `ui_boss_card_v1.png` | 완료 |

- 검수 (2026-12-31, STOP 10): 5장 모두 통과. 띠는 이어 붙여도 이음새가 없다. 덩굴 틈에 남은 흰 점 29픽셀만 지웠다 (원본은 `_raw`).
- WARNING 글자는 그림 파일이 아니라 게임 글꼴로 실행 중에 한 번 그려 둔다.

### 중단 기록

- (없음)

## 3. 프롬프트 전문

### 1. `fx_warn_band`
```
Single seamless straight game sprite strip, wide horizontal 16:9 composition, one straight band running perfectly horizontally across the full width of the frame from the left edge to the right edge, both ends cut off flat exactly at the image edges so it tiles end to end, constant thickness of about one quarter of the image height with the space above and below it left plain white, centered vertically, flat orthographic front view, no characters, no creatures, no hands, no text, no letters, no numbers, no watermark, no ground shadow, no background effects. A heavy ceremonial sealing band: a flat strip of dark blackened iron with thin tarnished antique-gold rims along the top and bottom edges, evenly spaced round iron rivets, and a repeating row of carved abstract diamond and hook shaped geometric notches inlaid with solid deep crimson enamel, with thorny dark iron briars wrapped loosely around the strip at regular intervals. The notches are abstract geometric marks, not letters. Palette: blackened iron, deep crimson, tarnished antique gold, dark plum shadows. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges (American cartoon inspired dynamic linework), combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, strong dramatic chiaroscuro lighting with deep, clearly defined form shadows, pronounced volumetric three-dimensional shading. isolated on solid white background
```

### 2. `fx_warn_ring`
```
Single game sprite piece, square 1:1 composition, one object centered in the frame and filling about ninety percent of the width, seen perfectly face-on, evenly radial design so it can rotate, no characters, no creatures, no hands, no text, no letters, no numbers, no watermark, no ground shadow, no background effects. A large circular sealing ring: a broad flat ring of blackened iron with tarnished antique-gold inner and outer rims, twelve evenly spaced abstract geometric notches inlaid with solid deep crimson enamel, and twelve sharp curved iron thorns pointing outward at equal intervals like a dark crown seen from above. The center of the ring is a completely open empty circle more than half as wide as the ring, with the plain white background showing through. The notches are abstract geometric marks, not letters. Palette: blackened iron, deep crimson, tarnished antique gold, dark plum shadows. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges (American cartoon inspired dynamic linework), combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, strong dramatic chiaroscuro lighting with deep, clearly defined form shadows, pronounced volumetric three-dimensional shading. isolated on solid white background
```

### 3. `fx_warn_eye`
```
Single game sprite piece, square 1:1 composition, one object centered in the frame and filling about ninety percent of the width, seen perfectly face-on, mirror symmetrical left and right, no face, no head, no skin, no eyelashes, no hands, no text, no letters, no numbers, no watermark, no ground shadow, no background effects. One single wide open almond-shaped monster eye by itself as a flat emblem, about twice as wide as it is tall, with sharply pointed left and right corners: a thick dark blackened-iron almond rim, the inside of the eye filled with solid dark plum violet instead of white, a large round deep crimson iris with radiating amber-gold streaks, and one narrow vertical black slit pupil in the exact center. No white or pale areas anywhere inside the eye. Palette: deep crimson, amber gold, dark plum violet, blackened iron. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges (American cartoon inspired dynamic linework), combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, strong dramatic chiaroscuro lighting with deep, clearly defined form shadows, pronounced volumetric three-dimensional shading. isolated on solid white background
```

### 4. `fx_warn_plate`
```
Single game sprite piece, wide horizontal 16:9 composition, one object centered in the frame and spanning about ninety five percent of the width, exactly four times as wide as it is tall, seen perfectly face-on, mirror symmetrical left and right, no characters, no creatures, no hands, no text, no letters, no numbers, no watermark, no ground shadow, no background effects. A long horizontal warning plaque: a dark blackened-iron nameplate with sharply pointed blade-like left and right ends, a thin tarnished antique-gold bevel border, a few short iron thorns along the top and bottom edges near both ends, and a wide completely plain smooth matte dark crimson-black center area left empty, without any marks or scratches. Palette: dark crimson black, blackened iron, tarnished antique gold. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges (American cartoon inspired dynamic linework), combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, strong dramatic chiaroscuro lighting with deep, clearly defined form shadows, pronounced volumetric three-dimensional shading. isolated on solid white background
```

### 5. `ui_boss_card`
```
Game UI element, wide horizontal 16:9 composition, a single flat interface piece centered in the frame and spanning about ninety five percent of the width, exactly four times as wide as it is tall, viewed straight on with no perspective tilt, mirror symmetrical left and right, no characters, no creatures, no hands, no text, no letters, no numbers, no watermark, no ground shadow, no background effects. A boss name card: a wide low plaque with an opaque plain smooth matte dark plum-black enamel surface left completely empty, framed by a heavy beveled antique tarnished-gold metal border with subtle brushed-silver inner trim, small pointed carved gold corner accents, and one small deep crimson cabochon stone set in the exact middle of the top border. Palette: dark plum black, tarnished antique gold, brushed silver, small deep crimson accent. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges (American cartoon inspired dynamic linework), combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, strong dramatic chiaroscuro lighting with deep, clearly defined form shadows, pronounced volumetric three-dimensional shading. isolated on solid white background
```

## 4. 게임에서 쓰는 방법 (2026-12-31 연결 완료)

전체 3초와 전투 규칙은 그대로 둔다.
1. 0~1.2초 경보: 화면이 어두워지고 룬 사슬 띠가 위는 왼쪽, 아래는 오른쪽에서 밀려 들어와 흐른다. 가운데에 가시 고리가 커지며 나타나 천천히 돌고, 그 안에서 눈이 위아래로 떠진다. 받침 위에 `WARNING` 글자(글꼴로 구운 그림)가 찍힌다.
2. 1.2~2.4초 등장: 눈이 번쩍인 뒤 고리와 눈이 커지며 흩어지고, 그 자리에서 보스가 나온다. 이름 카드 틀이 들어온다.
3. 2.4~3초 준비: 지금과 같다.
