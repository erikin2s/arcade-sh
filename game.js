// game.js - Motor Completo do Jogo Arcade Shooter

class Entity {
  constructor(x, y, vx = 0, vy = 0, radius = 10, color = '#00ff88') {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.radius = radius;
    this.color = color;
    this.life = 1;
    this.maxLife = 1;
  }

  update(dt) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.wrapScreen();
  }

  wrapScreen() {
    if (this.x < 0) this.x = 1280;
    if (this.x > 1280) this.x = 0;
    if (this.y < 0) this.y = 720;
    if (this.y > 720) this.y = 0;
  }

  collidesWith(other) {
    const dx = this.x - other.x;
    const dy = this.y - other.y;
    const dist = Math.sqrt(dx*dx + dy*dy);
    return dist < this.radius + other.radius;
  }

  draw(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.fillStyle = this.color;
    ctx.shadowColor = this.color;
    ctx.shadowBlur = 20;
    ctx.beginPath();
    ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

class Player extends Entity {
  constructor() {
    super(640, 600, 0, 0, 15, '#00ff88');
    this.rotation = 0;
    this.thrustParticles = [];
    this.shootCooldown = 0;
    this.doubleShot = false;
    this.shield = 0;
    this.speedBoost = 1;
  }

  update(dt, keys, joystickX, joystickY, shooting) {
    // Movimento
    this.vx = 0;
    this.vy = 0;
    
    if (keys.up || joystickY < -0.3) {
      this.vy = -200 * this.speedBoost;
      this.rotation = -0.3;
      // Thrust particles
      if (Math.random() < 0.5) {
        this.thrustParticles.push(new Particle(this.x, this.y + 20, 0, 100, 3, '#ffffff'));
      }
    } else if (keys.down || joystickY > 0.3) {
      this.vy = 100 * this.speedBoost;
      this.rotation = 0.3;
    } else {
      this.rotation = 0;
    }
    
    if (keys.left || joystickX < -0.3) this.vx = -200 * this.speedBoost;
    if (keys.right || joystickX > 0.3) this.vx = 200 * this.speedBoost;

    // Shoot
    this.shootCooldown -= dt;
    if (shooting && this.shootCooldown <= 0) {
      const bulletSpeed = 400;
      const offsetX = Math.sin(this.rotation) * 15;
      const offsetY = Math.cos(this.rotation) * 15;
      game.bullets.push(new Bullet(this.x + offsetX, this.y + offsetY, 
        Math.sin(this.rotation) * bulletSpeed, 
        Math.cos(this.rotation) * bulletSpeed));
      
      if (this.doubleShot > 0) {
        game.bullets.push(new Bullet(this.x + offsetX, this.y + offsetY, 
          Math.sin(this.rotation + 0.3) * bulletSpeed * 0.8, 
          Math.cos(this.rotation + 0.3) * bulletSpeed * 0.8));
        game.bullets.push(new Bullet(this.x + offsetX, this.y + offsetY, 
          Math.sin(this.rotation - 0.3) * bulletSpeed * 0.8, 
          Math.cos(this.rotation - 0.3) * bulletSpeed * 0.8));
      }
      
      this.shootCooldown = this.doubleShot > 0 ? 0.1 : 0.2;
      game.audio.playSound('shoot');
    }

    // Powerups timers
    if (this.doubleShot > 0) this.doubleShot -= dt;
    if (this.shield > 0) this.shield -= dt;
    if (this.speedBoost > 1) this.speedBoost = Math.max(1, this.speedBoost - dt * 0.5);

    super.update(dt);
    
    // Particles
    this.thrustParticles = this.thrustParticles.filter(p => {
      p.update(dt);
      return p.life > 0;
    });
  }

  draw(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.rotation);
    
    // Ship shape (triangle)
    const gradient = ctx.createRadialGradient(0, 0, 0, 0, 30, 30);
    gradient.addColorStop(0, '#ffffff');
    gradient.addColorStop(0.7, '#00ff88');
    gradient.addColorStop(1, 'transparent');
    
    ctx.shadowColor = '#00ff88';
    ctx.shadowBlur = 30;
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.moveTo(0, -25);
    ctx.lineTo(-15, 15);
    ctx.lineTo(-5, 10);
    ctx.lineTo(0, 20);
    ctx.lineTo(5, 10);
    ctx.lineTo(15, 15);
    ctx.closePath();
    ctx.fill();
    
    // Shield
    if (this.shield > 0) {
      ctx.strokeStyle = '#00bfff';
      ctx.lineWidth = 2;
      ctx.shadowColor = '#00bfff';
      ctx.shadowBlur = 20;
      ctx.beginPath();
      ctx.arc(0, 0, 25, 0, Math.PI * 2);
      ctx.stroke();
    }
    
    ctx.restore();
    
    // Particles
    this.thrustParticles.forEach(p => p.draw(ctx));
  }
}

