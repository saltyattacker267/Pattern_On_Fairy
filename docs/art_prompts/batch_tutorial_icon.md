# 튜토리얼 터치 아이콘 (2026-12-29 사용자 승인)

튜토리얼에서 누를 곳과 그을 길을 가리키는 손. 손가락 끝이 왼쪽 위를 향해, 끝을 누를 지점에 맞춘다.

## 2. 진행표

| 번호 | 내용 | 저장 위치 | 원본 파일명 | 상태 |
|---|---|---|---|---|
| 1 | 가리키는 손 아이콘 (교체됨: 접은 손가락이 보이는 손바닥 쪽이라 화면을 누르는 손으로 보이지 않음) | `assets/ui/touch_hand.png` | `touch_hand_v1.png` | 완료 |
| 2 | 화면을 누르는 손 (손등, 2027-01-01 사용자 지시. 교체됨: 엄지를 벌린 손 모양이 논란이 될 수 있음) | `assets/ui/touch_hand.png` | `touch_hand_v2.png` | 완료 |
| 3 | 1번과 같은 자세를 손등 쪽에서 본 손, 엄지를 접음 (2027-01-01 사용자 지시) | `assets/ui/touch_hand.png` | `touch_hand_v3.png` | 완료 |
| 4 | 화면을 누르는 오른손 (손등, 엄지를 접음, 새로 그림, 2027-01-01 사용자 지시. 교체 예정: 손등은 서 있는데 소매만 꺾여 손목이 이상함) | `assets/ui/touch_hand.png` | `touch_hand_v4.png` | 완료 |
| 5 | 똑바로 선 오른손 (사용자가 Gemini에서 직접 생성, 첨부 없음) | `assets/ui/touch_hand.png` | `touch_hand_v5.png` | 완료 |

- 5번은 외곽선이 얇아 바깥으로 7px 덧그리고 손가락 사이 선을 굵게 한 뒤, 20도 기울여 넣었다 (`_raw/touch_hand_v5_line.png`, 2027-01-01 사용자 지시).
- 3번은 저장한 뒤 좌우로 뒤집고 반시계 방향으로 75도 돌려 오른손으로 만들었다 (2027-01-01 사용자 지시). 원본은 `_raw`에 그대로 있다.

## 3. 프롬프트 전문

### 1. `touch_hand`
```
Single game UI icon, square 1:1 composition, one compact object centered in the frame, no text, no letters, no watermark, no borders, no ground shadow, no background effects. A tap gesture cursor hand: one elegant gloved right hand seen from the back, in a clean ivory-white cavalry glove with a royal blue cuff trimmed in antique gold, the index finger extended straight and pointing diagonally toward the upper left corner, the thumb and the other three fingers neatly folded in, exactly five fingers, only the hand and a short cuff with no arm. Simple bold readable silhouette that stays clear at very small size. Palette: ivory white, royal blue, antique gold. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges (American cartoon inspired dynamic linework), combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, clearly defined form shadows, pronounced volumetric three-dimensional shading, isolated on solid white background
```

### 2. `touch_hand` (손등)
```
Single game UI icon, square 1:1 composition, one compact object centered in the frame, no text, no letters, no watermark, no borders, no ground shadow, no background effects. A touchscreen tap gesture hand seen from directly behind and above, exactly as a person sees the back of their own right hand while tapping a phone screen: one elegant gloved right hand in a clean ivory-white cavalry glove, only the smooth back of the hand is visible with three thin raised stitched seam lines running down it, the palm faces away from the viewer and is completely hidden. The index finger is fully extended straight upward, leaning only slightly to the left, its rounded fingertip being the highest point of the whole image. The middle, ring and little fingers are curled down away from the viewer so that only their rounded knuckles show as a short descending row to the right of the index finger, with no fingertips visible. The thumb rests low along the left side of the hand. At the bottom a short royal blue cuff trimmed in antique gold, ending in a clean complete gold rim, no arm. Simple bold readable silhouette that stays clear at very small size. Palette: ivory white, royal blue, antique gold. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges (American cartoon inspired dynamic linework), combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, clearly defined form shadows, pronounced volumetric three-dimensional shading, isolated on solid white background
```

