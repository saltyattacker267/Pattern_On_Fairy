// 효과음 합성 (config/sound.js의 값 → 소리 파형). 브라우저 기능을 쓰지 않는 순수 계산이라 테스트할 수 있다.
// 소리마다 한 번만 계산해 두고 SoundFx가 되풀이해 재생한다.
(function (POF) {
  'use strict';

  var sin = Math.sin;
  var TAU = Math.PI * 2;
  var TAIL = 0.008; // 끝에서 딱 끊기는 잡음이 나지 않게 줄이는 시간 (초)

  // 커지고(attack) 서서히 사라지는(decay) 크기를 한 칸씩 계산한다
  function decayStep(decay, rate) {
    return Math.exp(-1 / (decay * rate));
  }

  function addTone(out, l, start, count, rate, partials) {
    var sum = 0;
    var k;
    for (k = 0; k < partials.length; k++) sum += partials[k][1];
    var attack = Math.max(1, l.attack * rate);
    var glide = l.to ? Math.pow(l.to / l.freq, 1 / count) : 1; // 한 칸마다 곱하는 높이 변화
    var vib = l.vib || 0;
    var vibStep = vib ? TAU * l.vibHz / rate : 0;
    for (k = 0; k < partials.length; k++) {
      var freq = l.freq * partials[k][0];
      if (freq > rate * 0.45) continue; // 너무 높은 배음은 거친 잡음이 되므로 뺀다
      var amp = l.amp * partials[k][1] / sum;
      var step = decayStep(l.decay / Math.sqrt(partials[k][0]), rate);
      var env = 1;
      var phase = 0;
      var turn = TAU * freq / rate;
      for (var i = 0; i < count; i++) {
        phase += vib ? turn * (1 + vib * sin(vibStep * i)) : turn;
        turn *= glide;
        if (i >= attack) env *= step;
        out[start + i] += sin(phase) * amp * (i < attack ? i / attack : env);
      }
    }
  }

  function addNoise(out, l, start, count, rate) {
    var buf = new Float32Array(count);
    var seed = 12345; // 언제나 같은 소리가 나도록 고정된 난수를 쓴다
    var low = 0;
    var band = 0;
    var peak = 0;
    var damp = 1 / Math.max(0.6, l.q);
    var glide = Math.pow(l.to / l.from, 1 / count);
    var center = l.from;
    var top = rate / 7; // 이보다 높으면 필터 계산이 불안정해진다
    var turn = Math.PI / rate;
    var i;
    for (i = 0; i < count; i++) {
      seed = (seed * 16807) % 2147483647;
      var white = seed / 1073741823.5 - 1;
      var f = 2 * sin(turn * (center < top ? center : top));
      center *= glide;
      low += f * band;
      band += f * (white - low - damp * band);
      buf[i] = band;
      if (band > peak) peak = band;
      else if (-band > peak) peak = -band;
    }
    if (peak === 0) return;
    var attack = Math.max(1, l.attack * rate);
    var step = decayStep(l.decay, rate);
    var env = 1;
    for (i = 0; i < count; i++) {
      if (i >= attack) env *= step;
      out[start + i] += buf[i] / peak * l.amp * (i < attack ? i / attack : env);
    }
  }

  // 반환: 최대 크기가 vol인 파형 (Float32Array)
  function render(def, tones, rate) {
    var end = 0;
    var i;
    for (i = 0; i < def.layers.length; i++) end = Math.max(end, (def.layers[i].at || 0) + def.layers[i].dur);
    var out = new Float32Array(Math.ceil(end * rate));
    for (i = 0; i < def.layers.length; i++) {
      var l = def.layers[i];
      var start = Math.floor((l.at || 0) * rate);
      var count = Math.min(Math.floor(l.dur * rate), out.length - start);
      // 층마다 끝을 부드럽게 줄인다
      var layer = new Float32Array(count);
      if (l.noise) addNoise(layer, l, 0, count, rate);
      else addTone(layer, l, 0, count, rate, tones[l.tone]);
      var tail = Math.min(count, Math.floor(TAIL * rate));
      for (var t = 0; t < tail; t++) layer[count - 1 - t] *= t / tail;
      for (var j = 0; j < count; j++) out[start + j] += layer[j];
    }
    var peak = 0;
    for (i = 0; i < out.length; i++) peak = Math.max(peak, Math.abs(out[i]));
    if (peak > 0) for (i = 0; i < out.length; i++) out[i] *= def.vol / peak;
    return out;
  }

  POF.SoundSynth = { render: render };
})(window.POF = window.POF || {});