class Bullet extends Entity {
  constructor(x, y, vx, vy) {
    super(x, y, vx, vy, 3, '#ffffff');
  }
  
  update(dt) {
    super.update(dt);
    if (this.life <= 0) return false;
    this.life -= dt * 5;
    return this.life > 0;
  }
  
  draw(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.shadowColor = this.color;
    ctx.shadowBlur = 15;
    ctx.fillStyle = this.color;
    ctx.beginPath();
    ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

class Enemy extends Entity {
  constructor(type = 0) {
    const types = [
      { radius: 12, speed: 50, hp: 1, color: '#ff4444' },   // Lento
      { radius: 10, speed: 120, hp: 1, color: '#ffaa00' },  // Rápido
      { radius: 18, speed: 70, hp: 3, color: '#ff00ff' }    // Resistente
    ];
    const config = types[type];
    super( Math.random() * 1280, -50, 
           (Math.random() - 0.5) * 60, 
           config.speed );
    this.type = type;
    this.radius = config.radius;
    this.maxLife = config.hp;
    this.life = config.hp;
    this.bobOffset = Math.random() * Math.PI * 2;
    this.color = config.color;
  }

  update(dt) {
    this.bobOffset += dt * 2;
    this.vy += Math.sin(this.bobOffset) * 10 * dt; // Bobbing
    super.update(dt);
    return this.y < 800; // Remove offscreen
  }

  takeDamage(amount) {
    this.life -= amount;
    game.audio.playSound('explode');
    for (let i = 0; i < 10; i++) {
      game.particles.push(new Particle(
        this.x + (Math.random()-0.5)*this.radius*2,
        this.y + (Math.random()-0.5)*this.radius*2,
        (Math.random()-0.5)*200,
        (Math.random()-0.5)*200,
        5 + Math.random()*5,
        this.color
      ));
    }
    return this.life <= 0;
  }

  draw(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);
    
    // HP bar
    if (this.life < this.maxLife) {
      ctx.fillStyle = '#333';
      ctx.fillRect(-this.radius, -this.radius-8, this.radius*2, 4);
      ctx.fillStyle = '#ff4444';
      ctx.fillRect(-this.radius, -this.radius-8, (this.radius*2 * this.life/this.maxLife), 4);
    }
    
    // Enemy shape
    ctx.shadowColor = this.color;
    ctx.shadowBlur = 20;
    ctx.fillStyle = this.color;
    
    if (this.type === 2) { // Resistente - hex
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const angle = (i/6) * Math.PI * 2;
        const r = this.radius;
        const x = Math.cos(angle) * r;
        const y = Math.sin(angle) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    
    ctx.restore();
  }
}

class Boss extends Entity {
  constructor() {
    super(640, -100, 0, 40, 60, '#ff00ff');
    this.maxLife = 20;
    this.life = 20;
    this.shootTimer = 0;
    this.bullets = [];
  }

  update(dt) {
    this.shootTimer += dt;
    if (this.shootTimer > 1) {
      this.shootTimer = 0;
      for (let i = -1; i <= 1; i++) {
        game.enemyBullets.push(new Bullet(this.x, this.y, 
          Math.sin(i * 0.5) * 150, 200));
      }
      game.audio.playSound('shoot');
    }
    super.update(dt);
  }

  takeDamage(amount) {
    this.life -= amount;
    game.audio.playSound('explode');
    // Big explosion
    for (let i = 0; i < 30; i++) {
      game.particles.push(new Particle(this.x, this.y, 
        (Math.random()-0.5)*400, (Math.random()-0.5)*400, 
        10 + Math.random()*10, this.color));
    }
    return this.life <= 0;
  }

  draw(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);
    
    // HP bar grande
    ctx.fillStyle = '#333';
    ctx.fillRect(-70, -this.radius-15, 140, 8);
    ctx.fillStyle = '#ff4444';
    ctx.fillRect(-70, -this.radius-15, 140 * (this.life/this.maxLife), 8);
    
    // Boss shape
    ctx.shadowColor = this.color;
    ctx.shadowBlur = 40;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-50, -80, 100, 160);
    ctx.fillStyle = this.color;
    ctx.fillRect(-40, -70, 80, 140);
    
    ctx.restore();
  }
}

