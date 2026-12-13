# UI 아이콘 - 프롬프트 시트

- 저장 폴더: `assets/ui/`
- 조합 순서: `docs/art_style_guide.md` 1.2.1 (`[LAYER_ICON_HEAD] + [대상 묘사] + [PALETTE] + [STYLE_BASE] + [LAYER_SPRITE_TAIL]`, `--rembg`)
- 첨부 이미지 없음 (텍스트만).

## 1. 공통 블록

**LAYER_ICON_HEAD**
```
Game item icon, a single object centered and filling most of a square 1:1 frame, front three-quarter view of the object, no text, no letters, no watermark, no borders, no ground shadow, no background effects.
```

## 2. 아티팩트 아이콘 (계정 장비, 기획서 2.1)

이미지를 생성하지 않는다 (2026-12-13 사용자 결정). 코드로 그린 단순 SVG 실루엣(`js/ui/ArtifactIcons.js`)을 등급 색(일반 #A8ADB5 / 고급 #4DA3FF / 희귀 #B66BFF)으로 칠한다.

| 아이디 | 아티팩트 | 상태 |
|---|---|---|
| `crown` | 요정왕의 왕관 | 코드 아이콘 |
| `sword` | 의장검 | 코드 아이콘 |
| `pendant` | 펜던트 | 코드 아이콘 |
| `pouch` | 요정 가루 주머니 | 코드 아이콘 |
| `lantern` | 반딧불 랜턴 | 코드 아이콘 |