### 3. `touch_hand` (1번 자세의 손등) 첨부: `assets/_raw/touch_hand_v1.png`
```
Redraw the gloved pointing hand from the attached image as the same pointing gesture turned over, so that we now see the back of the hand instead of the curled fingers. Keep the same pointing direction (the index finger extended straight toward the upper left corner, the cuff at the lower right), the same size and placement in the frame, the same ivory-white cavalry glove, royal blue cuff with antique gold trim, colors and art style. What must change: the viewer now sees only the smooth outer back of the hand, with three thin raised stitched seam lines running from the knuckles toward the wrist. The middle, ring and little fingers are folded into a closed fist facing away from the viewer, so only their rounded knuckles are visible in a tight compact row beside the base of the index finger, no fingertips. The thumb is fully tucked underneath the fist and completely hidden from view: no thumb is visible, nothing sticks out from the hand except the single extended index finger, and there is no gap or pinching shape between any fingers. Single game UI icon, square 1:1 composition, one compact object centered in the frame, no text, no letters, no watermark, no borders, no ground shadow, no background effects. Simple bold readable silhouette that stays clear at very small size. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges, combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, clearly defined form shadows, pronounced volumetric three-dimensional shading, isolated on solid white background
```

### 4. `touch_hand` (오른손) 첨부: `assets/_raw/touch_hand_v4_ref.png`
```
Draw a brand new, clean, anatomically correct illustration of a RIGHT hand tapping a touchscreen, using the attached image only as a reference for the pose, angle, glove design and colors. Do not copy its flaws: redraw every finger with natural proportions and a smooth clean outline.
Viewpoint: exactly what a person sees when looking down at the back of their own right hand while tapping a phone. Only the back of the glove is visible; the palm and the inner side of the fingers face away and are never visible.
Right-hand anatomy, left to right in the picture: thumb side on the LEFT, then the index finger, then the middle finger, ring finger, and the little finger on the far RIGHT.
Index finger: the only extended finger, straight, natural length, pointing up and slightly to the left, its rounded fingertip is the highest point of the picture.
Middle, ring and little fingers: curled down into a relaxed closed fist, seen only as three neat rounded knuckles stepping down toward the right, pressed tightly together.
Thumb: folded flat and held close against the left side of the fist, below the base of the index finger, mostly hidden behind the hand. The thumb never extends outward, never points up, never approaches the index fingertip, and there is no gap, ring, or pinching shape between the thumb and the index finger.
Wrist: the hand enters from the lower right, with a short royal blue cuff trimmed in antique gold at the lower right, the whole cuff fully inside the frame with a clean complete gold rim, no arm.
Glove: clean ivory-white cavalry glove with exactly three thin raised stitched seam lines on the back of the hand.
Single game UI icon, square 1:1 composition, one compact object centered in the frame, lit from above, no text, no letters, no watermark, no borders, no ground shadow, no background effects. Simple bold readable silhouette that stays clear at very small size. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges, combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, clearly defined form shadows, pronounced volumetric three-dimensional shading, isolated on solid white background
```

### 5. `touch_hand` (똑바로 선 오른손, 첨부 없음. 기울기는 게임에 넣을 때 준다)
```
Single game UI icon, square 1:1 composition: one gloved RIGHT hand making a touchscreen tap gesture, standing perfectly upright and centered in the frame, seen straight from the back of the hand, exactly as a person sees the back of their own right hand while tapping a phone screen. Only the hand and a short cuff.

Alignment (most important): the cuff, the wrist, the back of the hand and the extended index finger all follow one single straight vertical axis. The wrist is completely straight and relaxed, with no bend, no tilt and no twist to either side. The cuff sits directly below the hand, centered under it, its rims horizontal, and its width matches the wrist naturally so the hand flows smoothly into the cuff.

Right hand anatomy, from left to right in the picture: thumb on the left, then index, middle, ring, and little finger on the far right. Natural realistic proportions.
- Index finger: the only extended finger, straight, pointing straight up, of natural length, its rounded fingertip is the highest point of the picture.
- Middle, ring and little fingers: curled forward and down into a loose fist, away from the viewer, so only three smooth rounded knuckles are visible, stepping gently down toward the right, pressed close together. No fingertips and no inner side of the fingers visible.
- Thumb: folded flat against the left side of the fist, held close to the hand below the base of the index finger, mostly hidden behind it. It does not stick out, does not point up, and leaves no gap, ring or pinching shape between the thumb and the index finger.

Glove: clean smooth ivory-white cavalry glove covering all the fingers, no fingernails, three thin raised stitched seam lines running vertically down the back of the hand. Short royal blue cuff trimmed with antique gold at its top and bottom rims, fully inside the frame, no arm below it.

Art style: bold, thick, dark comic ink outlines with clean smooth contours, rich vintage European painterly texture, visible gouache and oil brushstrokes, clearly defined form shadows, pronounced volumetric three-dimensional shading, lit from above. Simple bold readable silhouette that stays clear at very small size. Palette: ivory white, royal blue, antique gold. Plain solid white background, no text, no letters, no watermark, no border, no ground shadow, no background effects.
```