class Particle extends Entity {
  constructor(x, y, vx, vy, size, color) {
    super(x, y, vx, vy, size, color);
    this.life = 1;
    this.decay = 2 + Math.random() * 2;
  }

  update(dt) {
    this.life -= dt * this.decay;
    this.vy += 100 * dt; // Gravity
    this.radius *= 0.98;
    super.update(dt);
    return this.life > 0;
  }

  draw(ctx) {
    ctx.save();
    ctx.globalAlpha = this.life;
    ctx.translate(this.x, this.y);
    ctx.shadowColor = this.color;
    ctx.shadowBlur = 10;
    ctx.fillStyle = this.color;
    ctx.beginPath();
    ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

class PowerUp extends Entity {
  constructor(x, y) {
    const types = [
      { color: '#00ffff', effect: 'double' },
      { color: '#ffff00', effect: 'shield' },
      { color: '#ff00ff', effect: 'speed' }
    ];
    const type = types[Math.floor(Math.random()*3)];
    super(x, y, 0, 60, 12, type.color);
    this.effect = type.effect;
    this.rotationSpeed = (Math.random() - 0.5) * 4;
  }

  update(dt) {
    this.rotation = (this.rotation || 0) + this.rotationSpeed * dt;
    super.update(dt);
  }

  draw(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.rotation || 0);
    ctx.shadowColor = this.color;
    ctx.shadowBlur = 20;
    ctx.fillStyle = this.color;
    
    // Diamond shape
    ctx.beginPath();
    ctx.moveTo(0, -this.radius);
    ctx.lineTo(this.radius, 0);
    ctx.lineTo(0, this.radius);
    ctx.lineTo(-this.radius, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

class Game {
  constructor(canvas, ui) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.ui = ui;
    this.scaleX = 1;
    this.scaleY = 1;
    
    // Game state
    this.score = 0;
    this.lives = 3;
    this.gameTime = 0;
    this.wave = 1;
    this.enemySpawnRate = 1; // enemies per second
    this.lastSpawn = 0;
    this.bossActive = false;
    this.bossSpawnTimer = 300; // 5min
    this.paused = false;
    this.gameOver = false;
    this.stars = [];
    
    // Entities
    this.player = new Player();
    this.bullets = [];
    this.enemyBullets = [];
    this.enemies = [];
    this.particles = [];
    this.powerUps = [];
    
    // Input
    this.keys = { up: false, down: false, left: false, right: false, fire: false };
    this.joystickX = 0;
    this.joystickY = 0;
    
    // Audio
    this.audio = new AudioSystem(ui.settings);
    
    // Stars background
    this.generateStars();
    
    this.lastTime = 0;
    this.rafId = null;
  }

  start() {
    this.paused = false;
    this.gameOver = false;
    this.score = 0;
    this.lives = 3;
    this.gameTime = 0;
    this.wave = 1;
    this.enemySpawnRate = 1;
    this.lastSpawn = performance.now();
    this.bossActive = false;
    this.bossSpawnTimer = 300;
    
    // Clear entities
    this.player = new Player();
    this.bullets = [];
    this.enemyBullets = [];
    this.enemies = [];
    this.particles = [];
    this.powerUps = [];
    
    if (this.rafId) cancelAnimationFrame(this.rafId);
    this.gameLoop(performance.now());
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    this.scaleX = rect.width / 1280;
    this.scaleY = rect.height / 720;
  }

  gameLoop(time) {
    if (this.paused || this.gameOver) {
      this.rafId = requestAnimationFrame((t) => this.gameLoop(t));
      return;
    }
    
    const dt = Math.min((time - this.lastTime) / 1000, 0.05); // 50ms cap
    this.lastTime = time;
    
    this.update(dt);
    this.render();
    this.ui.updateHUD(this.score, this.lives, this.gameTime, this.wave);
    
    this.rafId = requestAnimationFrame((t) => this.gameLoop(t));
  }

  update(dt) {
    this.gameTime += dt;
    
    // Difficulty ramp
    this.enemySpawnRate = 1 + this.gameTime * 0.01;
    this.wave = Math.floor(this.gameTime / 30) + 1;
    this.bossSpawnTimer -= dt;
    
    // Input
    this.player.update(dt, this.keys, this.joystickX, this.joystickY, this.keys.fire);
    
    // Spawn
    this.spawnLogic(dt);
    
    // Update entities
    this.bullets = this.bullets.filter(b => b.update(dt));
    this.enemyBullets = this.enemyBullets.filter(b => b.update(dt));
    this.enemies = this.enemies.filter(e => {
      e.update(dt);
      return e.y < 800;
    });
    this.particles = this.particles.filter(p => p.update(dt));
    this.powerUps = this.powerUps.filter(p => {
      p.update(dt);
      return p.y < 750;
    });
    
    // Colisões
    this.checkCollisions();
    
    // Boss
    if (this.bossActive && this.boss) {
      this.boss.update(dt);
      // Check boss bullets vs player
      for (let bullet of this.enemyBullets) {
        if (bullet.collidesWith(this.player)) {
          this.playerHit();
          break;
        }
      }
    }
  }

  spawnLogic(dt) {
    const now = performance.now();
    if (now - this.lastSpawn > 1000 / this.enemySpawnRate) {
      const type = Math.floor(Math.random() * 3);
      this.enemies.push(new Enemy(type));
      this.lastSpawn = now;
      
      if (Math.random() < 0.005) { // Rare powerup
        const enemy = this.enemies[this.enemies.length - 1];
        this.powerUps.push(new PowerUp(enemy.x, enemy.y));
      }
    }
    
    if (this.bossSpawnTimer <= 0 && !this.bossActive) {
      this.boss = new Boss();
      this.bossActive = true;
      this.audio.playSound('boss');
    }
  }

  checkCollisions() {
    // Player bullets vs enemies
    for (let bullet of this.bullets) {
      for (let enemy of this.enemies) {
        if (bullet.collidesWith(enemy)) {
          if (enemy.takeDamage(1)) {
            this.score += 100 * (enemy.type + 1) * this.wave;
          }
          bullet.life = 0;
          break;
        }
      }
      
      if (this.bossActive && this.boss && bullet.collidesWith(this.boss)) {
        if (this.boss.takeDamage(1)) {
          this.score += 5000;
          this.bossActive = false;
          this.bossSpawnTimer = 300;
          this.lives += 1; // Bonus life
        }
        bullet.life = 0;
      }
    }
    
    // Player vs powerups
    for (let powerUp of this.powerUps) {
      if (powerUp.collidesWith(this.player)) {
        switch(powerUp.effect) {
          case 'double': this.player.doubleShot = 10; break;
          case 'shield': this.player.shield = 5; break;
          case 'speed': this.player.speedBoost = 2; break;
        }
        powerUp.life = 0;
        this.audio.playSound('powerup');
      }
    }
  }

  playerHit() {
    if (this.player.shield > 0) {
      this.player.shield = 0;
      // Shield break particles
      for (let i = 0; i < 20; i++) {
        this.particles.push(new Particle(
          this.player.x, this.player.y,
          (Math.random()-0.5)*200, (Math.random()-0.5)*200,
          4, '#00bfff'
        ));
      }
      return;
    }
    
    this.lives--;
    this.audio.playSound('hurt');
    
    // Screen shake effect (simulado via canvas offset temporário)
    this.screenShake = 10;
    
    if (this.lives <= 0) {
      this.gameOver = true;
      this.ui.showGameOver(this.score, this.gameTime, this.wave);
    }
  }

  render() {
    const ctx = this.ctx;
    const w = 1280;
    const h = 720;
    
    // Clear
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, w, h);
    
    // Estrelas animadas
    ctx.fillStyle = '#333';
    this.stars.forEach(star => {
      star.x -= star.speed * 60;
      if (star.x < 0) star.x = w;
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.size, 0, Math.PI*2);
      ctx.fill();
    });
    
    // Shake
    if (this.screenShake) {
      ctx.save();
      ctx.translate(
        (Math.random()-0.5) * this.screenShake,
        (Math.random()-0.5) * this.screenShake
      );
      this.screenShake *= 0.9;
      if (this.screenShake < 0.5) this.screenShake = 0;
    }
    
    // Render entities
    this.powerUps.forEach(p => p.draw(ctx));
    this.enemies.forEach(e => e.draw(ctx));
    if (this.bossActive && this.boss) this.boss.draw(ctx);
    this.enemyBullets.forEach(b => b.draw(ctx));
    this.bullets.forEach(b => b.draw(ctx));
    this.player.draw(ctx);
    this.particles.forEach(p => p.draw(ctx));
    
    if (this.screenShake) ctx.restore();
    
    // Powerup indicators
    if (this.player.doubleShot > 0) {
      ctx.fillStyle = '#00ffff';
      ctx.font = 'bold 24px Courier';
      ctx.textAlign = 'center';
      ctx.fillText('TIRO DUplo!', 640, 50);
    }
    if (this.player.shield > 0) {
      ctx.fillStyle = '#00bfff';
      ctx.fillText('ESCUDO!', 640, 80);
    }
    if (this.player.speedBoost > 1) {
      ctx.fillStyle = '#ffff00';
      ctx.fillText('VELOCIDADE!', 640, 110);
    }
  }

  generateStars() {
    this.stars = [];
    for (let i = 0; i < 100; i++) {
      this.stars.push({
        x: Math.random() * 1280,
        y: Math.random() * 720,
        speed: 10 + Math.random() * 40,
        size: 1 + Math.random() * 2
      });
    }
  }

  handleInput(key, pressed) {
    switch(key) {
      case 'ArrowUp': case 'KeyW': this.keys.up = pressed; break;
      case 'ArrowDown': case 'KeyS': this.keys.down = pressed; break;
      case 'ArrowLeft': case 'KeyA': this.keys.left = pressed; break;
      case 'ArrowRight': case 'KeyD': this.keys.right = pressed; break;
      case 'Space': 
        this.keys.fire = pressed;
        return false; // Prevent scroll
    }
    return true;
  }

  setJoystickInput(x, y) {
    this.joystickX = x;
    this.joystickY = y;
  }

  restart() {
    this.start();
  }
}

class AudioSystem {
  constructor(settings) {
    this.volume = settings.volume / 100;
    this.sfxEnabled = settings.sfx;
    this.musicEnabled = settings.music;
    this.audioCtx = null;
    this.musicGain = null;
    this.init();
  }

