// ============================================================
// نسخة مشروحة من main.js — بدون أي تعديل على المنطق أو المخرجات غير المطلوب
// ============================================================
// الهدف: الشيفرة أسهل للفهم مع تعليقات عربية، وضمان أن الفيديو يبدأ متوقفًا
//        والزر يظهر أيقونة "تشغيل" في البداية.
// ============================================================

// ============================================
// main.js - 360 VR Player (نسخة مُحسَّنة بشريط تقدم RTL)
// ============================================

// ============================================
// CONFIG & ELEMENTS
// ============================================
const VIDEO_URL = 'https://cdn.shopify.com/videos/c/o/v/e6cee014b6724ad0a841e0154ecacd0c.mp4';

const CONFIG = {
  videoUrl: VIDEO_URL,
  isMobile: /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent),
  isIOS: /iPad|iPhone|iPod/.test(navigator.userAgent),
  isSafari: /^((?!chrome|android).)*safari/i.test(navigator.userAgent),
  maxPixelRatio: 1.5,
  sphereSegments: { mobile: 32, desktop: 64 },
  videoLoadTimeout: 30000,
};



const DOM = {
  loading: document.getElementById('loading'),
  loadingProgress: document.getElementById('loading-progress'),
  video: document.getElementById('video'),
  canvasContainer: document.getElementById('canvas-container'),
  topBar: document.getElementById('top-bar'),
  modeBadge: document.getElementById('mode-badge'),
  controls: document.getElementById('controls'),
  progressWrapper: document.getElementById('progress-wrapper'),
  currentTime: document.getElementById('current-time'),
  duration: document.getElementById('duration'),
  playBtn: document.getElementById('play-btn'),
  volumeBtn: document.getElementById('volume-btn'),
  backwardBtn: document.getElementById('backward-btn'),
  forwardBtn: document.getElementById('forward-btn'),
  speedBtn: document.getElementById('speed-btn'),
  vrBtn: document.getElementById('vr-btn'),
  fullscreenBtn: document.getElementById('fullscreen-btn'),
  settingsBtn: document.getElementById('settings-btn'),
  settingsPanel: document.getElementById('settings-panel'),
  closeSettings: document.getElementById('close-settings'),
  speedSlider: document.getElementById('speed-slider'),
  speedValue: document.getElementById('speed-value'),
  volumeSlider: document.getElementById('volume-slider'),
  volumeValue: document.getElementById('volume-value'),
  loopToggle: document.getElementById('loop-toggle'),
  separationSlider: document.getElementById('separation-slider'),
  separationValue: document.getElementById('separation-value'),
  apertureSlider: document.getElementById('aperture-slider'),
  apertureValue: document.getElementById('aperture-value'),
  fovSlider: document.getElementById('fov-slider'),
  fovValue: document.getElementById('fov-value'),
  rotationSlider: document.getElementById('rotation-slider'),
  rotationValue: document.getElementById('rotation-value'),
  brightnessSlider: document.getElementById('brightness-slider'),
  brightnessValue: document.getElementById('brightness-value'),
  contrastSlider: document.getElementById('contrast-slider'),
  contrastValue: document.getElementById('contrast-value'),
  invertToggle: document.getElementById('invert-toggle'),
  vrOverlay: document.getElementById('vr-overlay'),
  vrPlay: document.getElementById('vr-play'),
  vrExit: document.getElementById('vr-exit'),
  gyroDialog: document.getElementById('gyro-dialog'),
  acceptGyro: document.getElementById('accept-gyro'),
  declineGyro: document.getElementById('decline-gyro'),
  notification: document.getElementById('notification'),
  speedMenu: document.getElementById('speed-menu'),
  volumePopover: document.getElementById('volume-popover'),
  volumePopoverSlider: document.getElementById('volume-popover-slider'),
  saveSettingsBtn: document.getElementById('save-settings'),
  resetSettingsBtn: document.getElementById('reset-settings')
};

// ============================================
// STATE
// ============================================
const State = {
  isPlaying: false,
  isMuted: false,
  isVRMode: false,
  volume: 0.7,
  playbackRate: 1.0,
  separation: 0,
  aperture: 100,
  fov: 75,
  rotation: 0,
  brightness: 100,
  contrast: 100,
  invert: false,
  scene: null,
  camera: null,
  renderer: null,
  controls: null,
  sphere: null,
  videoTexture: null,
  deviceOrientationControls: null,
  leftScene: null,
  leftCamera: null,
  leftRenderer: null,
  rightScene: null,
  rightCamera: null,
  rightRenderer: null,
  videoLoaded: false,
  loadingTimeout: null,
  hideControlsTimeout: null,

  // مهم: لبدء الفيديو متوقفًا نهائيًا
  autoplayAllowed: false, // << تم جعلها false لضمان عدم التشغيل التلقائي

  renderQuality: 'high',
  antialiasing: true,
  isDraggingProgress: false,
  speedMenuVisible: false,
  volumePopoverVisible: false
};

const DEFAULTS = {
  volume: 0.7,
  playbackRate: 1.0,
  separation: 0,
  aperture: 100,
  fov: 75,
  rotation: 0,
  brightness: 100,
  contrast: 100,
  invert: false,
  renderQuality: 'high',
  antialiasing: true
};

