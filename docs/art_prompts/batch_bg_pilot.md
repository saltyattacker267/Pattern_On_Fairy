# 배경 파일럿 3장 생성 작업 지시서 (Antigravity용, 2026-12-23)

기획서 1.5의 3번 작업이다. 이 파일만 읽고 그대로 실행한다.

## 1. 작업 규칙

1. 아래 진행표에서 상태가 `미생성`인 항목을 위에서부터 1장씩 순서대로 생성한다. `완료`인 항목은 건너뛴다.
2. 프롬프트는 3장의 전문을 수정·요약·추가 없이 그대로 쓴다. 이미지는 첨부하지 않는다. 비율은 항목마다 다르므로 진행표를 따른다.
3. 에셋당 이미지 1장만 생성한다. 결과가 마음에 들지 않아도 다시 생성하지 않는다. 서브에이전트에도 1회 생성 후 즉시 반환하도록 지시한다.
4. 저장
   - 원본: `assets/_raw/<파일명>_v1.png`
   - 최종: `assets/backgrounds/<파일명>.png`. 배경 제거가 `안 함`이면 원본을 그대로 복사하고, `함`이면 rembg로 배경을 제거한 투명 PNG를 저장한다.
   - 여백 자르기, 회전, 크기 비율 변경, 이음매 보정을 하지 않는다.
5. 1장을 저장할 때마다 **바로** 진행표의 상태를 `완료`로 바꾼다.
6. 결과물 평가는 하지 않는다. 검수는 Claude Code가 한다.
7. 이 파일의 진행표와 중단 기록 외의 문서와 코드는 수정하지 않는다. 기존 `bg_stage_1~5.png`도 건드리지 않는다. 커밋과 푸시도 하지 않는다.
8. 3장이 모두 `완료`가 되면 멈춘다(STOP 3). 다른 스테이지 배경은 생성하지 않는다.

### 중단과 재개

- 할당량 초과(429): 재시도하지 않고 바로 멈춘다. 중단 기록에 시각, 마지막 완료 파일, 할당량이 풀리는 시각을 적고 사용자에게 알린다.
- 서버 오류(503 등)로 이미지가 나오지 않은 경우: 생성 횟수로 세지 않는다. 같은 조건으로 2번까지 다시 호출하고, 그래도 안 되면 위와 같이 기록하고 멈춘다.
- 원본은 있는데 최종 파일이 없으면 다시 생성하지 않고 저장 단계부터 이어서 한다.
- 재개: 같은 명령을 다시 받으면 진행표의 첫 `미생성` 항목부터 이어서 한다.

## 2. 진행표

| 번호 | 파일명 | 내용 | 비율 | 배경 제거 | 상태 |
|---|---|---|---|---|---|
| 1 | `bg_stage_1_sky` | 하늘·지평선 | 가로 16:9 | 안 함 | 미생성 |
| 2 | `bg_stage_1_ground` | 원근 바닥 (반복 이미지) | 정사각 1:1 | 안 함 | 미생성 |
| 3 | `bg_prop_1_pillar` | 양옆 장식 돌기둥 | 세로 3:4 | 함 | 미생성 |

### 중단 기록

(없음)

## 3. 프롬프트 전문

### 1. `bg_stage_1_sky` (가로 16:9)
```
Game background illustration, horizontal 16:9 composition, third-person view from behind a flying traveler looking straight ahead into the distance, the horizon line runs straight across at three quarters of the image height, distant scenery above the horizon, below the horizon only soft low fog, no characters, no text, no letters, no watermark, no borders. Scene: an ancient overgrown fairy fortress garden at dawn stretching toward the horizon, distant soft silhouettes of crumbling moss-draped granite towers and broken archways on the far horizon, the first light of dawn flooding the whole sky in pale gold and soft rose fading up into clear pale blue, gentle sunbeams slanting through the morning mist, the low fog below the horizon in luminous pale gold and soft mossy green, the sky near the horizon the brightest part of the image, soft low-contrast distant details. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges (American cartoon inspired dynamic linework), combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, strong dramatic chiaroscuro lighting with deep, clearly defined form shadows, pronounced volumetric three-dimensional shading. Subtle canvas and aged paper grain texture.
```

### 2. `bg_stage_1_ground` (정사각 1:1)
```
Seamless tileable ground texture, square 1:1 composition, straight top-down view looking directly down at flat ground: the top edge continues into the bottom edge and the left edge continues into the right edge, only the flat ground surface fills the whole image, small details scattered evenly and irregularly across the whole surface with no single large centerpiece and no mirrored layout, even soft lighting across the whole image, no text, no letters, no watermark, no borders. Ground: weathered grey granite flagstones of irregular sizes and shapes with mossy cracks between them, patches of emerald moss, wild clover and creeping ivy tendrils, scattered small fallen pebbles and leaves, evenly washed in soft warm dawn light with pale gold highlights and cool mossy shadows, calm medium-dark tones. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges (American cartoon inspired dynamic linework), combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, strong dramatic chiaroscuro lighting with deep, clearly defined form shadows, pronounced volumetric three-dimensional shading. Subtle canvas and aged paper grain texture.
```

### 3. `bg_prop_1_pillar` (세로 3:4)
```
Single standalone scenery object for a game background, vertical 3:4 composition, seen at eye level from the front with a slight side angle as it stands beside the path, the whole object inside the frame from top to base, centered, the base ends cleanly at the bottom, no characters, no text, no letters, no watermark, no borders, no ground shadow. Object: a tall crumbling carved granite garden pillar with a broken top and faint carved Celtic knotwork bands, wrapped in thick emerald ivy vines and patches of moss, weathered grey stone lit by soft warm dawn light. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges (American cartoon inspired dynamic linework), combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, strong dramatic chiaroscuro lighting with deep, clearly defined form shadows, pronounced volumetric three-dimensional shading., isolated on solid white background
```
