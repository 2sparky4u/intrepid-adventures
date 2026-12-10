(() => {
  'use strict';

  const LOGICAL_W = 1280;
  const LOGICAL_H = 720;
  const GROUND_Y = 580;

  function rectsOverlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  const INDUSTRIAL_SEQUENCE = [
    { lead: 52, arp: 40, bass: 28, hat: true },
    { lead: 0,  arp: 47, bass: 28, hat: true },
    { lead: 53, arp: 41, bass: 29, hat: true },
    { lead: 52, arp: 47, bass: 28, hat: true, snare: true },
    { lead: 55, arp: 43, bass: 28, hat: true },
    { lead: 54, arp: 47, bass: 31, hat: true },
    { lead: 53, arp: 41, bass: 30, hat: true },
    { lead: 52, arp: 40, bass: 29, hat: true, snare: true },

    { lead: 59, arp: 47, bass: 28, hat: true },
    { lead: 0,  arp: 52, bass: 28, hat: true },
    { lead: 60, arp: 48, bass: 29, hat: true },
    { lead: 59, arp: 52, bass: 28, hat: true, snare: true },
    { lead: 57, arp: 45, bass: 33, hat: true },
    { lead: 55, arp: 43, bass: 31, hat: true },
    { lead: 53, arp: 41, bass: 29, hat: true },
    { lead: 52, arp: 40, bass: 28, hat: true, snare: true }
  ];

  function createFactoryGroundTile() {
    const pw = 64, ph = 48;
    const c = document.createElement('canvas');
    c.width = pw; c.height = ph;
    const g = c.getContext('2d');

    g.fillStyle = '#181a20';
    g.fillRect(0, 0, pw, ph);

    g.fillStyle = '#535b66';
    g.fillRect(0, 1, pw, 9);
    g.fillStyle = '#8b96a6';
    g.fillRect(0, 1, pw, 2);
    g.fillStyle = '#2d323b';
    g.fillRect(0, 9, pw, 2);

    g.fillStyle = '#cfd8e3';
    for (let rx = 4; rx < pw; rx += 12) {
      g.fillRect(rx, 4, 2, 2);
    }

    g.fillStyle = '#2b303a';
    g.fillRect(0, 11, pw, 37);

    for (let sx = -12; sx < pw + 12; sx += 12) {
      g.fillStyle = '#d48c1c';
      g.fillRect(sx, 12, 6, 4);
      g.fillStyle = '#1c1e24';
      g.fillRect(sx + 6, 12, 6, 4);
    }

    [0, 31].forEach((gx) => {
      g.fillStyle = '#3f4654';
      g.fillRect(gx + 1, 17, 30, 30);
      g.fillStyle = '#606a7d';
      g.fillRect(gx + 2, 18, 28, 2);
      g.fillStyle = '#1f232b';
      g.fillRect(gx, 17, 1, 31);
    });

    return c;
  }

  function createFactoryPlatformSprite(logicalW, logicalH) {
    const pixelW = Math.max(24, Math.round(logicalW / 3));
    const pixelH = Math.max(9, Math.round(logicalH / 3));
    const c = document.createElement('canvas');
    c.width = pixelW; c.height = pixelH;
    const g = c.getContext('2d');

    g.fillStyle = '#14171d';
    g.fillRect(0, 0, pixelW, pixelH);

    g.fillStyle = '#5e6878';
    g.fillRect(1, 1, pixelW - 2, 4);
    g.fillStyle = '#9aa6b8';
    g.fillRect(1, 1, pixelW - 2, 1);

    g.fillStyle = '#383e4a';
    g.fillRect(2, 5, pixelW - 4, pixelH - 6);
    g.fillStyle = '#8c6239';
    for (let rx = 4; rx < pixelW - 4; rx += 8) {
      g.fillRect(rx, 2, 2, 2);
      g.fillRect(rx, pixelH - 4, 2, 2);
    }

    return c;
  }

  class ClockworkSentry {
    constructor(x, y, minX, maxX, audio) {
      this.x = x;
      this.y = y;
      this.minX = minX;
      this.maxX = maxX;
      this.audio = audio;

      this.w = 46;
      this.h = 42;
      this.vx = 82;
      this.facing = 1;
      this.maxHp = 4;
      this.hp = 4;
      this.dead = false;
      this.flashTimer = 0;
      this.knockTimer = 0;
      this.chargeCooldown = 0;
      this.charging = false;
      this.chargeTimer = 0;
    }

    getBounds() {
      return { x: this.x - this.w * 0.5, y: this.y - this.h, w: this.w, h: this.h };
    }

    takeDamage(amount, knockDir, game) {
      if (this.dead) return;
      this.hp = Math.max(0, this.hp - amount);
      this.flashTimer = 0.12;
      this.knockTimer = 0.16;
      this.charging = false;
      this.vx = knockDir * 185;
      game.triggerHitstop(0.03);
      game.addShake(4, 0.1);
      game.spawnParticles(this.x, this.y - 20, '#ffba08', 10);

      if (this.hp <= 0) {
        this.dead = true;
        this.audio.enemyDie();
        game.addShake(6, 0.16);
        game.spawnParticles(this.x, this.y - 20, '#9aa6b8', 18);
        game.spawnParticles(this.x, this.y - 22, '#ff9f1c', 12);
        game.level.spawnDroppedPickup(this.x, this.y - 16, 'heal');
        game.enemiesDefeated++;
        game.score += 200;
      } else {
        this.audio.enemyHit();
      }
    }

    update(dt, player, game) {
      if (this.dead) return;
      if (this.flashTimer > 0) this.flashTimer -= dt;
      if (this.chargeCooldown > 0) this.chargeCooldown -= dt;

      if (this.knockTimer > 0) {
        this.knockTimer -= dt;
        this.x += this.vx * dt;
        this.x = Math.max(this.minX + this.w * 0.5, Math.min(this.maxX - this.w * 0.5, this.x));
        if (this.knockTimer <= 0) this.vx = this.facing * 82;
        return;
      }

      const dx = player.x - this.x;
      const dy = Math.abs(player.y - this.y);

      if (this.charging) {
        this.chargeTimer -= dt;
        this.vx = this.facing * 215;
        if (this.chargeTimer <= 0) {
          this.charging = false;
          this.chargeCooldown = 1.45;
          this.vx = this.facing * 82;
        }
      } else {
        this.vx = this.facing * 82;
        if (Math.abs(dx) < 220 && dy < 52 && this.chargeCooldown <= 0) {
          this.facing = dx >= 0 ? 1 : -1;
          this.charging = true;
          this.chargeTimer = 0.58;
        }
      }

      this.x += this.vx * dt;
      const halfW = this.w * 0.5;
      if (this.x <= this.minX + halfW) {
        this.x = this.minX + halfW;
        this.facing = 1;
        this.charging = false;
      } else if (this.x >= this.maxX - halfW) {
        this.x = this.maxX - halfW;
        this.facing = -1;
        this.charging = false;
      }

      if (rectsOverlap(this.getBounds(), player.getBounds())) {
        player.takeDamage(1, player.x < this.x ? -1 : 1, game, 'combat');
      }
    }

    draw(ctx, cameraX, time) {
      if (this.dead) return;
      const sx = Math.round(this.x - cameraX);
      const sy = Math.round(this.y);
      const wheelSpin = Math.floor(time * (this.charging ? 26 : 12)) % 2;

      ctx.save();
      ctx.translate(sx, sy);
      if (this.facing === -1) ctx.scale(-1, 1);
      const flash = this.flashTimer > 0;

      ctx.fillStyle = 'rgba(10, 12, 16, 0.45)';
      ctx.fillRect(-20, -2, 40, 4);

      ctx.fillStyle = flash ? '#ffffff' : '#232730';
      ctx.fillRect(-18, -10, 36, 10);
      ctx.fillStyle = flash ? '#ffffff' : '#6c7687';
      for (let tx = -15 + wheelSpin * 3; tx <= 12; tx += 6) {
        ctx.fillRect(tx, -8, 3, 6);
      }

      ctx.fillStyle = flash ? '#ffffff' : '#4a5260';
      ctx.fillRect(-17, -34, 34, 24);
      ctx.fillStyle = flash ? '#ffffff' : '#b58445';
      ctx.fillRect(-15, -36, 30, 6);
      ctx.fillStyle = flash ? '#ffffff' : '#ffd166';
      ctx.fillRect(-12, -35, 24, 2);

      if (!flash) {
        ctx.fillStyle = '#18141a';
        ctx.fillRect(-7, -26, 14, 14);
        ctx.fillStyle = this.charging ? '#ff595e' : '#ff9f1c';
        ctx.fillRect(-5, -24, 10, 10);
        ctx.fillStyle = '#fff3b0';
        ctx.fillRect(wheelSpin ? -3 : -1, -22, 4, 6);
      }

      ctx.fillStyle = flash ? '#ffffff' : '#8b96a6';
      ctx.fillRect(15, -24, 9, 10);
      ctx.fillStyle = flash ? '#ffffff' : (this.charging ? '#ff595e' : '#5ef6ff');
      ctx.fillRect(10, -31, 7, 4);

      ctx.restore();
    }
  }

  class ArcDrone {
    constructor(x, y, patrolSpan, audio) {
      this.anchorX = x;
      this.anchorY = y;
      this.x = x;
      this.y = y;
      this.patrolSpan = patrolSpan;
      this.audio = audio;

      this.w = 38;
      this.h = 36;
      this.maxHp = 3;
      this.hp = 3;
      this.dead = false;
      this.flashTimer = 0;
      this.knockVx = 0;
      this.knockTimer = 0;
      this.phase = Math.random() * Math.PI * 2;
      this.fireTimer = 1.4 + Math.random() * 0.7;
    }

    getBounds() {
      return { x: this.x - this.w * 0.5, y: this.y - this.h * 0.5, w: this.w, h: this.h };
    }

    takeDamage(amount, knockDir, game) {
      if (this.dead) return;
      this.hp = Math.max(0, this.hp - amount);
      this.flashTimer = 0.12;
      this.knockTimer = 0.2;
      this.knockVx = knockDir * 210;
      game.triggerHitstop(0.03);
      game.addShake(4, 0.1);
      game.spawnParticles(this.x, this.y, '#5ef6ff', 12);

      if (this.hp <= 0) {
        this.dead = true;
        this.audio.enemyDie();
        game.addShake(6, 0.16);
        game.spawnParticles(this.x, this.y, '#5ef6ff', 20);
        game.spawnParticles(this.x, this.y, '#b58445', 12);
        game.level.spawnDroppedPickup(this.x, this.y, 'shard');
        game.enemiesDefeated++;
        game.score += 220;
      } else {
        this.audio.enemyHit();
      }
    }

    update(dt, player, game) {
      if (this.dead) return;
      if (this.flashTimer > 0) this.flashTimer -= dt;

      if (this.knockTimer > 0) {
        this.knockTimer -= dt;
        this.x += this.knockVx * dt;
        this.anchorX = this.x;
        return;
      }

      this.phase += dt * 2.4;
      this.x = this.anchorX + Math.sin(this.phase * 0.75) * this.patrolSpan;
      this.y = this.anchorY + Math.sin(this.phase * 2.1) * 14;

      const dx = player.x - this.x;
      const dy = (player.y - 32) - this.y;
      const dist = Math.hypot(dx, dy);

      if (dist < 450) {
        this.fireTimer -= dt;
        if (this.fireTimer <= 0) {
          this.fireTimer = 2.1;
          const speed = 265;
          const len = Math.max(1, dist);
          game.spawnWispOrb(this.x, this.y + 6, (dx / len) * speed, (dy / len) * speed, false);
          this.audio.wispShot();
        }
      }

      if (rectsOverlap(this.getBounds(), player.getBounds())) {
        player.takeDamage(1, player.x < this.x ? -1 : 1, game, 'combat');
      }
    }

    draw(ctx, cameraX, time) {
      if (this.dead) return;
      const sx = Math.round(this.x - cameraX);
      const sy = Math.round(this.y);
      const flash = this.flashTimer > 0;
      const rotorW = Math.floor(time * 30) % 2 === 0 ? 34 : 18;

      ctx.save();
      ctx.translate(sx, sy);

      ctx.fillStyle = flash ? '#ffffff' : '#9aa6b8';
      ctx.fillRect(-rotorW * 0.5, -20, rotorW, 3);
      ctx.fillStyle = flash ? '#ffffff' : '#b58445';
      ctx.fillRect(-3, -17, 6, 4);

      ctx.fillStyle = flash ? '#ffffff' : '#232730';
      ctx.fillRect(-15, -13, 30, 26);
      ctx.fillStyle = flash ? '#ffffff' : '#5e6878';
      ctx.fillRect(-13, -11, 26, 22);
      ctx.fillStyle = flash ? '#ffffff' : '#b58445';
      ctx.fillRect(-15, -3, 30, 6);

      if (!flash) {
        ctx.fillStyle = '#14171d';
        ctx.fillRect(-6, -6, 12, 12);
        ctx.fillStyle = '#5ef6ff';
        ctx.fillRect(-4, -4, 8, 8);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-2, -2, 4, 4);
      }

      ctx.restore();
    }
  }

  class SteampunkLevel {
    constructor(assets, audio, chestSprites) {
      this.assets = assets;
      this.audio = audio;
      this.name = 'STEAMPUNK FACTORY';
      this.width = 5200;
      this.height = LOGICAL_H;
      this.arenaStartX = 4200;
      this.arenaLocked = false;
      this.arenaCleared = false;

      this.platforms = [
        { x: -100, y: GROUND_Y, w: 5400, h: 200, isGround: true },
        { x: 320, y: 476, w: 210, h: 28, isGround: false },
        { x: 590, y: 380, w: 170, h: 28, isGround: false },
        { x: 820, y: 284, w: 140, h: 28, isGround: false },
        { x: 1050, y: 468, w: 155, h: 28, isGround: false },
        { x: 1130, y: 288, w: 245, h: 28, isGround: false },
        { x: 1450, y: 382, w: 130, h: 28, isGround: false },
        { x: 1620, y: 476, w: 165, h: 28, isGround: false },
        { x: 1710, y: 304, w: 165, h: 28, isGround: false },
        { x: 1930, y: 420, w: 150, h: 28, isGround: false },
        { x: 2160, y: 476, w: 195, h: 28, isGround: false },
        { x: 2410, y: 378, w: 165, h: 28, isGround: false },
        { x: 2630, y: 282, w: 235, h: 28, isGround: false },
        { x: 2670, y: 476, w: 155, h: 28, isGround: false },
        { x: 2940, y: 380, w: 160, h: 28, isGround: false },
        { x: 3150, y: 476, w: 185, h: 28, isGround: false },
        { x: 3185, y: 284, w: 145, h: 28, isGround: false },
        { x: 3400, y: 378, w: 195, h: 28, isGround: false },
        { x: 3660, y: 476, w: 170, h: 28, isGround: false },
        { x: 3880, y: 380, w: 155, h: 28, isGround: false },
        { x: 4055, y: 468, w: 110, h: 28, isGround: false },
        { x: 4320, y: 468, w: 180, h: 28, isGround: false },
        { x: 4600, y: 372, w: 155, h: 28, isGround: false },
        { x: 4845, y: 468, w: 180, h: 28, isGround: false }
      ];

      this.hazards = [
        { x: 965, y: GROUND_Y - 30, w: 86, h: 30 },
        { x: 1790, y: GROUND_Y - 30, w: 86, h: 30 },
        { x: 2510, y: GROUND_Y - 30, w: 94, h: 30 },
        { x: 3200, y: GROUND_Y - 30, w: 94, h: 30 },
        { x: 3900, y: GROUND_Y - 30, w: 90, h: 30 }
      ];

      this.flameVents = [
        { x: 690, y: GROUND_Y, w: 46, cycle: 4.0, timer: 0.0 },
        { x: 1290, y: GROUND_Y, w: 46, cycle: 4.0, timer: 1.3 },
        { x: 1940, y: GROUND_Y, w: 46, cycle: 4.0, timer: 2.6 },
        { x: 2300, y: GROUND_Y, w: 46, cycle: 4.0, timer: 0.6 },
        { x: 2970, y: GROUND_Y, w: 46, cycle: 4.0, timer: 1.9 },
        { x: 3520, y: GROUND_Y, w: 46, cycle: 4.0, timer: 3.2 },
        { x: 4075, y: GROUND_Y, w: 46, cycle: 4.0, timer: 1.0 }
      ];

      this.crawlers = [
        new ClockworkSentry(520, GROUND_Y, 350, 900, audio),
        new ClockworkSentry(1250, 288, 1140, 1365, audio),
        new ClockworkSentry(1460, GROUND_Y, 1120, 1720, audio),
        new ClockworkSentry(2240, GROUND_Y, 2040, 2450, audio),
        new ClockworkSentry(2745, 282, 2640, 2855, audio),
        new ClockworkSentry(2840, GROUND_Y, 2640, 3140, audio),
        new ClockworkSentry(3560, GROUND_Y, 3330, 3840, audio)
      ];

      this.wisps = [
        new ArcDrone(770, 235, 45, audio),
        new ArcDrone(1590, 245, 50, audio),
        new ArcDrone(1990, 305, 42, audio),
        new ArcDrone(2560, 225, 48, audio),
        new ArcDrone(3260, 230, 54, audio),
        new ArcDrone(3930, 285, 46, audio)
      ];

      this.pickups = [
        this.makePickup(425, 452, 'shard'),
        this.makePickup(890, 258, 'heal'),
        this.makePickup(1125, 442, 'shard'),
        this.makePickup(1252, 260, 'surge'),
        this.makePickup(1515, 354, 'shard'),
        this.makePickup(1792, 278, 'heal'),
        this.makePickup(2005, 392, 'surge'),
        this.makePickup(2492, 352, 'shard'),
        this.makePickup(2748, 256, 'heal'),
        this.makePickup(3258, 258, 'surge'),
        this.makePickup(3495, 352, 'shard'),
        this.makePickup(3955, 354, 'heal'),
        this.makePickup(4110, 442, 'shard'),
        this.makePickup(4410, 442, 'shard'),
        this.makePickup(4678, 346, 'heal'),
        this.makePickup(4935, 442, 'shard')
      ];

      this.chest = { x: 5030, y: GROUND_Y - 56, w: 68, h: 56, opened: false };
      this.groundTile = createFactoryGroundTile();
      this.platformSpriteCache = new Map();
      this.chestSprites = chestSprites;
    }

    makePickup(x, y, type, dropped = false) {
      return {
        x, y, baseY: y,
        vy: dropped ? -210 : 0,
        grounded: !dropped,
        type,
        collected: false,
        phase: Math.random() * Math.PI * 2,
        life: dropped ? 16.0 : null
      };
    }

    spawnDroppedPickup(x, y, type) {
      this.pickups.push(this.makePickup(x, y, type, true));
    }

    getPlatformSprite(w, h) {
      const key = `${w}x${h}`;
      if (!this.platformSpriteCache.has(key)) {
        this.platformSpriteCache.set(key, createFactoryPlatformSprite(w, h));
      }
      return this.platformSpriteCache.get(key);
    }

    getVentState(v) {
      if (v.timer < 2.05) return 'DORMANT';
      if (v.timer < 2.9) return 'TELEGRAPH';
      return 'ERUPTING';
    }

    updateHazardsAndEnemies(dt, player, game) {
      for (const v of this.flameVents) {
        const prevState = this.getVentState(v);
        v.timer = (v.timer + dt) % v.cycle;
        const nextState = this.getVentState(v);

        if (nextState === 'ERUPTING' && prevState !== 'ERUPTING') {
          if (Math.abs(player.x - v.x) < 620) {
            this.audio.flameJet();
          }
          game.spawnParticles(v.x, v.y - 12, '#e2f1ff', 12);
        }

        if (nextState === 'ERUPTING') {
          const steamBox = { x: v.x - 16, y: v.y - 122, w: 32, h: 122 };
          if (rectsOverlap(steamBox, player.getBounds())) {
            player.takeDamage(1, player.x < v.x ? -1 : 1, game, 'flame');
          }
        }
      }

      for (const c of this.crawlers) c.update(dt, player, game);
      for (const w of this.wisps) w.update(dt, player, game);

      const pb = player.getBounds();
      for (let i = this.pickups.length - 1; i >= 0; i--) {
        const p = this.pickups[i];
        if (p.collected) {
          this.pickups.splice(i, 1);
          continue;
        }
        if (p.life !== null) {
          p.life -= dt;
          if (p.life <= 0) {
            this.pickups.splice(i, 1);
            continue;
          }
        }

        if (!p.grounded) {
          const prevY = p.y;
          p.vy = Math.min(680, p.vy + 780 * dt);
          p.y += p.vy * dt;
          if (p.vy >= 0) {
            for (const plat of this.platforms) {
              if (p.x >= plat.x && p.x <= plat.x + plat.w && prevY <= plat.y - 10 && p.y >= plat.y - 18) {
                p.y = plat.y - 18;
                p.baseY = p.y;
                p.vy = 0;
                p.grounded = true;
                break;
              }
            }
          }
        } else {
          p.phase += dt * 3.4;
          p.y = p.baseY + Math.sin(p.phase) * 4;
        }

        const box = { x: p.x - 16, y: p.y - 16, w: 32, h: 32 };
        if (rectsOverlap(box, pb)) {
          p.collected = true;
          game.score += 100;
          if (p.type === 'heal') {
            const healed = Math.min(player.maxHp - player.hp, 4);
            player.hp = Math.min(player.maxHp, player.hp + 4);
            this.audio.pickupHeal();
            game.spawnParticles(p.x, p.y, '#ff595e', 16);
            game.spawnFloatingText(p.x, p.y - 18, healed > 0 ? `+${healed} HP` : 'MAX HP', '#ff758f');
          } else if (p.type === 'shard') {
            player.shieldOverloadTimer = 0;
            player.shieldCharge = Math.min(player.maxShield, player.shieldCharge + 40);
            this.audio.pickupShard();
            game.spawnParticles(p.x, p.y, '#5ef6ff', 16);
            game.spawnFloatingText(p.x, p.y - 18, '+40% SHIELD', '#6cf7ff');
          } else if (p.type === 'surge') {
            player.bladeSurgeTimer = 12.0;
            this.audio.pickupSurge();
            game.addShake(4, 0.14);
            game.spawnParticles(p.x, p.y, '#ffd166', 20);
            game.spawnFloatingText(p.x, p.y - 20, 'BLADE SURGE!', '#ffd166');
          }
        }
      }
    }

    drawTiledLayer(ctx, img, cameraX, parallax, yOffset, targetH, alpha = 1) {
      if (!img) return;
      const scale = targetH / img.height;
      const tileW = Math.max(1, Math.round(img.width * scale));
      const drawH = Math.round(targetH);
      const drawY = Math.round(yOffset);
      const scrollX = cameraX * parallax;
      const firstTile = Math.floor(scrollX / tileW);
      const offsetX = Math.round(scrollX - firstTile * tileW);

      ctx.save();
      ctx.globalAlpha = alpha;
      for (let i = 0; ; i++) {
        const drawX = i * tileW - offsetX;
        if (drawX >= LOGICAL_W) break;
        const tileIdx = firstTile + i;
        const mirrored = ((tileIdx % 2) + 2) % 2 === 1;

        if (mirrored) {
          ctx.save();
          ctx.translate(drawX + tileW, drawY);
          ctx.scale(-1, 1);
          ctx.drawImage(img, 0, 0, tileW, drawH);
          ctx.restore();
        } else {
          ctx.drawImage(img, drawX, drawY, tileW, drawH);
        }
      }
      ctx.restore();
    }

    drawBackground(ctx, cameraX) {
      const sky = this.assets.get('factorySky');
      if (sky) {
        this.drawTiledLayer(ctx, sky, cameraX, 0.04, 0, LOGICAL_H, 1);
      } else {
        const grad = ctx.createLinearGradient(0, 0, 0, LOGICAL_H);
        grad.addColorStop(0, '#101622');
        grad.addColorStop(0.55, '#253347');
        grad.addColorStop(1, '#5c3c2e');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
      }

      const farMid = this.assets.get('factoryFarMidground');
      if (farMid) this.drawTiledLayer(ctx, farMid, cameraX, 0.18, 0, LOGICAL_H, 0.88);

      const mid = this.assets.get('factoryMidground');
      if (mid) this.drawTiledLayer(ctx, mid, cameraX, 0.38, 0, LOGICAL_H, 0.95);
    }

    drawSteamVent(ctx, v, time) {
      const state = this.getVentState(v);
      const vx = Math.round(v.x);
      const vy = Math.round(v.y);

      ctx.fillStyle = '#181a20';
      ctx.fillRect(vx - 24, vy - 9, 48, 11);
      ctx.fillStyle = '#b58445';
      ctx.fillRect(vx - 22, vy - 8, 44, 8);
      ctx.fillStyle = '#ffd166';
      ctx.fillRect(vx - 22, vy - 8, 44, 2);
      ctx.fillStyle = '#14171d';
      ctx.fillRect(vx - 16, vy - 5, 32, 4);

      if (state === 'DORMANT') {
        ctx.fillStyle = 'rgba(130, 248, 255, 0.45)';
        ctx.fillRect(vx - 14, vy - 4, 28, 2);
      } else if (state === 'TELEGRAPH') {
        const blink = Math.floor(time * 22) % 2 === 0;
        ctx.fillStyle = blink ? '#ffffff' : '#5ef6ff';
        ctx.fillRect(vx - 16, vy - 5, 32, 4);

        for (let i = 0; i < 4; i++) {
          const p = (time * 3.5 + i * 0.25) % 1;
          const sx = vx - 12 + ((i * 9) % 25);
          const sy = vy - 10 - Math.round(p * 36);
          ctx.fillStyle = 'rgba(220, 245, 255, 0.85)';
          ctx.fillRect(sx, sy, 4, 4);
        }
      } else {
        const flicker = Math.round(Math.sin(time * 36) * 8);
        const h = 122 + flicker;

        ctx.fillStyle = 'rgba(140, 210, 245, 0.45)';
        ctx.fillRect(vx - 18, vy - h, 36, h - 6);
        ctx.fillStyle = 'rgba(220, 244, 255, 0.85)';
        ctx.fillRect(vx - 12, vy - Math.round(h * 0.92), 24, Math.round(h * 0.92) - 6);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(vx - 6, vy - Math.round(h * 0.78), 12, Math.round(h * 0.78) - 6);
      }
    }

    drawArcCoilHazard(ctx, h, time) {
      const hx = Math.round(h.x);
      const hy = Math.round(h.y);
      ctx.fillStyle = '#232730';
      ctx.fillRect(hx, hy + 18, h.w, 12);
      ctx.fillStyle = '#b58445';
      ctx.fillRect(hx + 4, hy + 10, 10, 10);
      ctx.fillRect(hx + h.w - 14, hy + 10, 10, 10);

      ctx.fillStyle = '#26b5d4';
      ctx.fillRect(hx + 12, hy + 11, h.w - 24, 6);
      const jitter = Math.round(Math.sin(time * 38) * 3);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(hx + 14, hy + 12 + jitter, h.w - 28, 3);
    }

    drawPickups(ctx, time) {
      for (const p of this.pickups) {
        if (p.collected) continue;
        if (p.life !== null && p.life < 2.5 && Math.floor(p.life * 14) % 2 === 0) continue;

        const px = Math.round(p.x);
        const py = Math.round(p.y);

        if (p.type === 'heal') {
          ctx.fillStyle = '#241b15';
          ctx.fillRect(px - 8, py - 8, 16, 16);
          ctx.fillStyle = '#ff595e';
          ctx.fillRect(px - 6, py - 6, 12, 12);
          ctx.fillStyle = '#ffd166';
          ctx.fillRect(px - 4, py - 9, 8, 2);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(px - 4, py - 4, 3, 3);
        } else if (p.type === 'shard') {
          ctx.fillStyle = '#14242b';
          ctx.fillRect(px - 5, py - 9, 10, 18);
          ctx.fillStyle = '#5ef6ff';
          ctx.fillRect(px - 3, py - 8, 6, 16);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(px - 2, py - 5, 2, 6);
        } else if (p.type === 'surge') {
          ctx.fillStyle = '#241b15';
          ctx.fillRect(px - 10, py - 10, 20, 20);
          ctx.fillStyle = '#ffd166';
          ctx.fillRect(px - 3, py - 11, 6, 22);
          ctx.fillRect(px - 8, py - 3, 16, 6);
          ctx.fillStyle = '#5ef6ff';
          ctx.fillRect(px - 2, py - 8, 4, 14);
        }
      }
    }

    drawWorld(ctx, cameraX, time) {
      ctx.save();
      ctx.translate(-Math.round(cameraX), 0);

      const tileDrawW = 192;
      const tileDrawH = 144;
      for (let gx = -tileDrawW; gx < this.width + tileDrawW; gx += tileDrawW) {
        ctx.drawImage(this.groundTile, gx, GROUND_Y - 2, tileDrawW, tileDrawH);
      }

      for (const p of this.platforms) {
        if (p.isGround) continue;
        const sprite = this.getPlatformSprite(p.w, p.h + 4);
        ctx.drawImage(sprite, p.x, p.y - 2, p.w, p.h + 4);
      }

      for (const h of this.hazards) this.drawArcCoilHazard(ctx, h, time);
      for (const v of this.flameVents) this.drawSteamVent(ctx, v, time);
      this.drawPickups(ctx, time);

      const cx = this.chest.x;
      const cy = GROUND_Y - this.chest.h;
      const chestImg = this.chest.opened ? this.chestSprites.open : this.chestSprites.closed;
      ctx.drawImage(chestImg, cx, cy, this.chest.w, this.chest.h);

      if (this.arenaLocked && !this.arenaCleared) {
        const bx = this.arenaStartX;
        const pulse = 0.45 + Math.sin(time * 8) * 0.14;
        ctx.fillStyle = `rgba(255, 159, 28, ${pulse})`;
        ctx.fillRect(bx - 6, GROUND_Y - 340, 12, 340);
        ctx.fillStyle = 'rgba(255, 240, 179, 0.9)';
        ctx.fillRect(bx - 2, GROUND_Y - 340, 4, 340);
      }

      ctx.restore();
    }
  }

  class BoilerBrute {
    constructor(assets, audio, SpriteAnimatorRef) {
      this.audio = audio;
      this.assets = assets;
      this.normalSheet = assets ? assets.get('boilerBruteSheet') : null;
      this.overdriveSheet = assets ? assets.get('boilerBruteOverdriveSheet') : null;

      this.animator = this.makeGridAnimator(this.normalSheet, SpriteAnimatorRef);
      this.overdriveAnimator = this.overdriveSheet
        ? this.makeGridAnimator(this.overdriveSheet, SpriteAnimatorRef)
        : null;

      this.targetHeight = 136;
      this.reset();
    }

    makeGridAnimator(sheet, SpriteAnimatorRef) {
      if (!sheet) return null;
      const anim = new SpriteAnimatorRef(sheet, 4, 4, [4, 4, 4, 3]);
      // Force exact 4x4 grid cells so uneven connected-component boxes
      // never slice across the robot or cause frame-to-frame blinking.
      anim.frames = [];
      anim.fallbackGridSlice(sheet.naturalWidth || sheet.width, sheet.naturalHeight || sheet.height);
      return anim;
    }

    getActiveAnimator() {
      if (this.enraged && this.overdriveAnimator) {
        return this.overdriveAnimator;
      }
      return this.animator;
    }

    reset() {
      this.x = 4830;
      this.y = GROUND_Y;
      this.w = 96;
      this.h = 136;
      this.vx = 0;
      this.facing = -1;
      this.maxHp = 24;
      this.hp = 24;
      this.displayHp = 24;
      this.active = false;
      this.defeated = false;
      this.enraged = false;
      this.flashTimer = 0;
      this.state = 'DORMANT';
      this.stateTimer = 0;
      this.slamExecuted = false;
      this.shockwaves = [];
      this.boulders = [];

      if (this.animator) {
        this.animator.setState(0, { fps: 5, loop: true, reset: true });
      }
      if (this.overdriveAnimator) {
        this.overdriveAnimator.setState(0, { fps: 7, loop: true, reset: true });
      }
    }

    getBounds() {
      return { x: this.x - this.w * 0.5, y: this.y - this.h, w: this.w, h: this.h };
    }

    spawnMoltenSlag(player, level) {
      const minArenaX = level.arenaStartX + 90;
      const maxArenaX = level.width - 90;
      const clampedPlayerX = Math.max(minArenaX, Math.min(maxArenaX, player.x));

      [
        clampedPlayerX,
        level.arenaStartX + 190 + Math.round(Math.random() * 140),
        level.width - 210 - Math.round(Math.random() * 140)
      ].forEach((bx, idx) => {
        this.boulders.push({
          x: Math.round(bx - 14),
          y: 26,
          w: 28,
          h: 28,
          vy: 0,
          telegraphTimer: 0.3 + idx * 0.15
        });
      });
    }

    takeDamage(amount, game) {
      if (this.defeated || !this.active) return;
      this.hp = Math.max(0, this.hp - amount);
      this.flashTimer = 0;
      this.audio.hitStone();
      game.triggerHitstop(0.04);
      game.addShake(5, 0.12);
      game.spawnParticles(this.x, this.y - 68, '#ff9f1c', 12);

      if (this.hp <= 0) {
        this.defeated = true;
        this.state = 'DEFEATED';
        this.vx = 0;
        this.shockwaves = [];
        this.boulders = [];
        const anim = this.getActiveAnimator();
        if (anim) anim.setState(3, { fps: 5, loop: false, reset: true });
        this.audio.bossSlam();
        game.addShake(15, 0.48);
        game.spawnParticles(this.x, this.y - 60, '#ffba08', 30);
        game.score += 2500;
        return;
      }

      if (!this.enraged && this.hp <= Math.ceil(this.maxHp * 0.5)) {
        this.enraged = true;
        this.enterState('ENRAGE', 0.9);
        this.audio.bossEnrage();
        game.addShake(16, 0.5);
        game.spawnParticles(this.x, this.y - 68, '#ff595e', 26);
        game.spawnFloatingText(this.x, this.y - 148, 'BOILER OVERDRIVE!', '#ff595e');
      }
    }

    update(dt, player, level, game) {
      this.flashTimer = 0;
      if (this.displayHp > this.hp) {
        this.displayHp = Math.max(this.hp, this.displayHp - dt * 12);
      }

      for (let i = this.shockwaves.length - 1; i >= 0; i--) {
        const sw = this.shockwaves[i];
        sw.x += sw.vx * dt;
        sw.life -= dt;
        if (sw.life <= 0) {
          this.shockwaves.splice(i, 1);
          continue;
        }
        if (rectsOverlap(sw, player.getBounds())) {
          player.takeDamage(2, Math.sign(sw.vx) || this.facing, game, 'boss');
          this.shockwaves.splice(i, 1);
        }
      }

      for (let i = this.boulders.length - 1; i >= 0; i--) {
        const b = this.boulders[i];
        if (b.telegraphTimer > 0) {
          b.telegraphTimer -= dt;
          continue;
        }
        b.vy = Math.min(780, b.vy + 1180 * dt);
        b.y += b.vy * dt;

        if (rectsOverlap(b, player.getBounds())) {
          player.takeDamage(1, player.x < b.x + b.w * 0.5 ? -1 : 1, game, 'boss');
          game.spawnParticles(b.x + 14, b.y + 14, '#ff9f1c', 14);
          this.boulders.splice(i, 1);
          continue;
        }
        if (b.y + b.h >= GROUND_Y) {
          this.audio.hitStone();
          game.spawnParticles(b.x + 14, GROUND_Y - 4, '#ff9f1c', 14);
          this.boulders.splice(i, 1);
        }
      }

      const anim = this.getActiveAnimator();

      if (this.defeated) {
        if (anim) anim.update(dt);
        return;
      }

      if (!this.active) {
        if (player.x >= level.arenaStartX + 70) {
          this.active = true;
          level.arenaLocked = true;
          this.state = 'IDLE';
          this.stateTimer = 0.75;
          this.audio.bossSlam();
          game.addShake(9, 0.28);
        } else {
          if (anim) {
            anim.setState(0, { fps: 4, loop: true });
            anim.update(dt);
          }
          return;
        }
      }

      this.stateTimer -= dt;
      const distX = player.x - this.x;
      const absDist = Math.abs(distX);

      switch (this.state) {
        case 'ENRAGE':
          this.vx = 0;
          this.facing = distX >= 0 ? 1 : -1;
          if (anim) anim.setState(2, { fps: 5, loop: false });
          if (this.stateTimer <= 0) {
            this.slamExecuted = false;
            this.enterState('SLAM', 0.48);
          }
          break;
        case 'IDLE':
          this.vx = 0;
          this.facing = distX >= 0 ? 1 : -1;
          if (anim) anim.setState(0, { fps: this.enraged ? 8 : 6, loop: true });
          if (this.stateTimer <= 0) {
            if (absDist < 190) {
              this.enterState('TELEGRAPH', this.enraged ? 0.5 : 0.65);
            } else {
              this.enterState('CHARGE', this.enraged ? 0.95 : 1.15);
            }
          }
          break;
        case 'CHARGE':
          this.vx = this.facing * (this.enraged ? 340 : 265);
          if (anim) anim.setState(1, { fps: 10, loop: true });
          if (Math.random() < 0.45) {
            game.spawnParticles(this.x - this.facing * 36, this.y - 95, '#ffba08', 1);
          }
          if (absDist < 140 || this.stateTimer <= 0) {
            this.enterState('TELEGRAPH', this.enraged ? 0.48 : 0.62);
          }
          break;
        case 'TELEGRAPH':
          this.vx = 0;
          this.facing = distX >= 0 ? 1 : -1;
          if (anim) anim.setState(2, { fps: 6, loop: false });
          if (this.stateTimer <= 0) {
            this.slamExecuted = false;
            this.enterState('SLAM', 0.48);
          }
          break;
        case 'SLAM':
          this.vx = 0;
          if (!this.slamExecuted) {
            this.slamExecuted = true;
            if (anim) anim.setState(2, { fps: 8, loop: false, reset: false });
            this.audio.bossSlam();
            game.addShake(this.enraged ? 16 : 13, 0.34);
            game.spawnParticles(this.x + this.facing * 68, this.y - 8, '#ff9f1c', 22);

            const slamBox = {
              x: this.facing === 1 ? this.x + 15 : this.x - 140,
              y: this.y - 100,
              w: 125,
              h: 100
            };
            if (rectsOverlap(slamBox, player.getBounds())) {
              player.takeDamage(2, this.facing, game, 'boss');
            }

            if (this.enraged) {
              [-1, 1].forEach((dir) => {
                this.shockwaves.push({
                  x: this.x + dir * 58 - 20,
                  y: this.y - 36,
                  w: 40,
                  h: 36,
                  vx: dir * 490,
                  life: 1.45,
                  enraged: true
                });
              });
              this.spawnMoltenSlag(player, level);
            } else {
              this.shockwaves.push({
                x: this.x + this.facing * 62 - 20,
                y: this.y - 34,
                w: 40,
                h: 34,
                vx: this.facing * 420,
                life: 1.35,
                enraged: false
              });
            }
          }
          if (this.stateTimer <= 0) {
            this.enterState('RECOVER', this.enraged ? 0.52 : 0.8);
          }
          break;
        case 'RECOVER':
          this.vx = 0;
          if (anim) anim.setState(0, { fps: 5, loop: true });
          if (this.stateTimer <= 0) {
            this.enterState('IDLE', this.enraged ? 0.25 : 0.42);
          }
          break;
      }

      this.x += this.vx * dt;
      this.x = Math.max(level.arenaStartX + 80, Math.min(level.width - 100, this.x));

      const atkBox = player.getAttackBox();
      if (atkBox && !player.attackHitIds.has('boss') && rectsOverlap(atkBox, this.getBounds())) {
        player.attackHitIds.add('boss');
        const dmg = player.getSwordDamage();
        this.takeDamage(dmg, game);
        if (dmg > 1) {
          game.spawnFloatingText(this.x, this.y - 115, `-${dmg}`, '#ffd166');
        }
        player.addShieldCharge(25);
      }

      if (!this.defeated && rectsOverlap(this.getBounds(), player.getBounds())) {
        player.takeDamage(1, player.x < this.x ? -1 : 1, game, 'boss');
      }

      if (anim) anim.update(dt);
    }

    enterState(next, duration) {
      this.state = next;
      this.stateTimer = duration;
      const anim = this.getActiveAnimator();
      if (!anim) return;
      anim.setState(
        next === 'CHARGE' ? 1 : (next === 'TELEGRAPH' || next === 'SLAM' || next === 'ENRAGE') ? 2 : 0,
        {
          fps: next === 'CHARGE' ? 10 : 6,
          loop: next !== 'TELEGRAPH' && next !== 'SLAM' && next !== 'ENRAGE',
          reset: false
        }
      );
    }

    draw(ctx, cameraX, time) {
      const sx = this.x - cameraX;
      const sy = this.y;

      if (this.enraged && !this.defeated) {
        const pulse = 0.25 + Math.sin(time * 15) * 0.08;
        const glow = ctx.createRadialGradient(sx, sy - 68, 10, sx, sy - 68, 86);
        glow.addColorStop(0, `rgba(255, 89, 94, ${pulse + 0.16})`);
        glow.addColorStop(1, 'rgba(255, 159, 28, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(sx, sy - 68, 86, 0, Math.PI * 2);
        ctx.fill();
      }

      const anim = this.getActiveAnimator();
      let drewSprite = false;

      if (anim && anim.image && anim.frames.length) {
        const rowFrames = anim.frames[anim.currentRow] || anim.frames[0];
        const f = rowFrames && rowFrames[Math.min(anim.frameIndex, rowFrames.length - 1)];
        if (f && f.sh > 0) {
          const scale = this.targetHeight / f.sh;
          drewSprite = anim.draw(ctx, sx, sy, scale, this.facing === 1, false);
        }
      }

      if (!drewSprite) {
        ctx.fillStyle = '#383e4a';
        ctx.fillRect(sx - 46, sy - 134, 92, 134);
        ctx.fillStyle = '#ff595e';
        ctx.fillRect(sx - 24, sy - 86, 48, 34);
      }

      for (const sw of this.shockwaves) {
        const wx = Math.round(sw.x - cameraX);
        ctx.fillStyle = '#d62828';
        ctx.fillRect(wx, sw.y, sw.w, sw.h);
        ctx.fillStyle = '#ffba08';
        ctx.fillRect(wx + 5, sw.y + 4, sw.w - 10, sw.h - 8);
        ctx.fillStyle = '#fff3b0';
        ctx.fillRect(wx + 10, sw.y + 8, sw.w - 20, sw.h - 14);
      }

      for (const b of this.boulders) {
        const bx = Math.round(b.x - cameraX);
        const by = Math.round(b.y);
        if (b.telegraphTimer > 0) {
          ctx.fillStyle = Math.floor(time * 24) % 2 === 0 ? '#ffba08' : '#ff595e';
          ctx.fillRect(bx + 6, 8, b.w - 12, 6);
          continue;
        }
        ctx.fillStyle = '#d62828';
        ctx.fillRect(bx + 2, by + 2, b.w - 4, b.h - 4);
        ctx.fillStyle = '#ffba08';
        ctx.fillRect(bx + 6, by + 6, b.w - 12, b.h - 12);
      }
    }
  }

  window.Stage2 = {
    INDUSTRIAL_SEQUENCE,
    SteampunkLevel,
    BoilerBrute
  };
})();