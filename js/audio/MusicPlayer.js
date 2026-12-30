// 배경 음악 재생 (config/sound.js의 music)
// - 매 프레임 update로 지금 필요한 곡을 알려 주면, 곡을 서로 겹쳐 바꾸고 피버 때 빠르게 한다.
// - 음높이를 그대로 두고 빠르게 하는 기능이 필요해 Web Audio가 아니라 오디오 태그로 재생한다.
// - 브라우저는 첫 터치·키 입력 전에 소리를 막으므로, 입력이 들어올 때 켠다 (unlock).
(function (POF) {
  'use strict';

  // cfg: POF.Sound.music, createAudio(src): 오디오 태그를 만든다 (테스트에서 바꿔 끼운다)
  function MusicPlayer(cfg, createAudio) {
    this.cfg = cfg;
    this.volume = cfg.volumeDefault;
    this.muted = false;
    this.hidden = false;
    this.blocked = true; // 입력을 기다리는 중 (첫 입력 전, 브라우저의 거절, 다른 앱이 음악을 멈춤)
    this.rate = 1;
    this.duck = 1;       // 일시정지 때 작아지는 비율
    this.tracks = [];
    for (var id in cfg.tracks) {
      var el = createAudio(cfg.tracks[id].src);
      el.loop = true;
      el.preload = 'auto';
      el.preservesPitch = true;
      el.webkitPreservesPitch = true;
      this.tracks.push({ id: id, el: el, restart: cfg.tracks[id].restart === true, level: 0, playing: false });
    }
  }

  MusicPlayer.prototype.unlock = function () { this.blocked = false; };

  MusicPlayer.prototype.setVolume = function (volume, muted) {
    this.volume = volume;
    this.muted = muted;
  };

  // 앱을 벗어나면 화면 갱신도 멈추므로 여기서 바로 멈춘다. 돌아오면 update가 멈춘 자리부터 잇는다
  MusicPlayer.prototype.setHidden = function (hidden) {
    this.hidden = hidden;
    if (!hidden) return;
    for (var i = 0; i < this.tracks.length; i++) this._pause(this.tracks[i]);
  };

  // id: 지금 필요한 곡, fever: 피버 중(빠르게), quiet: 일시정지 중(작게)
  MusicPlayer.prototype.update = function (dt, id, fever, quiet) {
    var cfg = this.cfg;
    // 귀에는 작은 값의 차이가 크게 들리므로 제곱한다 (효과음과 같다)
    var master = this.muted ? 0 : this.volume * this.volume;
    var on = !this.hidden && !this.blocked && master > 0;
    this.duck = approach(this.duck, quiet ? cfg.pauseVolume : 1, dt / cfg.pauseFadeSec);
    this.rate = approach(this.rate, fever ? cfg.feverRate : 1,
      (cfg.feverRate - 1) * dt / (fever ? cfg.feverInSec : cfg.feverOutSec));
    for (var i = 0; i < this.tracks.length; i++) {
      var t = this.tracks[i];
      var wanted = t.id === id;
      if (on) t.level = approach(t.level, wanted ? 1 : 0, dt / cfg.fadeSec);
      if (!on || (!wanted && t.level <= 0)) {
        this._pause(t);
        if (!wanted && t.level <= 0 && t.restart && t.el.currentTime > 0) t.el.currentTime = 0;
        continue;
      }
      if (t.playing && t.el.paused) {
        // 우리가 멈추지 않았는데 멈췄다 (전화, 다른 앱의 음악): 다음 입력 때까지 기다린다
        t.playing = false;
        this.blocked = true;
        continue;
      }
      var vol = t.level * this.duck * master;
      if (t.el.volume !== vol) t.el.volume = vol;
      if (t.el.playbackRate !== this.rate) t.el.playbackRate = this.rate;
      if (!t.playing) this._play(t);
    }
  };

  MusicPlayer.prototype._play = function (t) {
    var self = this;
    t.playing = true;
    var promise = t.el.play();
    if (!promise || !promise.catch) return;
    promise.catch(function (err) {
      if (err && err.name === 'AbortError') return; // 재생이 시작되기 전에 우리가 멈췄다
      t.playing = false;
      self.blocked = true; // 다음 입력 때 다시 시도한다
    });
  };

  MusicPlayer.prototype._pause = function (t) {
    if (!t.playing) return;
    t.playing = false;
    t.el.pause();
  };

  function approach(value, to, step) {
    if (value < to) return Math.min(to, value + step);
    return Math.max(to, value - step);
  }

  POF.MusicPlayer = MusicPlayer;
})(window.POF = window.POF || {});