  init() {
    try {
      this.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      this.musicGain = this.audioCtx.createGain();
      this.musicGain.connect(this.audioCtx.destination);
      this.musicGain.gain.value = this.volume * 0.3;
    } catch(e) {
      console.log('Audio não suportado');
    }
  }

  playSound(type) {
    if (!this.sfxEnabled || !this.audioCtx) return;
    
    const osc = this.audioCtx.createOscillator();
    const gain = this.audioCtx.createGain();
    gain.connect(this.audioCtx.destination);
    
    gain.gain.setValueAtTime(0.3 * this.volume, this.audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.audioCtx.currentTime + 0.1);
    
    switch(type) {
      case 'shoot':
        osc.frequency.setValueAtTime(800, this.audioCtx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(400, this.audioCtx.currentTime + 0.1);
        break;
      case 'explode':
        osc.frequency.setValueAtTime(200, this.audioCtx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(50, this.audioCtx.currentTime + 0.3);
        break;
      case 'hurt':
        osc.frequency.setValueAtTime(300, this.audioCtx.currentTime);
        osc.frequency.setValueAtTime(150, this.audioCtx.currentTime + 0.2);
        break;
      case 'powerup':
        osc.frequency.setValueAtTime(1000, this.audioCtx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(400, this.audioCtx.currentTime + 0.3);
        break;
      case 'boss':
        osc.frequency.setValueAtTime(100, this.audioCtx.currentTime);
        osc.frequency.setValueAtTime(60, this.audioCtx.currentTime + 1);
        break;
    }
    
    osc.connect(gain);
    osc.start(this.audioCtx.currentTime);
    osc.stop(this.audioCtx.currentTime + 0.3);
  }

  playMusic() {
    if (!this.musicEnabled || !this.audioCtx) return;
    
    // Loop baixo synth
    const osc = this.audioCtx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(55, this.audioCtx.currentTime); // Low A
    
    osc.connect(this.musicGain);
    osc.start();
  }

  setVolume(vol) {
    this.volume = vol;
    if (this.musicGain) this.musicGain.gain.value = vol * 0.3;
  }

  setSfxEnabled(enabled) {
    this.sfxEnabled = enabled;
  }

  setMusicEnabled(enabled) {
    this.musicEnabled = enabled;
    if (enabled && window.ui?.game?.audio) {
      this.playMusic();
    }
  }
}

// Global game instance
let game;