// ============================================
// UTILITIES
// ============================================
const Utils = {
  formatTime(seconds) {
    if (isNaN(seconds) || !isFinite(seconds)) return '00:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  },
  showNotification(message, ms = 2000) {
    if (!DOM.notification) return;
    DOM.notification.textContent = message;
    DOM.notification.classList.add('show');
    setTimeout(() => DOM.notification.classList.remove('show'), ms);
  },
  updateLoadingProgress(message) {
    if (DOM.loadingProgress) DOM.loadingProgress.textContent = message;
  },
  requestFullscreen(element) {
    if (element.requestFullscreen) element.requestFullscreen();
    else if (element.webkitRequestFullscreen) element.webkitRequestFullscreen();
    else if (element.mozRequestFullScreen) element.mozRequestFullScreen();
    else if (element.msRequestFullscreen) element.msRequestFullscreen();
  },
  exitFullscreen() {
    if (document.exitFullscreen) document.exitFullscreen();
    else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
    else if (document.mozCancelFullScreen) document.mozCancelFullScreen();
    else if (document.msExitFullscreen) document.msExitFullscreen();
  },
  clamp(v, a, b) { return Math.max(a, Math.min(b, v)); },
  saveToStorage() {
    const payload = {
      volume: State.volume,
      playbackRate: State.playbackRate,
      separation: State.separation,
      aperture: State.aperture,
      fov: State.fov,
      rotation: State.rotation,
      brightness: State.brightness,
      contrast: State.contrast,
      invert: State.invert,
      renderQuality: State.renderQuality,
      antialiasing: State.antialiasing
    };
    localStorage.setItem('vrplayer.settings', JSON.stringify(payload));
    Utils.showNotification('تم حفظ الإعدادات', 1500);
  },
  loadFromStorage() {
    try {
      const raw = localStorage.getItem('vrplayer.settings');
      if (!raw) return false;
      const parsed = JSON.parse(raw);
      Object.assign(State, parsed);
      State.playbackRate = parsed.playbackRate ?? State.playbackRate;
      return true;
    } catch (e) {
      console.warn('Load settings failed', e);
      return false;
    }
  },
  setGyroGrantedFlag() { localStorage.setItem('vrplayer.gyroGranted', '1'); },
  getGyroGrantedFlag() { return localStorage.getItem('vrplayer.gyroGranted') === '1'; },
  tryLockLandscape() {
    if (!CONFIG.isMobile) return;
    if (screen.orientation && screen.orientation.lock) {
      screen.orientation.lock('landscape').catch(() => {
        Utils.showNotification('يرجى تدوير الهاتف إلى الوضع الأفقي لعرض أفضل', 4000);
      });
    } else {
      Utils.showNotification('يرجى تدوير الهاتف إلى الوضع الأفقي لعرض أفضل', 4000);
    }
  },
  positionPopup(element, anchor) {
    const rect = anchor.getBoundingClientRect();
    const elementRect = element.getBoundingClientRect();
    let top = rect.top - elementRect.height - 10;
    let left = rect.left;
    if (left + elementRect.width > window.innerWidth) left = window.innerWidth - elementRect.width - 10;
    if (left < 0) left = 10;
    if (top < 0) top = rect.bottom + 10; // إن كان ملاصقًا للأعلى، انزله أسفل الزر
    element.style.top = `${top}px`;
    element.style.left = `${left}px`;
  }
};

// ============================================
// TRANSPORT (Progress)
// ============================================
const Transport = {
  els: { wrap: null, bar: null, handle: null, buffer: null, tooltip: null },
  build() {
    if (!DOM.progressWrapper) return;
    DOM.progressWrapper.innerHTML = '';
    const wrap = document.createElement('div');
    wrap.className = 'progress-wrap';
    wrap.style.cssText = `position:relative;height:10px;background:rgba(255,255,255,0.1);border-radius:6px;cursor:pointer;user-select:none;touch-action:none;`;
    const buffer = document.createElement('div');
    buffer.className = 'progress-buffer';
    buffer.style.cssText = `position:absolute;right:0;top:0;height:100%;width:0;background:rgba(255,255,255,0.2);border-radius:6px;`;
    const bar = document.createElement('div');
    bar.className = 'progress-bar';
    bar.style.cssText = `position:absolute;right:0;top:0;height:100%;width:0;background:linear-gradient(90deg, var(--primary-dark), var(--primary));border-radius:6px;`;
    const handle = document.createElement('div');
    handle.className = 'progress-handle';
    handle.style.cssText = `position:absolute;top:50%;transform:translate(50%,-50%);width:16px;height:16px;border-radius:50%;background:#fff;box-shadow:0 2px 8px rgba(0,0,0,0.4);`;
    const tip = document.createElement('div');
    tip.className = 'progress-tooltip';
    tip.style.cssText = `position:absolute;bottom:14px;padding:4px 6px;border-radius:6px;background:var(--panel-bg);color:var(--text);font-size:12px;display:none;pointer-events:none;transform:translateX(50%);`;
    wrap.append(buffer, bar, handle, tip);
    DOM.progressWrapper.appendChild(wrap);
    this.els = { wrap, bar, handle, buffer, tooltip: tip };

    let dragging = false;
    const seekAt = (clientX) => {
      const rect = wrap.getBoundingClientRect();
      const x = Utils.clamp(rect.right - clientX, 0, rect.width);
      const pct = x / rect.width;
      if (DOM.video.duration) {
        DOM.video.currentTime = pct * DOM.video.duration;
        this.renderByPercent(pct);
        tip.textContent = Utils.formatTime(DOM.video.currentTime);
        tip.style.right = `${x}px`;
        tip.style.display = 'block';
      }
    };
    const hideTooltip = () => { tip.style.display = 'none'; };

    wrap.addEventListener('pointerdown', (e) => {
      dragging = true; State.isDraggingProgress = true; wrap.classList.add('dragging');
      wrap.setPointerCapture(e.pointerId); seekAt(e.clientX);
    });
    wrap.addEventListener('pointermove', (e) => { if (dragging) seekAt(e.clientX); });
    wrap.addEventListener('pointerup', (e) => {
      dragging = false; State.isDraggingProgress = false; wrap.classList.remove('dragging');
      wrap.releasePointerCapture?.(e.pointerId); hideTooltip();
    });
    wrap.addEventListener('pointercancel', () => { dragging = false; State.isDraggingProgress = false; wrap.classList.remove('dragging'); hideTooltip(); });
    wrap.addEventListener('click', (e) => seekAt(e.clientX));
  },
  renderByPercent(pct) {
    const w = `${pct * 100}%`;
    this.els.bar.style.width = w;
    this.els.handle.style.right = w;
  },
  updateFromVideo() {
    if (!DOM.video.duration || !this.els.bar || State.isDraggingProgress) return;
    const pct = (DOM.video.currentTime / DOM.video.duration) || 0;
    this.renderByPercent(pct);
    DOM.currentTime && (DOM.currentTime.textContent = Utils.formatTime(DOM.video.currentTime));
    DOM.duration && (DOM.duration.textContent = Utils.formatTime(DOM.video.duration));
  },
  updateBuffer() {
    if (!DOM.video.buffered || !this.els.buffer || !DOM.video.duration) return;
    try {
      const end = DOM.video.buffered.end(DOM.video.buffered.length - 1);
      const pct = (end / DOM.video.duration) * 100;
      this.els.buffer.style.width = `${pct}%`;
    } catch { }
  }
};

// ============================================
// THREE.JS HELPERS
// ============================================
const ThreeHelpers = {
  buildSphereSegmentsForQuality(quality) {
    switch (quality) {
      case 'low': return CONFIG.isMobile ? 20 : 32;
      case 'medium': return CONFIG.isMobile ? 32 : 48;
      case 'high': return CONFIG.isMobile ? 48 : 64;
      case 'ultra': return CONFIG.isMobile ? 64 : 96;
      default: return CONFIG.isMobile ? 32 : 64;
    }
  },
  pixelRatioForQuality(quality) {
    const dpr = window.devicePixelRatio || 1;
    switch (quality) {
      case 'low': return Math.max(0.5, dpr * 0.5);
      case 'medium': return Math.max(0.8, dpr * 0.9);
      case 'high': return Math.min(State.antialiasing ? Math.min(2, dpr) : 1, CONFIG.maxPixelRatio);
      case 'ultra': return Math.min(2, dpr);
      default: return 1;
    }
  },
  applyCanvasFiltersTo(domEl) {
    if (!domEl) return;
    const br = (State.brightness / 100);
    const ct = (State.contrast / 100);
    const inv = State.invert ? 1 : 0;
    domEl.style.filter = `brightness(${br}) contrast(${ct}) invert(${inv})`;
  },
  rebuildMainRenderer() {
    if (State.renderer) { try { State.renderer.dispose(); } catch { } }
    State.renderer = new THREE.WebGLRenderer({ antialias: !!State.antialiasing, alpha: false, powerPreference: 'high-performance' });
    State.renderer.setPixelRatio(this.pixelRatioForQuality(State.renderQuality));
    State.renderer.setSize(window.innerWidth, window.innerHeight);
    while (DOM.canvasContainer.firstChild) DOM.canvasContainer.removeChild(DOM.canvasContainer.firstChild);
    DOM.canvasContainer.appendChild(State.renderer.domElement);

    State.camera = new THREE.PerspectiveCamera(State.fov, window.innerWidth / window.innerHeight, 0.1, 1000);
    State.camera.position.set(0, 0, 0.1);

    State.scene = new THREE.Scene();
    State.scene.background = new THREE.Color(0x000000);

    const segments = this.buildSphereSegmentsForQuality(State.renderQuality);
    const geometry = new THREE.SphereGeometry(500, segments, segments);
    geometry.scale(-1, 1, 1);

    if (!State.videoTexture) State.videoTexture = new THREE.VideoTexture(DOM.video);
    State.videoTexture.minFilter = THREE.LinearFilter;
    State.videoTexture.magFilter = THREE.LinearFilter;
    State.videoTexture.format = THREE.RGBFormat;

    const material = new THREE.MeshBasicMaterial({ map: State.videoTexture });
    const brightnessNum = State.brightness / 100;
    material.color = new THREE.Color(brightnessNum, brightnessNum, brightnessNum);

    State.sphere = new THREE.Mesh(geometry, material);
    State.scene.add(State.sphere);

    State.controls = new THREE.OrbitControls(State.camera, State.renderer.domElement);
    State.controls.enableZoom = false;
    State.controls.enablePan = false;
    State.controls.rotateSpeed = -0.3;
    State.controls.enableDamping = true;
    State.controls.dampingFactor = 0.05;

    this.applyCanvasFiltersTo(State.renderer.domElement);
  },
  rebuildVRRenderers() {
    while (DOM.canvasContainer.firstChild) DOM.canvasContainer.removeChild(DOM.canvasContainer.firstChild);

    const ipdMeters = 0.064;
    const totalW = window.innerWidth;
    const separationPx = Math.round((State.separation / 100) * totalW);
    const eyeWidth = Math.max(1, Math.floor((totalW - separationPx) / 2));

    State.leftScene = new THREE.Scene();
    State.leftScene.background = new THREE.Color(0x000000);
    State.leftCamera = new THREE.PerspectiveCamera(State.fov, eyeWidth / window.innerHeight, 0.1, 1000);
    State.leftCamera.position.set(-ipdMeters / 2, 0, 0);
    State.leftRenderer = new THREE.WebGLRenderer({ antialias: !!State.antialiasing });
    State.leftRenderer.setPixelRatio(this.pixelRatioForQuality(State.renderQuality));
    State.leftRenderer.setSize(eyeWidth, window.innerHeight);
    State.leftRenderer.domElement.style.cssText = `position:absolute;left:0;top:0;width:${eyeWidth}px;height:100%;`;
    DOM.canvasContainer.appendChild(State.leftRenderer.domElement);

    State.rightScene = new THREE.Scene();
    State.rightScene.background = new THREE.Color(0x000000);
    State.rightCamera = new THREE.PerspectiveCamera(State.fov, eyeWidth / window.innerHeight, 0.1, 1000);
    State.rightCamera.position.set(ipdMeters / 2, 0, 0);
    State.rightRenderer = new THREE.WebGLRenderer({ antialias: !!State.antialiasing });
    State.rightRenderer.setPixelRatio(this.pixelRatioForQuality(State.renderQuality));
    State.rightRenderer.setSize(eyeWidth, window.innerHeight);
    State.rightRenderer.domElement.style.cssText = `position:absolute;left:${eyeWidth + separationPx}px;top:0;width:${eyeWidth}px;height:100%;`;
    DOM.canvasContainer.appendChild(State.rightRenderer.domElement);

    const segments = this.buildSphereSegmentsForQuality(State.renderQuality);
    const geometry = new THREE.SphereGeometry(500, segments, segments);
    geometry.scale(-1, 1, 1);

    const brightnessNum = State.brightness / 100;
    const matL = new THREE.MeshBasicMaterial({ map: State.videoTexture });
    matL.color = new THREE.Color(brightnessNum, brightnessNum, brightnessNum);
    State.leftScene.add(new THREE.Mesh(geometry, matL));

    const matR = new THREE.MeshBasicMaterial({ map: State.videoTexture });
    matR.color = new THREE.Color(brightnessNum, brightnessNum, brightnessNum);
    State.rightScene.add(new THREE.Mesh(geometry, matR));

    this.applyCanvasFiltersTo(State.leftRenderer.domElement);
    this.applyCanvasFiltersTo(State.rightRenderer.domElement);
  }
};

// ============================================
// THREE MANAGER
// ============================================
const ThreeJS = {
  init() {
    try {
      Utils.updateLoadingProgress('جاري تهيئة المشغل...');
      ThreeHelpers.rebuildMainRenderer();
      this.animate();
    } catch (error) {
      console.error('Three.js init error', error);
      Utils.showNotification('خطأ في تهيئة المشغل');
    }
  },
  animate() {
    requestAnimationFrame(() => this.animate());
    if (State.isVRMode) this.renderVR();
    else this.renderNormal();
  },
  renderNormal() {
    if (State.deviceOrientationControls) State.deviceOrientationControls.update();
    if (State.controls) State.controls.update();
    if (State.sphere) State.sphere.rotation.y = THREE.MathUtils.degToRad(State.rotation);
    if (State.camera) { State.camera.fov = State.fov; State.camera.updateProjectionMatrix(); }
    if (State.renderer && State.scene && State.camera) State.renderer.render(State.scene, State.camera);
  },
  renderVR() {
    if (State.deviceOrientationControls) {
      State.deviceOrientationControls.update();
      if (State.leftCamera && State.rightCamera && State.camera) {
        State.leftCamera.quaternion.copy(State.camera.quaternion);
        State.rightCamera.quaternion.copy(State.camera.quaternion);
      }
    }
    if (State.leftScene && State.leftRenderer && State.leftCamera) {
      State.leftScene.children.forEach(c => { if (c.type === 'Mesh') c.rotation.y = THREE.MathUtils.degToRad(State.rotation); });
      State.leftRenderer.render(State.leftScene, State.leftCamera);
    }
    if (State.rightScene && State.rightRenderer && State.rightCamera) {
      State.rightScene.children.forEach(c => { if (c.type === 'Mesh') c.rotation.y = THREE.MathUtils.degToRad(State.rotation); });
      State.rightRenderer.render(State.rightScene, State.rightCamera);
    }
  },
  resize() {
    if (!State.camera || !State.renderer) return;
    State.camera.aspect = window.innerWidth / window.innerHeight;
    State.camera.updateProjectionMatrix();
    State.renderer.setSize(window.innerWidth, window.innerHeight);
    if (State.isVRMode) { ThreeHelpers.rebuildVRRenderers(); }
  }
};

// ============================================
// VIDEO MANAGER
// ============================================
const VideoManager = {
  init() {
    Utils.updateLoadingProgress('جاري تحميل الفيديو...');
    State.loadingTimeout = setTimeout(() => {
      if (!State.videoLoaded) {
        Utils.showNotification('انتهت مهلة تحميل الفيديو');
        if (DOM.loading) DOM.loading.classList.add('hide');
      }
    }, CONFIG.videoLoadTimeout);

    DOM.video.src = CONFIG.videoUrl;
    DOM.video.volume = State.volume;
    DOM.video.playbackRate = State.playbackRate;
    if (DOM.loopToggle) DOM.video.loop = DOM.loopToggle.checked;

    // مهم: عند البداية… الفيديو متوقف ⇒ الأيقونة "تشغيل"
    if (DOM.playBtn) DOM.playBtn.innerHTML = '<i class="fas fa-play"></i>';
    if (DOM.vrPlay) DOM.vrPlay.innerHTML = '<i class="fas fa-play"></i>';

    if (DOM.volumeSlider) DOM.volumeSlider.value = State.volume * 100;
    if (DOM.volumeValue) DOM.volumeValue.textContent = Math.round(State.volume * 100) + '%';
    if (DOM.speedSlider) DOM.speedSlider.value = State.playbackRate;
    if (DOM.speedValue) DOM.speedValue.textContent = State.playbackRate.toFixed(1) + 'x';

    DOM.video.addEventListener('loadedmetadata', () => {
      State.videoLoaded = true;
      clearTimeout(State.loadingTimeout);
      if (DOM.duration) DOM.duration.textContent = Utils.formatTime(DOM.video.duration);
      Utils.updateLoadingProgress('تم التحميل!');
      Transport.build();
      Transport.updateFromVideo();
    });

    DOM.video.addEventListener('canplay', () => {
      if (DOM.loading) DOM.loading.classList.add('hide');
      // بما أننا جعلنا autoplayAllowed=false افتراضيًا، سيبقى متوقفًا:
      if (State.autoplayAllowed) {
        this.play().catch(() => {
          Utils.showNotification('اضغط تشغيل لبدء الفيديو');
          // تأكيد بقاء الأيقونة "تشغيل"
          if (DOM.playBtn) DOM.playBtn.innerHTML = '<i class="fas fa-play"></i>';
          if (DOM.vrPlay) DOM.vrPlay.innerHTML = '<i class="fas fa-play"></i>';
        });
      } else {
        this.pause(); // سيجعل الأيقونة "تشغيل" أيضًا
      }
    });

    DOM.video.addEventListener('timeupdate', () => {
      Transport.updateFromVideo();
      Transport.updateBuffer();
    });

    DOM.video.addEventListener('play', () => {
      State.isPlaying = true;
      UI.startHideControlsTimer();
    });

    DOM.video.addEventListener('pause', () => {
      State.isPlaying = false;
      UI.showControls();
    });

    DOM.video.addEventListener('error', () => {
      clearTimeout(State.loadingTimeout);
      Utils.showNotification('خطأ في تحميل الفيديو');
      if (DOM.loading) DOM.loading.classList.add('hide');
    });

    DOM.video.load();
  },

  async play() {
    try {
      await DOM.video.play();
      State.isPlaying = true;
      // أثناء التشغيل الفعلي تُعرض "إيقاف مؤقت"
      if (DOM.playBtn) DOM.playBtn.innerHTML = '<i class="fas fa-pause"></i>';
      if (DOM.vrPlay) DOM.vrPlay.innerHTML = '<i class="fas fa-pause"></i>';
      if (DOM.video.muted) DOM.video.muted = false;
      UI.startHideControlsTimer();
    } catch (error) {
      // في حالة فشل التشغيل التلقائي أو رفض المتصفح:
      if (DOM.playBtn) DOM.playBtn.innerHTML = '<i class="fas fa-play"></i>';
      if (DOM.vrPlay) DOM.vrPlay.innerHTML = '<i class="fas fa-play"></i>';
      throw error;
    }
  },

  pause() {
    DOM.video.pause();
    State.isPlaying = false;
    // عند الإيقاف: الأيقونة "تشغيل"
    if (DOM.playBtn) DOM.playBtn.innerHTML = '<i class="fas fa-play"></i>';
    if (DOM.vrPlay) DOM.vrPlay.innerHTML = '<i class="fas fa-play"></i>';
    UI.showControls();
  },

  togglePlay() {
    if (State.isPlaying) {
      State.autoplayAllowed = false;
      this.pause();
    } else {
      State.autoplayAllowed = true;
      this.play().catch(() => { });
    }
  },

  forward(seconds = 10) {
    DOM.video.currentTime = Math.min(DOM.video.currentTime + seconds, DOM.video.duration || DOM.video.currentTime);
  },
  backward(seconds = 10) {
    DOM.video.currentTime = Math.max(DOM.video.currentTime - seconds, 0);
  },

  setVolume(volume) {
    State.volume = volume;
    DOM.video.volume = volume;
    if (DOM.volumeSlider) DOM.volumeSlider.value = Math.round(volume * 100);
    if (DOM.volumePopoverSlider) DOM.volumePopoverSlider.value = Math.round(volume * 100);
    if (DOM.volumeValue) DOM.volumeValue.textContent = Math.round(volume * 100) + '%';
    if (DOM.volumeBtn) {
      DOM.volumeBtn.innerHTML = (volume === 0) ? '<i class="fas fa-volume-mute"></i>' : '<i class="fas fa-volume-up"></i>';
    }
  },

  toggleMute() {
    if (State.isMuted) {
      this.setVolume(State.volume || DEFAULTS.volume);
      State.isMuted = false;
    } else {
      this.setVolume(0);
      State.isMuted = true;
    }
  },

  setSpeed(speed) {
    State.playbackRate = speed;
    DOM.video.playbackRate = speed;
    if (DOM.speedValue) DOM.speedValue.textContent = speed.toFixed(1) + 'x';
    Utils.showNotification(`السرعة: ${speed.toFixed(1)}x`, 1000);
  }
};

// ============================================================
// تنبيه قفل التدوير عند الوضع الأفقي على الهواتف
// ============================================================
const ScreenOrientationManager = {
  init() {
    this.checkOrientationLock();
    this.setupOrientationListeners();
  },
  checkOrientationLock() {
    if (!CONFIG.isMobile) return;
    const isLandscapeBySize = window.innerWidth > window.innerHeight;
    const orientationType = (window.screen.orientation && window.screen.orientation.type) || '';
    const looksLockedPortrait = orientationType.includes('portrait');
    if (isLandscapeBySize && looksLockedPortrait) this.showOrientationDialog();
  },
  setupOrientationListeners() {
    if (window.screen.orientation && window.screen.orientation.addEventListener) {
      window.screen.orientation.addEventListener('change', () => this.handleOrientationChange());
    }
    window.addEventListener('resize', () => setTimeout(() => this.checkOrientationLock(), 300));
  },
  showOrientationDialog() {
    const dialog = document.createElement('div');
    dialog.className = 'orientation-dialog';
    dialog.style.cssText = `
      position: fixed; inset: 0; background: rgba(0,0,0,.88);
      display:flex;flex-direction:column;justify-content:center;align-items:center;
      z-index:10000;color:#fff;text-align:center;padding:24px;backdrop-filter:blur(10px);
    `;
    const icon = document.createElement('div');
    icon.innerHTML = '🔄';
    icon.style.cssText = `font-size:64px;margin-bottom:18px;animation:rotate 1.6s linear infinite;`;
    const title = document.createElement('h2');
    title.textContent = 'يرجى إلغاء قفل تدوير الشاشة';
    title.style.cssText = `font-size:22px;margin-bottom:10px;color:var(--primary);font-weight:700;`;
    const message = document.createElement('p');
    message.textContent = 'لهذه التجربة، افتح قفل التدوير ثم دوّر هاتفك للوضع المناسب.';
    message.style.cssText = `font-size:15px;line-height:1.6;margin-bottom:22px;max-width:320px;opacity:.95;`;
    const actions = document.createElement('div');
    actions.style.cssText = `display:flex;gap:10px;width:min(360px,100%);`;
    const okBtn = document.createElement('button');
    okBtn.textContent = 'حسنًا';
    okBtn.style.cssText = `flex:1;padding:12px 16px;border:0;border-radius:12px;cursor:pointer;background:rgba(255,255,255,.10);color:#fff;`;
    const helpBtn = document.createElement('button');
    helpBtn.textContent = 'كيف أفعل ذلك؟';
    helpBtn.style.cssText = `flex:1;padding:12px 16px;border:0;border-radius:12px;cursor:pointer;background:#ff4757;color:#fff;`;
    okBtn.addEventListener('click', () => document.body.removeChild(dialog));
    helpBtn.addEventListener('click', () => alert('افتح مركز التحكم وفَعِّل تدوير الشاشة (Auto-rotate)، ثم دوّر الهاتف.'));
    const style = document.createElement('style');
    style.textContent = `@keyframes rotate{from{transform:rotate(0)}to{transform:rotate(360deg)}}`;
    document.head.appendChild(style);
    actions.append(okBtn, helpBtn);
    dialog.append(icon, title, message, actions);
    document.body.appendChild(dialog);
  },
  handleOrientationChange() {
    const dialog = document.querySelector('.orientation-dialog');
    const type = (window.screen.orientation && window.screen.orientation.type) || '';
    if (dialog && type.includes('landscape')) document.body.removeChild(dialog);
  }
};

// ============================================
// VR MANAGER
// ============================================
const VRManager = {
  async enter() {
    try {
      State.isVRMode = true;
      while (DOM.canvasContainer.firstChild) DOM.canvasContainer.removeChild(DOM.canvasContainer.firstChild);
      await this.requestGyroscope();
      ThreeHelpers.rebuildVRRenderers();
      if (DOM.vrOverlay) { DOM.vrOverlay.classList.add('show'); this.ensureTwoButtonsOnly(); }
      if (DOM.controls) DOM.controls.classList.add('hidden');
      if (DOM.topBar) DOM.topBar.classList.add('hidden');
      if (DOM.modeBadge) {
        DOM.modeBadge.classList.add('vr-active');
        DOM.modeBadge.innerHTML = '<i class="fas fa-vr-cardboard"></i><span>وضع VR</span>';
      }
      if (DOM.vrBtn) DOM.vrBtn.innerHTML = '<i class="fas fa-eye"></i>';
      Utils.requestFullscreen(document.body);
      Utils.showNotification('تم تفعيل وضع VR');
      UI.startHideControlsTimer();
    } catch (error) {
      console.error('VR enter error', error);
      Utils.showNotification('خطأ في وضع VR');
    }
  },
  exit() {
    State.isVRMode = false;
    try { if (State.leftRenderer) State.leftRenderer.dispose(); if (State.rightRenderer) State.rightRenderer.dispose(); } catch { }
    while (DOM.canvasContainer.firstChild) DOM.canvasContainer.removeChild(DOM.canvasContainer.firstChild);
    ThreeJS.init();
    if (DOM.vrOverlay) DOM.vrOverlay.classList.remove('show');
    if (DOM.controls) DOM.controls.classList.remove('hidden');
    if (DOM.topBar) DOM.topBar.classList.remove('hidden');
    if (DOM.modeBadge) {
      DOM.modeBadge.classList.remove('vr-active');
      DOM.modeBadge.innerHTML = '<i class="fas fa-desktop"></i><span>عرض عادي</span>';
    }
    if (DOM.vrBtn) DOM.vrBtn.innerHTML = '<i class="fas fa-vr-cardboard"></i>';
    Utils.exitFullscreen();
    Utils.showNotification('تم إيقاف وضع VR');
  },
  async requestGyroscope() {
    if (Utils.getGyroGrantedFlag()) { this.enableGyroscope(); return; }
    if (typeof DeviceOrientationEvent !== 'undefined') {
      if (typeof DeviceOrientationEvent.requestPermission === 'function') {
        if (DOM.gyroDialog) DOM.gyroDialog.classList.add('show');
        const granted = await new Promise(resolve => {
          if (DOM.acceptGyro) DOM.acceptGyro.onclick = () => resolve(true);
          if (DOM.declineGyro) DOM.declineGyro.onclick = () => resolve(false);
        });
        if (DOM.gyroDialog) DOM.gyroDialog.classList.remove('show');
        if (granted) {
          try {
            const response = await DeviceOrientationEvent.requestPermission();
            if (response === 'granted') {
              this.enableGyroscope();
              Utils.setGyroGrantedFlag();
              Utils.showNotification('تم تفعيل الجايروسكوب');
            } else {
              Utils.showNotification('لم يتم منح إذن الجايروسكوب');
            }
          } catch (error) { console.error('Gyro request error', error); }
        }
      } else { this.enableGyroscope(); }
    }
  },
  enableGyroscope() {
    try {
      if (State.camera && typeof THREE.DeviceOrientationControls !== 'undefined') {
        State.deviceOrientationControls = new THREE.DeviceOrientationControls(State.camera);
        if (State.controls) State.controls.enabled = false;
      }
    } catch (error) { console.error('Gyroscope enable error', error); }
  },
  ensureTwoButtonsOnly() {
    const vrControls = DOM.vrOverlay.querySelector('.vr-controls-bottom');
    if (vrControls) {
      const vrRestart = document.getElementById('vr-restart');
      if (vrRestart) vrRestart.remove();
      const buttons = vrControls.querySelectorAll('.vr-btn-circle');
      if (buttons.length > 2) for (let i = 2; i < buttons.length; i++) buttons[i].remove();
    }
    if (DOM.vrPlay) DOM.vrPlay.onclick = () => VideoManager.togglePlay();
    if (DOM.vrExit) DOM.vrExit.onclick = () => this.exit();
  }
};

// ============================================
// UI
// ============================================
const UI = {
  init() {
    if (DOM.playBtn) DOM.playBtn.addEventListener('click', () => VideoManager.togglePlay());
    if (DOM.vrPlay) DOM.vrPlay.addEventListener('click', () => VideoManager.togglePlay());

    if (DOM.volumeBtn) { DOM.volumeBtn.addEventListener('click', () => VideoManager.toggleMute()); this.initVolumePopover(); }

    if (DOM.speedBtn) { DOM.speedBtn.addEventListener('click', () => this.toggleSpeedMenu()); this.initSpeedMenu(); }

    if (DOM.speedSlider) {
      DOM.speedSlider.addEventListener('input', (e) => {
        const s = parseFloat(e.target.value);
        VideoManager.setSpeed(s);
        if (DOM.speedValue) DOM.speedValue.textContent = s.toFixed(1) + 'x';
      });
    }

    if (DOM.forwardBtn) DOM.forwardBtn.addEventListener('click', () => VideoManager.forward(10));
    if (DOM.backwardBtn) DOM.backwardBtn.addEventListener('click', () => VideoManager.backward(10));

    if (DOM.settingsBtn) DOM.settingsBtn.addEventListener('click', () => DOM.settingsPanel?.classList.toggle('show'));
    if (DOM.closeSettings) DOM.closeSettings.addEventListener('click', () => DOM.settingsPanel?.classList.remove('show'));

    if (DOM.vrBtn) DOM.vrBtn.addEventListener('click', () => State.isVRMode ? VRManager.exit() : VRManager.enter());
    if (DOM.vrExit) DOM.vrExit.addEventListener('click', () => VRManager.exit());

    if (DOM.fullscreenBtn) DOM.fullscreenBtn.addEventListener('click', () => {
      if (document.fullscreenElement) { Utils.exitFullscreen(); DOM.fullscreenBtn.innerHTML = '<i class="fas fa-expand"></i>'; }
      else { Utils.requestFullscreen(document.body); DOM.fullscreenBtn.innerHTML = '<i class="fas fa-compress"></i>'; }
    });

    if (DOM.separationSlider) {
      DOM.separationSlider.addEventListener('input', (e) => {
        State.separation = parseFloat(e.target.value);
        if (DOM.separationValue) DOM.separationValue.textContent = Math.round(State.separation) + '%';
        if (State.isVRMode) ThreeHelpers.rebuildVRRenderers();
      });
    }
    if (DOM.apertureSlider) {
      DOM.apertureSlider.addEventListener('input', (e) => {
        State.aperture = parseFloat(e.target.value);
        if (DOM.apertureValue) DOM.apertureValue.textContent = Math.round(State.aperture) + '%';
      });
    }
    if (DOM.fovSlider) {
      DOM.fovSlider.addEventListener('input', (e) => {
        State.fov = parseFloat(e.target.value);
        if (DOM.fovValue) DOM.fovValue.textContent = State.fov + '°';
        if (State.isVRMode) ThreeHelpers.rebuildVRRenderers();
      });
    }
    if (DOM.rotationSlider) {
      DOM.rotationSlider.addEventListener('input', (e) => {
        State.rotation = parseFloat(e.target.value);
        if (DOM.rotationValue) DOM.rotationValue.textContent = State.rotation + '°';
      });
    }

    if (DOM.brightnessSlider) {
      DOM.brightnessSlider.addEventListener('input', (e) => {
        State.brightness = parseFloat(e.target.value);
        if (DOM.brightnessValue) DOM.brightnessValue.textContent = State.brightness + '%';
        if (State.sphere?.material) {
          const b = State.brightness / 100;
          State.sphere.material.color = new THREE.Color(b, b, b);
        }
        if (State.renderer) ThreeHelpers.applyCanvasFiltersTo(State.renderer.domElement);
        if (State.leftRenderer) ThreeHelpers.applyCanvasFiltersTo(State.leftRenderer.domElement);
        if (State.rightRenderer) ThreeHelpers.applyCanvasFiltersTo(State.rightRenderer.domElement);
      });
    }
    if (DOM.contrastSlider) {
      DOM.contrastSlider.addEventListener('input', (e) => {
        State.contrast = parseFloat(e.target.value);
        if (DOM.contrastValue) DOM.contrastValue.textContent = State.contrast + '%';
        if (State.renderer) ThreeHelpers.applyCanvasFiltersTo(State.renderer.domElement);
        if (State.leftRenderer) ThreeHelpers.applyCanvasFiltersTo(State.leftRenderer.domElement);
        if (State.rightRenderer) ThreeHelpers.applyCanvasFiltersTo(State.rightRenderer.domElement);
      });
    }
    if (DOM.invertToggle) {
      DOM.invertToggle.addEventListener('change', (e) => {
        State.invert = !!e.target.checked;
        if (State.renderer) ThreeHelpers.applyCanvasFiltersTo(State.renderer.domElement);
        if (State.leftRenderer) ThreeHelpers.applyCanvasFiltersTo(State.leftRenderer.domElement);
        if (State.rightRenderer) ThreeHelpers.applyCanvasFiltersTo(State.rightRenderer.domElement);
      });
    }

    if (DOM.saveSettingsBtn) DOM.saveSettingsBtn.addEventListener('click', () => Utils.saveToStorage());
    if (DOM.resetSettingsBtn) DOM.resetSettingsBtn.addEventListener('click', () => {
      Object.assign(State, DEFAULTS);
      if (DOM.volumeSlider) DOM.volumeSlider.value = DEFAULTS.volume * 100;
      if (DOM.volumePopoverSlider) DOM.volumePopoverSlider.value = DEFAULTS.volume * 100;
      if (DOM.speedSlider) DOM.speedSlider.value = DEFAULTS.playbackRate;
      if (DOM.separationSlider) DOM.separationSlider.value = DEFAULTS.separation;
      if (DOM.apertureSlider) DOM.apertureSlider.value = DEFAULTS.aperture;
      if (DOM.fovSlider) DOM.fovSlider.value = DEFAULTS.fov;
      if (DOM.rotationSlider) DOM.rotationSlider.value = DEFAULTS.rotation;
      if (DOM.brightnessSlider) DOM.brightnessSlider.value = DEFAULTS.brightness;
      if (DOM.contrastSlider) DOM.contrastSlider.value = DEFAULTS.contrast;
      if (DOM.invertToggle) DOM.invertToggle.checked = DEFAULTS.invert;
      if (DOM.volumeValue) DOM.volumeValue.textContent = Math.round(DEFAULTS.volume * 100) + '%';
      if (DOM.speedValue) DOM.speedValue.textContent = DEFAULTS.playbackRate.toFixed(1) + 'x';
      if (DOM.separationValue) DOM.separationValue.textContent = DEFAULTS.separation + '%';
      if (DOM.apertureValue) DOM.apertureValue.textContent = DEFAULTS.aperture + '%';
      if (DOM.fovValue) DOM.fovValue.textContent = DEFAULTS.fov + '°';
      if (DOM.rotationValue) DOM.rotationValue.textContent = DEFAULTS.rotation + '°';
      if (DOM.brightnessValue) DOM.brightnessValue.textContent = DEFAULTS.brightness + '%';
      if (DOM.contrastValue) DOM.contrastValue.textContent = DEFAULTS.contrast + '%';

      // حفظ تلقائي بعد إعادة التعيين (حسب طلبك)
      Utils.saveToStorage();

      Utils.showNotification('تم إعادة الضبط إلى الإعدادات الافتراضية', 1500);
      ThreeHelpers.rebuildMainRenderer();
      if (State.isVRMode) ThreeHelpers.rebuildVRRenderers();
    });

    this.improveMobileVolumeControl();

    const reveal = () => { UI.showControls(); UI.startHideControlsTimer(); };
    document.addEventListener('mousemove', reveal);
    document.addEventListener('touchstart', reveal, { passive: true });

    window.addEventListener('resize', () => ThreeJS.resize());

    document.addEventListener('click', (e) => {
      if (State.speedMenuVisible && !DOM.speedMenu.contains(e.target) && !DOM.speedBtn.contains(e.target)) this.hideSpeedMenu();
      if (State.volumePopoverVisible && !DOM.volumePopover.contains(e.target) && !DOM.volumeBtn.contains(e.target)) this.hideVolumePopover();
    });
  },

  // تحسين التحكم بالصوت على الهواتف (قرب الحافة العليا)
  improveMobileVolumeControl() {
    if (!CONFIG.isMobile) return;
    if (DOM.volumePopoverSlider) {
      let isSliding = false;
      DOM.volumePopoverSlider.addEventListener('touchstart', (e) => {
        isSliding = true; e.stopPropagation(); this.showVolumePopover();
      }, { passive: true });
      DOM.volumePopoverSlider.addEventListener('touchmove', (e) => {
        if (isSliding) { e.stopPropagation(); e.preventDefault(); }
      }, { passive: false });
      DOM.volumePopoverSlider.addEventListener('touchend', (e) => {
        isSliding = false; e.stopPropagation();
        setTimeout(() => { if (!isSliding) this.hideVolumePopover(); }, 2000);
      }, { passive: true });
    }
    if (DOM.volumePopover) {
      DOM.volumePopover.style.cssText += `min-width:120px;height:160px;padding:15px 8px;`;
    }
    if (DOM.volumePopoverSlider) {
      DOM.volumePopoverSlider.style.cssText += `height:120px;width:8px;margin:10px auto;`;
    }
  },

  startHideControlsTimer() {
    this.showControls();
    if (State.hideControlsTimeout) clearTimeout(State.hideControlsTimeout);
    State.hideControlsTimeout = setTimeout(() => { this.hideControls(); }, 4000);
  },
  hideControls() {
    if (DOM.controls) DOM.controls.classList.add('hidden');
    if (DOM.topBar) DOM.topBar.classList.add('hidden');
    if (DOM.settingsPanel) DOM.settingsPanel.classList.remove('show');
    if (State.isVRMode && DOM.vrOverlay) DOM.vrOverlay.classList.add('fade');
    this.hideSpeedMenu(); this.hideVolumePopover();
  },
  showControls() {
    if (DOM.controls) DOM.controls.classList.remove('hidden');
    if (DOM.topBar) DOM.topBar.classList.remove('hidden');
    if (DOM.vrOverlay) DOM.vrOverlay.classList.remove('fade');
    if (State.hideControlsTimeout) { clearTimeout(State.hideControlsTimeout); State.hideControlsTimeout = null; }
  },

  initSpeedMenu() {
    const options = DOM.speedMenu.querySelectorAll('.speed-option');
    options.forEach(option => {
      option.addEventListener('click', () => {
        const speed = parseFloat(option.getAttribute('data-speed'));
        VideoManager.setSpeed(speed);
        options.forEach(o => o.classList.remove('active'));
        option.classList.add('active');
        this.hideSpeedMenu();
      });
    });
  },
  toggleSpeedMenu() { State.speedMenuVisible ? this.hideSpeedMenu() : this.showSpeedMenu(); },
  showSpeedMenu() { Utils.positionPopup(DOM.speedMenu, DOM.speedBtn); DOM.speedMenu.classList.add('show'); State.speedMenuVisible = true; },
  hideSpeedMenu() { DOM.speedMenu.classList.remove('show'); State.speedMenuVisible = false; },

  initVolumePopover() {
    if (DOM.volumePopoverSlider) {
      DOM.volumePopoverSlider.addEventListener('input', (e) => VideoManager.setVolume(e.target.value / 100));
    }
    DOM.volumeBtn.addEventListener('mouseenter', () => { if (!CONFIG.isMobile) this.showVolumePopover(); });
    DOM.volumeBtn.addEventListener('mouseleave', () => {
      if (!CONFIG.isMobile) setTimeout(() => { if (!DOM.volumePopover.matches(':hover')) this.hideVolumePopover(); }, 300);
    });
    DOM.volumePopover.addEventListener('mouseenter', () => { if (!CONFIG.isMobile) clearTimeout(State.volumePopoverHideTimeout); });
    DOM.volumePopover.addEventListener('mouseleave', () => { if (!CONFIG.isMobile) this.hideVolumePopover(); });
    DOM.volumeBtn.addEventListener('touchstart', (e) => {
      e.stopPropagation(); this.showVolumePopover();
      setTimeout(() => this.hideVolumePopover(), 4000);
    }, { passive: true });
  },
  showVolumePopover() { Utils.positionPopup(DOM.volumePopover, DOM.volumeBtn); DOM.volumePopover.classList.add('show'); State.volumePopoverVisible = true; },
  hideVolumePopover() { DOM.volumePopover.classList.remove('show'); State.volumePopoverVisible = false; }
};

// ============================================
// INITIALIZATION
// ============================================
function init() {
  try {
    Utils.loadFromStorage();

    ThreeJS.init();
    VideoManager.init();
    UI.init();
    DOM.video.crossOrigin = 'anonymous';

    ScreenOrientationManager.init();

    if (DOM.volumeSlider) DOM.volumeSlider.value = Math.round(State.volume * 100);
    if (DOM.volumePopoverSlider) DOM.volumePopoverSlider.value = Math.round(State.volume * 100);
    if (DOM.volumeValue) DOM.volumeValue.textContent = Math.round(State.volume * 100) + '%';
    if (DOM.speedSlider) DOM.speedSlider.value = State.playbackRate;
    if (DOM.speedValue) DOM.speedValue.textContent = State.playbackRate.toFixed(1) + 'x';
    if (DOM.separationSlider) DOM.separationSlider.value = State.separation;
    if (DOM.separationValue) DOM.separationValue.textContent = Math.round(State.separation) + '%';
    if (DOM.apertureSlider) DOM.apertureSlider.value = State.aperture;
    if (DOM.apertureValue) DOM.apertureValue.textContent = Math.round(State.aperture) + '%';
    if (DOM.fovSlider) DOM.fovSlider.value = State.fov;
    if (DOM.fovValue) DOM.fovValue.textContent = State.fov + '°';
    if (DOM.rotationSlider) DOM.rotationSlider.value = State.rotation;
    if (DOM.rotationValue) DOM.rotationValue.textContent = State.rotation + '°';
    if (DOM.brightnessSlider) DOM.brightnessSlider.value = State.brightness;
    if (DOM.brightnessValue) DOM.brightnessValue.textContent = State.brightness + '%';
    if (DOM.contrastSlider) DOM.contrastSlider.value = State.contrast;
    if (DOM.contrastValue) DOM.contrastValue.textContent = State.contrast + '%';
    if (DOM.invertToggle) DOM.invertToggle.checked = State.invert;

    if (State.renderer) ThreeHelpers.applyCanvasFiltersTo(State.renderer.domElement);

    Utils.tryLockLandscape();

    if (Utils.getGyroGrantedFlag()) VRManager.enableGyroscope();

    Utils.showNotification('تم تهيئة المشغل', 1200);
  } catch (error) {
    console.error('Init error', error);
    if (DOM.loading) DOM.loading.classList.add('hide');
    Utils.showNotification('خطأ في تهيئة المشغل');
  }
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();

console.log('📜 main.js ready — يبدأ الفيديو متوقفًا وأيقونة الزر = تشغيل');