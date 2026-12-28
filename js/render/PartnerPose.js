// 전투 화면 동료 뒷모습의 크기와 세로 위치 (제자리 그림 SkillFx, 돌진 그림 FieldRenderer 공용)
// - 이미지 높이는 같아도 그림 안의 몸 크기가 동료마다 달라 backScale(partners.js)로 맞춘다 (2026-12-28 사용자 지적)
// - 머리 윗선(backHead.y)이 모두 같은 높이에 오게 놓고, 남는 아래쪽은 컨트롤 존 경계에서 잘린다
(function (POF) {
  'use strict';

  POF.PartnerPose = {
    height: function (view, pd, slot) {
      return view.partnerBackHeight * (pd.backScale || 1) * view.partnerSlotScale[slot];
    },
    centerY: function (view, pd, slot) {
      var hh = POF.PartnerPose.height(view, pd, slot);
      return view.charTop + view.partnerHeadY + (0.5 - pd.backHead.y) * hh;
    }
  };
})(window.POF = window.POF || {});
