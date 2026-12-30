// 시작 컷씬 (글 없이 그림만). 시간이 지나거나 화면을 누르면 다음 그림, 건너뛰기를 누르면 바로 끝난다
(function (POF) {
  'use strict';

  function Cutscene(root, cfg) {
    this.root = root;
    this.cfg = cfg;
    this.el = null;
    this.onImpact = null; // 혜성이 떨어진 순간 (소리)
    this._timer = 0;
  }

  Cutscene.prototype.play = function (onDone) {
    this._close();
    var self = this;
    var cuts = this.cfg.cuts;
    this._done = onDone;
    this._index = -1;
    this._imgs = [];
    var box = document.createElement('div');
    box.className = 'cut';
    var groups = [];
    for (var i = 0; i < cuts.length; i++) {
      var g = groups[cuts[i].group];
      if (!g) {
        g = groups[cuts[i].group] = document.createElement('div');
        g.className = 'cut-group';
        g.appendChild(document.createElement('div')).className = 'cut-panel'; // 만화 칸 (테두리 안에 그림)
        box.appendChild(g);
      }
      var img = document.createElement('img');
      img.src = cuts[i].img;
      img.alt = '';
      img.draggable = false;
      g.firstChild.appendChild(img);
      this._imgs.push(img);
    }
    this._flash = document.createElement('div');
    this._flash.className = 'cut-flash';
    box.appendChild(this._flash);
    var skip = document.createElement('button');
    skip.type = 'button';
    skip.className = 'ui-btn ui-small guide-skip';
    skip.textContent = '건너뛰기';
    skip.addEventListener('click', function (e) {
      e.stopPropagation();
      self._finish();
    });
    box.appendChild(skip);
    box.addEventListener('click', function () {
      if (performance.now() - self._shownAt >= self.cfg.tapGuardMs) self._next();
    });
    this.root.appendChild(box);
    this.el = box;
    this._next();
  };

  Cutscene.prototype._next = function () {
    var self = this;
    clearTimeout(this._timer);
    this._index++;
    var cut = this.cfg.cuts[this._index];
    if (!cut) {
      this._finish();
      return;
    }
    this._shownAt = performance.now();
    var img = this._imgs[this._index];
    if (img.complete) {
      this._show(cut, img);
      return;
    }
    // 그림을 다 불러온 뒤 시간을 센다. 불러오지 못한 그림은 건너뛴다
    img.onload = function () {
      if (self._imgs[self._index] === img) self._show(cut, img);
    };
    img.onerror = function () {
      if (self._imgs[self._index] === img) self._next();
    };
  };

  Cutscene.prototype._show = function (cut, img) {
    var self = this;
    if (img.naturalWidth === 0) {
      this._next();
      return;
    }
    // 새 묶음은 앞 묶음 위에 떠오르고, 같은 묶음은 앞 그림 위에 겹쳐 떠오른다
    img.parentNode.parentNode.classList.add('on');
    img.classList.add('on');
    if (cut.impact) {
      this._flash.classList.add('on');
      this.el.classList.add('cut-shake');
      if (this.onImpact) this.onImpact();
    }
    this._timer = setTimeout(function () { self._next(); }, cut.sec * 1000);
  };

  Cutscene.prototype._finish = function () {
    var done = this._done;
    this._close();
    if (done) done();
  };

  Cutscene.prototype._close = function () {
    clearTimeout(this._timer);
    this._done = null;
    this._imgs = [];
    if (this.el) this.root.removeChild(this.el);
    this.el = null;
  };

  POF.Cutscene = Cutscene;
})(window.POF = window.POF || {});
