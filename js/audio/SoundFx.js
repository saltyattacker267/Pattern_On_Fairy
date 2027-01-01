// 효과음 재생
// - 브라우저는 첫 터치·키 입력 전에 소리를 막으므로, 입력이 들어올 때 켠다 (unlock).
// - 앱을 벗어나면 멈추고, 돌아오면 다시 켠다.
// - 전투 로직은 이 모듈을 모른다. EventBus 이벤트를 받아 소리를 낸다 (bindCombat).
// - 소리는 처음 한 번만 준비해 두고 재사용한다. 소리를 낼 때마다 재생 노드 1쌍만 새로 만든다 (Web Audio는 재생 노드를 다시 쓸 수 없다).
(function (POF) {
  'use strict';

  var E = POF.Events;
  var RATE = 32000; // 합성 표본 수 (초당). 16kHz까지 담기며 44100보다 계산이 가볍다

  // 녹음 (16비트 숫자를 글자로 바꾼 것) → 최대 크기가 vol인 파형
  function decode(text, vol) {
    var raw = window.atob(text);
    var out = new Float32Array(raw.length >> 1);
    for (var i = 0; i < out.length; i++) {
      var v = raw.charCodeAt(i * 2) | raw.charCodeAt(i * 2 + 1) << 8;
      out[i] = (v > 32767 ? v - 65536 : v) / 32767 * vol;
    }
    return out;
  }

  // 들어온 크기를 gain배로 키우되, softFrom을 넘는 부분은 ceiling까지 부드럽게 눌러 깨지지 않게 한다
  function boostCurve(cfg) {
    var n = 4097; // 홀수여야 가운데가 정확히 0이다
    var curve = new Float32Array(n);
    var room = cfg.ceiling - cfg.softFrom;
    for (var i = 0; i < n; i++) {
      var x = i / (n - 1) * 2 - 1;
      var y = Math.abs(x) * cfg.gain;
      if (y > cfg.softFrom) y = cfg.softFrom + room * Math.tanh((y - cfg.softFrom) / room);
      curve[i] = x < 0 ? -y : y;
    }
    return curve;
  }

  // cfg: config/sound.js, env: { AudioContext, now() } (테스트에서 바꿔 끼운다)
  function SoundFx(cfg, env) {
    this.cfg = cfg;
    this.Ctx = env.AudioContext || null;
    this.now = env.now;
    this.ctx = null;
    this.master = null;
    this.comp = null;
    this.speaker = false; // 휴대폰 스피커로 듣는 중 (setSpeaker)
    this.volume = cfg.volumeDefault;
    this.muted = false;
    this.hidden = false;
    this._waves = {};    // 소리 이름 -> 파형 목록 (녹음이 여러 개면 여러 개)
    this._buffers = {};  // 소리 이름 -> AudioBuffer 목록
    this._turn = {};     // 소리 이름 -> 다음에 낼 번호
    this._last = {};     // 소리 이름 -> 마지막 재생 시각 (ms)
    this._voices = [];   // 재생 중인 소리 { src, id }, 오래된 것부터
    this._ropeLeft = 0;     // 지난 갱신 때 밧줄에 남아 있던 시간
    this._fuse = null;      // 타고 있는 밧줄 소리 { src, gain }
    this._full = [];        // 슬롯별 게이지 완충 여부 (막 찼을 때 한 번만 소리를 낸다)
  }

  // 파형을 조금씩 미리 합성한다 (한 번에 하면 화면이 잠깐 멈춘다). defer(fn): 다음 차례에 실행
  SoundFx.prototype.warmUp = function (defer) {
    if (!this.Ctx) return;
    var self = this;
    var ids = Object.keys(this.cfg.sounds);
    var i = 0;
    (function next() {
      if (i >= ids.length) return;
      self._wave(ids[i++]);
      defer(next); // 소리 1개마다 화면에 차례를 넘긴다
    })();
  };

  SoundFx.prototype._wave = function (id) {
    if (!this._waves[id]) {
      var def = this.cfg.sounds[id];
      this._waves[id] = def.files
        ? def.files.map(function (name) { return decode(POF.SoundData[name], def.vol); })
        : [POF.SoundSynth.render(def, this.cfg.tones, RATE)];
    }
    return this._waves[id];
  };

  SoundFx.prototype._buffer = function (id) {
    if (!this._buffers[id]) {
      var ctx = this.ctx;
      this._buffers[id] = this._wave(id).map(function (wave) {
        var buf = ctx.createBuffer(1, wave.length, RATE);
        buf.getChannelData(0).set(wave);
        return buf;
      });
    }
    var list = this._buffers[id];
    var turn = this._turn[id] || 0;
    this._turn[id] = (turn + 1) % list.length; // 같은 소리가 되풀이되지 않게 번갈아 낸다
    return list[turn];
  };

  // 터치·키 입력 때마다 부른다. 이미 켜져 있으면 아무 일도 없다.
  SoundFx.prototype.unlock = function () {
    if (!this.Ctx || this.hidden) return;
    if (!this.ctx) {
      try {
        this.ctx = new this.Ctx();
      } catch (e) {
        this.Ctx = null; // 소리를 쓸 수 없는 환경: 소리 없이 계속한다
        return;
      }
      // 여러 소리가 겹쳐도 깨지지 않게 큰 소리를 눌러 준다
      this.comp = this.ctx.createDynamicsCompressor();
      this.master = this.ctx.createGain();
      this.master.connect(this.comp);
      this._route();
      this._applyVolume();
    }
    if (this.ctx.state !== 'running') this._quiet(this.ctx.resume());
  };

  // 휴대폰 스피커로 들을 때만 보정을 켠다. 이어폰·블루투스·PC는 원래 소리 그대로 낸다 (2027-01-01 사용자 결정)
  SoundFx.prototype.setSpeaker = function (on) {
    if (this.speaker === on) return;
    this.speaker = on;
    if (this.ctx) this._route();
  };

  // 마지막 출력 연결. 작은 스피커가 못 내는 저음을 줄이고 전체를 키운다.
  // 큰 소리를 눌러 주는 장치(comp) 앞에서 키우면 다시 눌리므로 그 뒤에서 키운다
  SoundFx.prototype._route = function () {
    this.comp.disconnect();
    if (!this.speaker) {
      this.comp.connect(this.ctx.destination);
      return;
    }
    var cfg = this.cfg.speaker;
    var low = this.ctx.createBiquadFilter();
    low.type = 'lowshelf';
    low.frequency.value = cfg.lowHz;
    low.gain.value = cfg.lowDb;
    var boost = this.ctx.createWaveShaper();
    boost.curve = boostCurve(cfg);
    this.comp.connect(low);
    low.connect(boost);
    boost.connect(this.ctx.destination);
  };

  // 브라우저가 켜기·끄기를 거절해도 오류로 남기지 않는다 (다음 입력 때 다시 시도한다)
  SoundFx.prototype._quiet = function (promise) {
    if (promise && promise.catch) promise.catch(function () {});
  };

  SoundFx.prototype.setHidden = function (hidden) {
    this.hidden = hidden;
    if (!this.ctx) return;
    this._quiet(hidden ? this.ctx.suspend() : this.ctx.resume());
  };

  SoundFx.prototype.setVolume = function (volume, muted) {
    this.volume = volume;
    this.muted = muted;
    this._applyVolume();
  };

  SoundFx.prototype._applyVolume = function () {
    // 귀에는 작은 값의 차이가 크게 들리므로 제곱해서 고르게 느껴지게 한다
    if (this.master) this.master.gain.value = this.muted ? 0 : this.volume * this.volume * this.cfg.mixGain;
  };

  // semitones: 반음 단위로 높이를 바꾼다. 냈으면 true
  SoundFx.prototype.play = function (id, semitones) {
    var def = this.cfg.sounds[id];
    if (!def || !this.ctx || this.ctx.state !== 'running' || this.muted || this.volume <= 0) return false;
    var now = this.now();
    if (this._last[id] !== undefined && now - this._last[id] < def.gapMs) return false;
    if (this._voices.length >= this.cfg.maxVoices) {
      if (!def.prio) return false;
      this._voices.shift().src.stop();
    }
    this._last[id] = now;
    var src = this.ctx.createBufferSource();
    src.buffer = this._buffer(id);
    if (semitones) src.playbackRate.value = Math.pow(2, semitones / 12);
    src.connect(this.master);
    var voices = this._voices;
    var voice = { src: src, id: id };
    src.onended = function () {
      var i = voices.indexOf(voice);
      if (i >= 0) voices.splice(i, 1);
      src.disconnect();
    };
    voices.push(voice);
    src.start(def.delaySec ? this.ctx.currentTime + def.delaySec : 0);
    return true;
  };

  // 재생 중인 특정 소리를 멈춘다 (소환 연출 건너뛰기)
  SoundFx.prototype.stop = function (id) {
    for (var i = this._voices.length - 1; i >= 0; i--) {
      if (this._voices[i].id === id) this._voices.splice(i, 1)[0].src.stop();
    }
  };

  // 노드를 이었을 때
  SoundFx.prototype.node = function () {
    this.play('node');
  };

  // 밧줄 타는 소리: 경고 구간에서 밧줄이 실제로 줄어드는 동안에만 이어서 내고, 공격이 가까울수록 커지고 높아진다.
  // 공격, 타격으로 시간이 늘어남, 결빙·기절·예고로 멈춤은 모두 남은 시간이 줄지 않은 것이라 바로 그친다.
  // 전투 갱신 뒤 매 프레임 부른다. 전투가 갱신되지 않을 때(일시정지 등)는 stopRope를 부른다.
  SoundFx.prototype.watchRope = function (combat, warnSec) {
    var left = combat.ringTimer;
    var burning = left < this._ropeLeft && left <= warnSec && !combat.isGroggy();
    this._ropeLeft = left;
    if (!burning) {
      this.stopRope();
      return;
    }
    if (!this._fuse) this._startRope();
    if (!this._fuse) return;
    var near = 1 - left / warnSec; // 0: 막 시작, 1: 공격 직전
    this._fuse.gain.gain.value = this.cfg.ropeFrom + (1 - this.cfg.ropeFrom) * near;
    this._fuse.src.playbackRate.value = Math.pow(2, this.cfg.ropeRise * near / 12);
  };

  SoundFx.prototype._startRope = function () {
    if (!this.ctx || this.ctx.state !== 'running' || this.muted || this.volume <= 0) return;
    var src = this.ctx.createBufferSource();
    var gain = this.ctx.createGain();
    src.buffer = this._buffer('rope');
    src.loop = true;
    src.connect(gain);
    gain.connect(this.master);
    src.onended = function () {
      src.disconnect();
      gain.disconnect();
    };
    src.start();
    this._fuse = { src: src, gain: gain };
  };

  SoundFx.prototype.stopRope = function () {
    if (!this._fuse) return;
    var t = this.ctx.currentTime;
    this._fuse.gain.gain.setTargetAtTime(0, t, this.cfg.ropeFadeSec);
    this._fuse.src.stop(t + this.cfg.ropeFadeSec * 5);
    this._fuse = null;
  };

  // 전투 이벤트 → 소리. 타격음은 돌진이 닿는 순간에 내야 하므로 FieldRenderer의 onImpact로 받는다 (impact)
  // 피격음도 적의 공격이 닿는 순간에 내므로 AttackFx의 onLand로 받는다 (main.js)
  SoundFx.prototype.bindCombat = function (bus, combat) {
    var self = this;
    function on(type, id) {
      bus.on(type, function () { self.play(id); });
    }
    on(E.PARTNER_SKILL, 'cutin');
    on(E.GUARD_BLOCK, 'block');
    on(E.ATTACK_BLOCKED, 'block');
    on(E.GROGGY_START, 'bossKill');
    on(E.SIDE_ASSAULT, 'gimmickWarn');
    on(E.BOSS_GIMMICK_WARN, 'gimmickWarn');
    on(E.STAGE_CLEARED, 'clear');
    on(E.PLAYER_DEAD, 'defeat');
    bus.on(E.MONSTER_KILLED, function () { self.play(combat.isBoss() ? 'bossKill' : 'kill'); });
    on(E.FEVER_BOLT, 'hit');
    bus.on(E.ENERGY, function (slot, value) {
      var full = combat.energyCap[slot] > 0 && value >= combat.energyCap[slot];
      if (full && !self._full[slot]) self.play('ready');
      self._full[slot] = full;
    });
    bus.on(E.SKILL_HIT, function () { self.impact(combat.lastSkillCrit || combat.lastSkillFixed); }); // 카스미의 고정 피해도 강한 타격음 (2027-01-01 사용자 결정)
  };

  SoundFx.prototype.impact = function (crit) {
    this.play(crit ? 'crit' : 'hit');
  };

  POF.SoundFx = SoundFx;
})(window.POF = window.POF || {});
