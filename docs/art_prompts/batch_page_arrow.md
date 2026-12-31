# 쪽 넘김 화살표 버튼 1장 생성 작업 지시서 (Antigravity용, 2026-12-31)

이 파일만 읽고 그대로 실행한다. 소환 기록 창에서 쪽을 넘기는 버튼 그림이다. 오른쪽을 향한 그림 1장만 만들고, 왼쪽 버튼은 게임이 뒤집어서 쓴다.

## 1. 작업 규칙

1. 진행표에서 상태가 `미생성`인 항목만 생성한다.
2. 프롬프트는 3장의 전문을 수정·요약·추가 없이 그대로 쓴다. 이미지는 첨부하지 않는다. 비율은 1:1이다.
3. 이미지 1장만 생성한다. 결과가 마음에 들지 않아도 다시 생성하지 않는다. 서브에이전트에도 1회 생성 후 즉시 반환하도록 지시한다.
4. 저장
   - 배경 제거 전 원본: `assets/_raw/` 아래 진행표의 원본 파일명. **반드시 남긴다**.
   - 배경 제거(rembg)한 투명 PNG: 진행표의 저장 위치.
   - 여백 자르기, 회전, 크기 비율 변경을 하지 않는다.
   - 배경 제거는 rembg가 설치된 Python 3.13으로 한다. 시작하기 전에 rembg를 불러올 수 있는지 확인하고, 안 되면 생성하지 말고 사용자에게 알린다.
5. 저장하면 **바로** 진행표의 상태를 `완료`로 바꾸고 멈춘다(STOP 11). 다른 에셋은 생성하지 않는다.
6. 결과물 평가는 하지 않는다. 검수는 Claude Code가 한다.
7. 이 파일의 진행표와 중단 기록 외의 문서와 코드는 수정하지 않는다. 커밋과 푸시도 하지 않는다.

### 중단과 재개

- 할당량 초과(429): 재시도하지 않고 바로 멈춘다. 중단 기록에 시각과 할당량이 풀리는 시각을 적고 사용자에게 알린다.
- 서버 오류(503 등)로 이미지가 나오지 않은 경우: 생성 횟수로 세지 않는다. 같은 조건으로 2번까지 다시 호출하고, 그래도 안 되면 위와 같이 기록하고 멈춘다.
- 원본은 있는데 투명 PNG가 저장되지 않았으면 다시 생성하지 않고 배경 제거부터 이어서 한다.

## 2. 진행표

| 번호 | 내용 | 저장 위치 | 원본 파일명 | 상태 |
|---|---|---|---|---|
| 1 | 오른쪽 화살표 원형 버튼 | `assets/ui/ui_btn_arrow.png` | `ui_btn_arrow_v1.png` | 완료 |

- 검수 (2026-12-31, STOP 11): 통과. 투명 여백을 잘라 게임에 연결했다 (813×813, 원본은 `_raw`).

### 중단 기록

- (없음)

## 3. 프롬프트 전문

### 1. `ui_btn_arrow`
```
Game UI element, a single flat interface piece centered in the frame, viewed straight on with no perspective tilt, no text, no letters, no numbers, no watermark, no ground shadow, no background effects. A circular medallion button with a thick beveled antique-gold metal ring rim, four tiny cardinal notches on the rim, a rich matte midnight royal-navy enamel circular face, and one single crisp bold embossed antique-gold solid triangular arrowhead symbol pointing to the right, centered cleanly inside and filling about half of the face width, with no arrow shaft and no tail. Material and finish: rich matte midnight royal-navy slate enamel surfaces framed by heavy beveled antique tarnished-gold metal borders with subtle brushed-silver inner trim and delicate carved antique-gold filigree scrollwork accents, warm vintage European craftsmanship. Color palette: deep midnight royal navy, antique tarnished gold, brushed silver highlights. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges (American cartoon inspired dynamic linework), combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, strong dramatic chiaroscuro lighting with deep, clearly defined form shadows, pronounced volumetric three-dimensional shading. isolated on solid white background
```

## 4. 게임에 넣는 방법 (Claude Code)

- 검수 후 투명 여백을 자르고 `js/config/balance.js` `uiSkin.parts`에 `btn_arrow: {}`를 추가한다. 스타일(`css/style.css` `.sk-btn_arrow`)은 준비되어 있다.
- 그림이 들어오기 전에는 보조 버튼 틀에 `‹` `›` 글자로 보인다.
