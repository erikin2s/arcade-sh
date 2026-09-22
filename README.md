# 🚀 Arcade Shooter - Jogo de Tiro Arcade Profissional

Jogo **completo** estilo arcade com:
- Nave espacial controlável
- 3 tipos de inimigos + **chefes** periódicos
- **Power-ups**: tiro duplo, escudo, velocidade
- HUD: pontos, vidas, tempo, onda
- **Responsivo** PC/mobile (joystick virtual)
- **Áudio** procedural
- **PWA** instalável (Android/iOS/Windows)
- **60fps** otimizado

## 🎮 Como Rodar Localmente

1. **Simples**:
```
Abra index.html no browser
```

2. **Servidor dev** (PWA full):
```bash
npx serve .
```

## ☁️ Hospedar Online (Grátis)

1. **Netlify**:
   - Arraste pasta para netlify.com/drop
   - ✅ HTTPS + PWA auto

2. **Vercel**:
```
npx vercel
```

3. **GitHub Pages**:
   - Push para GitHub
   - Settings > Pages > Deploy

## 📱 Instalar como App (PWA)

- **Android/Chrome**: Menu ⋮ > "Instalar app"
- **iOS/Safari**: Compartilhar > "Adicionar à Tela Inicial"
- **Windows/Edge**: Menu ⋮ > Apps > "Instalar este site"


## LINK DO JOGO : https://erikin2s.github.io/arcade-sh/

## ⚙️ Configurar Dificuldade/Velocidade

Em `game.js`:

```js
// Spawn rate (inimigos/segundo)
this.enemySpawnRate = 1 + this.gameTime * 0.01;  // ← Ajuste 0.01

// Velocidade inimigos (Enemy constructor)
speed: 50,  // lento
speed
