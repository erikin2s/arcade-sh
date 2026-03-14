// script.js - UI, Estado da Aplicação, Controles
// Carrega após DOM

class GameUI {
  constructor() {
    this.currentScreen = 'menu';
    this.highScore = localStorage.getItem('arcadeShooterHighScore') || 0;
    this.settings = {
      volume: 80,
      sfx: true,
      music: true
    };
    this.game = null;
    this.isMobile = /Android|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
    
    this.init();
  }

  init() {
    this.bindEvents();
    this.loadSettings();
    this.updateHighScoreDisplay();
    this.resizeCanvas();
    window.addEventListener('resize', () => this.resizeCanvas());
    
    // Detect PWA fullscreen
    if (window.matchMedia('(display-mode: standalone)').matches) {
      this.isMobile = true;
    }
    
    // Auto-show mobile controls
    if (this.isMobile) {
      document.getElementById('mobileControls').classList.add('show');
    }
  }

  bindEvents() {
    // Menu buttons
    document.getElementById('playBtn').onclick = () => this.showGame();
    document.getElementById('howToPlayBtn').onclick = () => this.showScreen('howToPlay');
    document.getElementById('backToMenuBtn').onclick = () => this.showScreen('menu');
    document.getElementById('settingsBtn').onclick = () => this.showScreen('settings');
    document.getElementById('settingsBackBtn').onclick = () => this.showScreen('menu');

    // Game controls
    document.getElementById('menuBtn').onclick = () => this.showScreen('menu');
    document.getElementById('resumeBtn').onclick = () => this.togglePause(false);
    document.getElementById('restartBtn').onclick = () => this.restartGame();
    document.getElementById('menuFromGameOverBtn').onclick = () => this.showScreen('menu');

    // Keyboard
    document.addEventListener('keydown', (e) => this.handleKeydown(e));
    document.addEventListener('keyup', (e) => this.handleKeyup(e));

    // Settings
    document.getElementById('volumeSlider').oninput = (e) => {
      this.settings.volume = e.target.value;
      this.saveSettings();
      this.updateAudio();
    };
    document.getElementById('sfxToggle').onchange = (e) => {
      this.settings.sfx = e.target.checked;
      this.saveSettings();
    };
    document.getElementById('musicToggle').onchange = (e) => {
      this.settings.music = e.target.checked;
      this.saveSettings();
      this.updateAudio();
    };

    // Mobile touch
    this.initMobileControls();
  }

  showScreen(screenName) {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    document.getElementById(`${screenName}Screen`).classList.add('active');
    this.currentScreen = screenName;
    
    if (screenName === 'menu') {
      this.updateHighScoreDisplay();
    }
  }

  showGame() {
    this.showScreen('game');
    if (!this.game) {
      // Delay para garantir canvas ready
      setTimeout(() => {
        this.game = new Game(document.getElementById('gameCanvas'), this);
        this.game.start();
      }, 100);
    } else {
      this.game.start();
    }
  }

  togglePause(paused) {
    const overlay = document.getElementById('pauseOverlay');
    if (paused) {
      overlay.classList.add('active');
    } else {
      overlay.classList.remove('active');
      if (this.game) this.game.paused = false;
    }
  }

  restartGame() {
    document.getElementById('gameOverOverlay').classList.remove('active');
    this.game.restart();
  }

  updateHighScore(newScore) {
    if (newScore > this.highScore) {
      this.highScore = newScore;
      localStorage.setItem('arcadeShooterHighScore', this.highScore);
      this.updateHighScoreDisplay();
    }
  }

  updateHighScoreDisplay() {
    document.getElementById('highScoreValue').textContent = this.highScore.toLocaleString();
  }

  // HUD Updates (called by Game.js)
  updateHUD(score, lives, time, wave) {
    document.getElementById('score').textContent = `PONTOS: ${score.toLocaleString()}`;
    document.getElementById('lives').textContent = `VIDAS: ${lives}`;
    document.getElementById('time').textContent = `TEMPO: ${Math.floor(time)}s`;
    document.getElementById('wave').textContent = `ONDA: ${wave}`;
  }

  showGameOver(score, time, wave) {
    document.getElementById('finalScore').textContent = score.toLocaleString();
    document.getElementById('finalTime').textContent = Math.floor(time);
    document.getElementById('finalWave').textContent = wave;
    document.getElementById('gameOverOverlay').classList.add('active');
    this.updateHighScore(score);
  }

