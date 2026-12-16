(function () {
  if (window.__laststandStop) return;
  var COMP_ID = 'BE0514FBCD85E741B5DB774BC78F22EF';
  var ATLAS_NAME = '最后防线_atlas_1';

  var canvas = document.getElementById('canvas');
  var comp = AdobeAn.getComposition(COMP_ID);
  var lib = comp.getLibrary();
  var ss = comp.getSpriteSheet();

  // 占位阴影图（frame 0「阴影」无独立素材，运行时生成椭圆阴影）
  function makeShadow() {
    var c = document.createElement('canvas');
    c.width = 86; c.height = 36;
    var g = c.getContext('2d');
    var grad = g.createRadialGradient(43, 18, 4, 43, 18, 40);
    grad.addColorStop(0, 'rgba(0,0,0,0.35)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grad;
    g.beginPath();
    g.ellipse(43, 18, 40, 15, 0, 0, Math.PI * 2);
    g.fill();
    return c;
  }

  var manifest = window.FRAME_MANIFEST;
  var framesMeta = lib.ssMetadata[0].frames;
  var ids = Object.keys(manifest).map(Number).sort(function (a, b) { return a - b; });

  // 注册音频插件；file:// 下优先使用 HTMLAudio，避免 WebAudio 的本地音频加载限制
  if (createjs.Sound && createjs.Sound.registerPlugins) {
    var audioPlugins = location.protocol === 'file:'
      ? [createjs.HTMLAudioPlugin]
      : [createjs.WebAudioPlugin, createjs.HTMLAudioPlugin];
    audioPlugins = audioPlugins.filter(Boolean);
    createjs.Sound.registerPlugins(audioPlugins);
  }

  var loader = new createjs.LoadQueue(false);
  loader.addEventListener('complete', function () {
    var images = [makeShadow()];
    var imgIndexByFrame = {};
    ids.forEach(function (frame) {
      var src = manifest[frame].src;
      imgIndexByFrame[frame] = images.length;
      images.push(loader.getResult(src));
    });

    // 逐帧引用独立图片：[x, y, w, h, imageIndex]
    var frames = [];
    var frameCount = Math.max(framesMeta.length, ids.length ? Math.max.apply(null, ids) + 1 : 0);
    for (var i = 0; i < frameCount; i++) {
      if (imgIndexByFrame[i] != null) {
        var p = manifest[i];
        frames.push([0, 0, p.w, p.h, imgIndexByFrame[i]]);
      } else {
        frames.push([0, 0, 86, 36, 0]);
      }
    }
    ss[ATLAS_NAME] = new createjs.SpriteSheet({ images: images, frames: frames });

    // 搭建舞台
    window.stage = new lib.Stage(canvas);
    window.exportRoot = new lib['最后防线']();
    stage.addChild(exportRoot);
    stage.enableMouseOver(10);

    createjs.Ticker.setFPS(lib.properties.fps);
    createjs.Ticker.addEventListener('tick', stage);

    resize();
    window.addEventListener('resize', resize);
  });

  loader.loadManifest(ids.map(function (f) {
    return { src: manifest[f].src, id: manifest[f].src };
  }), true);

  function resize() {
    var w = lib.properties.width, h = lib.properties.height;
    var ratio = Math.min(window.innerWidth / w, window.innerHeight / h);
    // 缓冲保持逻辑分辨率，舞台不缩放：保证 CreateJS 内部命中检测（按钮/卡片）坐标正确
    canvas.width = w;
    canvas.height = h;
    canvas.style.width = w * ratio + 'px';
    canvas.style.height = h * ratio + 'px';
    stage.scaleX = stage.scaleY = 1;
    stage.update();
  }
})();