  resizeCanvas() {
    const canvas = document.getElementById('gameCanvas');
    const container = document.getElementById('gameContainer');
    
    // Manter aspect 16:9
    const aspect = 16/9;
    let width = window.innerWidth * 0.9;
    let height = width / aspect;
    
    if (height > window.innerHeight * 0.8) {
      height = window.innerHeight * 0.8;
      width = height * aspect;
    }
    
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    
    // Scale para game logic
    const scaleX = width / 1280;
    const scaleY = height / 720;
    canvas.dataset.scaleX = scaleX;
    canvas.dataset.scaleY = scaleY;
    
    if (this.game) {
      this.game.resize();
    }
  }

  handleKeydown(e) {
    if (!this.game || this.currentScreen !== 'game') return;
    
    switch(e.code) {
      case 'Escape':
      case 'KeyP':
        e.preventDefault();
        this.game.paused = !this.game.paused;
        this.togglePause(this.game.paused);
        break;
      case 'KeyR':
        if (document.getElementById('gameOverOverlay').classList.contains('active')) {
          this.restartGame();
        }
        break;
    }
    
    // Pass to game input
    this.game.handleInput(e.code, true);
  }

  handleKeyup(e) {
    if (!this.game || this.currentScreen !== 'game') return;
    this.game.handleInput(e.code, false);
  }

  initMobileControls() {
    const joystick = document.getElementById('joystick');
    const joystickContainer = document.getElementById('joystickContainer');
    const fireBtn = document.getElementById('fireButton');
    
    let joystickActive = false;
    let joystickCenter = { x: 60, y: 60 };
    
    // Joystick drag
    joystickContainer.ontouchstart = joystickContainer.onmousedown = (e) => {
      joystickActive = true;
      e.preventDefault();
    };
    
    joystickContainer.ontouchmove = joystickContainer.onmousemove = (e) => {
      if (!joystickActive) return;
      e.preventDefault();
      
      const rect = joystickContainer.getBoundingClientRect();
      let clientX, clientY;
      
      if (e.touches) {
        clientX = e.touches[0].clientX;
        clientY = e.touches[0].clientY;
      } else {
        clientX = e.clientX;
        clientY = e.clientY;
      }
      
      const x = clientX - rect.left - joystickCenter.x;
      const y = clientY - rect.top - joystickCenter.y;
      const maxDist = 40;
      const dist = Math.min(Math.sqrt(x*x + y*y), maxDist);
      const angle = Math.atan2(y, x);
      
      joystick.style.transform = `translate(${Math.cos(angle) * dist - 20}px, ${Math.sin(angle) * dist - 20}px)`;
      
      // Normalize input [-1,1]
      const joyX = (x / maxDist);
      const joyY = (y / maxDist);
      
      if (this.game) {
        this.game.setJoystickInput(joyX, joyY);
      }
    };
    
    joystickContainer.ontouchend = joystickContainer.onmouseup = joystickContainer.onmouseleave = (e) => {
      joystickActive = false;
      joystick.style.transform = 'translate(-50%, -50%)';
      if (this.game) {
        this.game.setJoystickInput(0, 0);
      }
    };
    
    // Fire button
    fireBtn.ontouchstart = fireBtn.onmousedown = () => {
      if (this.game) this.game.handleInput('Fire', true);
    };
    
    fireBtn.ontouchend = fireBtn.onmouseup = () => {
      if (this.game) this.game.handleInput('Fire', false);
    };
  }

  saveSettings() {
    localStorage.setItem('arcadeShooterSettings', JSON.stringify(this.settings));
  }

  loadSettings() {
    const saved = localStorage.getItem('arcadeShooterSettings');
    if (saved) {
      this.settings = { ...this.settings, ...JSON.parse(saved) };
      document.getElementById('volumeSlider').value = this.settings.volume;
      document.getElementById('sfxToggle').checked = this.settings.sfx;
      document.getElementById('musicToggle').checked = this.settings.music;
    }
  }

  updateAudio() {
    // Called by game.js audio system
    if (this.game && this.game.audio) {
      this.game.audio.setVolume(this.settings.volume / 100);
      this.game.audio.setSfxEnabled(this.settings.sfx);
      this.game.audio.setMusicEnabled(this.settings.music);
    }
  }
}

// Inicializar quando DOM ready
document.addEventListener('DOMContentLoaded', () => {
  window.ui = new GameUI();
});

// Service Worker PWA
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/service-worker.js')
      .then(reg => console.log('SW registrado'))
      .catch(err => console.log('SW falhou', err));
  });
}

