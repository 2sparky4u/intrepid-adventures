(() => {
  'use strict';

  const LOGICAL_W = 1280;
  const LOGICAL_H = 720;
  const GROUND_Y = 580;

  function rectsOverlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  // ============================================================================
  // STAGE 3 CHIPTUNE SEQUENCE (BIOLUMINESCENT CAVES)
  // ============================================================================
  const CAVES_SEQUENCE = [
    { lead: 64, arp: 52, bass: 40, hat: true },
    { lead: 0,  arp: 59, bass: 0,  hat: false },
    { lead: 67, arp: 64, bass: 0,  hat: true },
    { lead: 71, arp: 67, bass: 40, hat: false, snare: true },
    { lead: 69, arp: 59, bass: 0,  hat: true },
    { lead: 66, arp: 64, bass: 0,  hat: false },
    { lead: 64, arp: 59, bass: 38, hat: true },
    { lead: 62, arp: 55, bass: 0,  hat: false, snare: true },

    { lead: 60, arp: 48, bass: 36, hat: true },
    { lead: 0,  arp: 55, bass: 0,  hat: false },
    { lead: 64, arp: 60, bass: 0,  hat: true },
    { lead: 67, arp: 64, bass: 36, hat: false, snare: true },
    { lead: 66, arp: 54, bass: 38, hat: true },
    { lead: 62, arp: 59, bass: 0,  hat: false },
    { lead: 59, arp: 54, bass: 40, hat: true },
    { lead: 0,  arp: 52, bass: 0,  hat: false, snare: true },

    { lead: 67, arp: 55, bass: 43, hat: true },
    { lead: 71, arp: 62, bass: 0,  hat: false },
    { lead: 74, arp: 67, bass: 0,  hat: true },
    { lead: 71, arp: 64, bass: 43, hat: false, snare: true },
    { lead: 69, arp: 57, bass: 45, hat: true },
    { lead: 66, arp: 62, bass: 0,  hat: false },
    { lead: 64, arp: 59, bass: 40, hat: true },
    { lead: 62, arp: 55, bass: 0,  hat: false, snare: true },

    { lead: 64, arp: 52, bass: 40, hat: true },
    { lead: 62, arp: 59, bass: 0,  hat: false },
    { lead: 59, arp: 64, bass: 0,  hat: true },
    { lead: 55, arp: 62, bass: 38, hat: false, snare: true },
    { lead: 59, arp: 55, bass: 40, hat: true },
    { lead: 0,  arp: 52, bass: 0,  hat: false },
    { lead: 0,  arp: 47, bass: 40, hat: true },
    { lead: 0,  arp: 52, bass: 0,  hat: false, snare: true }
  ];

  // ============================================================================
  // PIXEL-ART CAVE GROUND & PLATFORM TILES
  // ============================================================================
  function createCaveGroundTile() {
    const pw = 64, ph = 48;
    const c = document.createElement('canvas');
    c.width = pw; c.height = ph;
    const g = c.getContext('2d');

    g.fillStyle = '#14111c';
    g.fillRect(0, 0, pw, ph);

    const rows = [
      { y: 2, h: 10, blocks: [0, 20, 44, 64] },
      { y: 12, h: 12, blocks: [0, 14, 36, 52, 64] },
      { y: 24, h: 12, blocks: [0, 24, 46, 64] },
      { y: 36, h: 12, blocks: [0, 16, 40, 64] }
    ];

    rows.forEach((row, rIdx) => {
      for (let i = 0; i < row.blocks.length - 1; i++) {
        const x0 = row.blocks[i];
        const bw = row.blocks[i + 1] - x0;
        const tone = (rIdx + i) % 3;
        const base = rIdx === 0
          ? (tone === 0 ? '#5c493e' : tone === 1 ? '#4e3d35' : '#695346')
          : (tone === 0 ? '#32293d' : tone === 1 ? '#292133' : '#3b3147');
        const hi = rIdx === 0 ? '#856b58' : '#4e425e';
        const sh = rIdx === 0 ? '#362a24' : '#1b1624';

        g.fillStyle = base;
        g.fillRect(x0 + 1, row.y + 1, bw - 2, row.h - 2);
        g.fillStyle = hi;
        g.fillRect(x0 + 1, row.y + 1, bw - 2, 1);
        g.fillRect(x0 + 1, row.y + 1, 1, row.h - 3);
        g.fillStyle = sh;
        g.fillRect(x0 + 1, row.y + row.h - 2, bw - 2, 1);
        g.fillRect(x0 + bw - 2, row.y + 2, 1, row.h - 3);
        g.fillStyle = '#120e1a';
        g.fillRect(x0, row.y, bw, 1);
        g.fillRect(x0, row.y, 1, row.h);

        if ((rIdx * 5 + i * 11) % 3 === 0 && bw > 14) {
          g.fillStyle = '#4be3ff';
          g.fillRect(x0 + 6, row.y + 5, 2, 2);
        }
      }
    });

    g.fillStyle = '#120e1a';
    g.fillRect(0, 0, pw, 1);
    g.fillStyle = '#73b865';
    g.fillRect(0, 1, pw, 2);

    const mossSpans = [[2, 16], [21, 11], [36, 17], [55, 8]];
    for (const [mx, mw] of mossSpans) {
      g.fillStyle = '#488f56';
      g.fillRect(mx, 1, mw, 2);
      g.fillStyle = '#7be07b';
      g.fillRect(mx + 1, 1, Math.max(2, mw - 3), 1);
      g.fillStyle = '#2a593d';
      g.fillRect(mx + 1, 3, mw - 2, 1);
      for (let d = mx + 3; d < mx + mw - 2; d += 5) {
        g.fillStyle = d % 2 === 0 ? '#5ef6ff' : '#b56bff';
        g.fillRect(d, 0, 2, 1);
      }
    }

    return c;
  }

  function createCavePlatformSprite(logicalW, logicalH) {
    const pixelW = Math.max(24, Math.round(logicalW / 3));
    const pixelH = Math.max(9, Math.round(logicalH / 3));
    const c = document.createElement('canvas');
    c.width = pixelW; c.height = pixelH;
    const g = c.getContext('2d');

    g.fillStyle = '#120e1a';
    g.fillRect(1, 0, pixelW - 2, pixelH - 2);
    g.fillRect(3, pixelH - 2, pixelW - 6, 1);
    g.fillRect(6, pixelH - 1, pixelW - 12, 1);

    const numBlocks = Math.max(2, Math.round(pixelW / 18));
    const cuts = [1];
    for (let b = 1; b < numBlocks; b++) {
      const jitter = ((b * 7) % 3) - 1;
      cuts.push(Math.round((pixelW - 2) * (b / numBlocks)) + jitter);
    }
    cuts.push(pixelW - 1);

    for (let i = 0; i < cuts.length - 1; i++) {
      const x0 = cuts[i];
      const bw = cuts[i + 1] - x0;
      const tone = i % 3;
      const base = tone === 0 ? '#5c493e' : tone === 1 ? '#695346' : '#4e3d35';
      const hi = '#8c705d';
      const sh = '#2f2538';

      g.fillStyle = base;
      g.fillRect(x0 + 1, 2, bw - 2, pixelH - 5);
      g.fillStyle = hi;
      g.fillRect(x0 + 1, 1, bw - 2, 2);
      g.fillStyle = sh;
      g.fillRect(x0 + 1, pixelH - 4, bw - 2, 2);

      if (i > 0) {
        g.fillStyle = '#120e1a';
        g.fillRect(x0, 1, 1, pixelH - 3);
      }
    }

    g.fillStyle = '#488f56';
    g.fillRect(3, 1, pixelW - 6, 2);
    g.fillStyle = '#7be07b';
    for (let mx = 4; mx < pixelW - 8; mx += 11) {
      g.fillRect(mx, 1, Math.min(6, pixelW - 5 - mx), 1);
    }
    for (let x = 6; x < pixelW - 6; x += 9) {
      g.fillStyle = x % 2 === 0 ? '#5ef6ff' : '#c77dff';
      g.fillRect(x, 0, 2, 1);
    }

    return c;
  }

  // ============================================================================
  // STAGE 3 ENEMIES: SPORE SKITTERER & GLOOM CAP
  // ============================================================================
  class SporeSkitterer {
    constructor(x, y, minX, maxX, audio) {
      this.x = x;
      this.y = y;
      this.minX = minX;
      this.maxX = maxX;
      this.audio = audio;

      this.w = 46;
      this.h = 32;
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
      this.knockTimer = 0.18;
      this.charging = false;
      this.vx = knockDir * 200;
      game.triggerHitstop(0.03);
      game.addShake(4, 0.1);
      game.spawnParticles(this.x, this.y - 16, '#5ef6ff', 10);
      game.spawnParticles(this.x, this.y - 16, '#b56bff', 6);

      if (this.hp <= 0) {
        this.dead = true;
        this.audio.enemyDie();
        game.addShake(6, 0.16);
        game.spawnParticles(this.x, this.y - 16, '#5ef6ff', 18);
        game.spawnParticles(this.x, this.y - 18, '#9d4edd', 14);
        game.level.spawnDroppedPickup(this.x, this.y - 14, 'heal');
        game.enemiesDefeated++;
        game.score += 220;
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
        this.vx = this.facing * 205;
        if (this.chargeTimer <= 0) {
          this.charging = false;
          this.chargeCooldown = 1.45;
          this.vx = this.facing * 82;
        }
      } else {
        this.vx = this.facing * 82;
        if (Math.abs(dx) < 210 && dy < 52 && this.chargeCooldown <= 0) {
          this.facing = dx >= 0 ? 1 : -1;
          this.charging = true;
          this.chargeTimer = 0.55;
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
      const legStep = Math.round(Math.sin(time * (this.charging ? 26 : 13)) * 2);

      ctx.save();
      ctx.translate(sx, sy);
      if (this.facing === -1) ctx.scale(-1, 1);

      const flash = this.flashTimer > 0;

      ctx.fillStyle = 'rgba(12, 10, 20, 0.42)';
      ctx.fillRect(-20, -2, 40, 4);

      ctx.fillStyle = flash ? '#ffffff' : '#2f243b';
      [-14, -2, 10].forEach((lx, idx) => {
        const lift = idx % 2 === 0 ? legStep : -legStep;
        ctx.fillRect(lx, -7 + lift, 5, 7 - lift);
      });

      // Chitin carapace
      ctx.fillStyle = flash ? '#ffffff' : '#1b1526';
      ctx.fillRect(-19, -23, 38, 17);
      ctx.fillStyle = flash ? '#ffffff' : '#4a3863';
      ctx.fillRect(-17, -21, 34, 13);

      // Glowing mushroom cap
      ctx.fillStyle = flash ? '#ffffff' : '#5a189a';
      ctx.fillRect(-16, -30, 32, 8);
      ctx.fillStyle = flash ? '#ffffff' : '#9d4edd';
      ctx.fillRect(-13, -32, 26, 4);

      if (!flash) {
        ctx.fillStyle = '#5ef6ff';
        ctx.fillRect(-10, -29, 4, 3);
        ctx.fillRect(0, -31, 4, 3);
        ctx.fillRect(9, -28, 3, 3);
      }

      // Glowing eyes
      ctx.fillStyle = flash ? '#ffffff' : (this.charging ? '#ff595e' : '#ffba08');
      ctx.fillRect(11, -17, 6, 4);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(14, -16, 2, 2);

      ctx.restore();
    }
  }

  class GloomCap {
    constructor(x, y, patrolSpan, audio) {
      this.anchorX = x;
      this.anchorY = y;
      this.x = x;
      this.y = y;
      this.patrolSpan = patrolSpan;
      this.audio = audio;

      this.w = 36;
      this.h = 42;
      this.maxHp = 3;
      this.hp = 3;
      this.dead = false;
      this.flashTimer = 0;
      this.knockVx = 0;
      this.knockTimer = 0;
      this.phase = Math.random() * Math.PI * 2;
      this.fireTimer = 1.4 + Math.random() * 0.8;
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
      game.spawnParticles(this.x, this.y, '#b56bff', 12);

      if (this.hp <= 0) {
        this.dead = true;
        this.audio.enemyDie();
        game.addShake(6, 0.16);
        game.spawnParticles(this.x, this.y, '#5ef6ff', 18);
        game.spawnParticles(this.x, this.y, '#b56bff', 14);
        game.level.spawnDroppedPickup(this.x, this.y, 'shard');
        game.enemiesDefeated++;
        game.score += 260;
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

      this.phase += dt * 2.3;
      this.x = this.anchorX + Math.sin(this.phase * 0.75) * this.patrolSpan;
      this.y = this.anchorY + Math.sin(this.phase * 2.0) * 16;

      const dx = player.x - this.x;
      const dy = (player.y - 32) - this.y;
      const dist = Math.hypot(dx, dy);

      if (dist < 450) {
        this.fireTimer -= dt;
        if (this.fireTimer <= 0) {
          this.fireTimer = 2.15;
          const speed = 245;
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

      const glow = ctx.createRadialGradient(sx, sy, 4, sx, sy, 52);
      glow.addColorStop(0, 'rgba(157, 78, 221, 0.36)');
      glow.addColorStop(0.5, 'rgba(94, 246, 255, 0.2)');
      glow.addColorStop(1, 'rgba(94, 246, 255, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(sx, sy, 52, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.translate(sx, sy);

      // Medusoid mushroom cap
      ctx.fillStyle = flash ? '#ffffff' : '#1b1526';
      ctx.fillRect(-17, -18, 34, 20);
      ctx.fillStyle = flash ? '#ffffff' : '#7b2cbf';
      ctx.fillRect(-15, -16, 30, 14);
      ctx.fillStyle = flash ? '#ffffff' : '#c77dff';
      ctx.fillRect(-11, -19, 22, 5);

      if (!flash) {
        ctx.fillStyle = '#5ef6ff';
        ctx.fillRect(-9, -13, 4, 4);
        ctx.fillRect(5, -13, 4, 4);
        ctx.fillRect(-2, -16, 4, 3);
      }

      // Hanging glowing tendrils
      const sway = Math.round(Math.sin(time * 8) * 2);
      ctx.fillStyle = flash ? '#ffffff' : '#5ef6ff';
      ctx.fillRect(-10 + sway, 2, 3, 14);
      ctx.fillRect(-2 - sway, 2, 4, 18);
      ctx.fillRect(7 + sway, 2, 3, 13);

      ctx.restore();
    }
  }

  // ============================================================================
  // STAGE 3 LEVEL: BIOLUMINESCENT MUSHROOM CAVES
  // ============================================================================
  class MushroomCavesLevel {
    constructor(assets, audio, chestSprites) {
      this.assets = assets;
      this.audio = audio;
      this.name = 'MUSHROOM CAVES';
      this.width = 5150;
      this.height = LOGICAL_H;
      this.arenaStartX = 4180;
      this.arenaLocked = false;
      this.arenaCleared = false;

      this.platforms = [
        { x: -100, y: GROUND_Y, w: 5350, h: 200, isGround: true },

        // --- ACT 3A: Glowing Cavern Entrance & Fungal Bridges (x: 340..2020) ---
        { x: 340, y: 476, w: 215, h: 30, isGround: false },
        { x: 605, y: 378, w: 170, h: 30, isGround: false },
        { x: 825, y: 282, w: 135, h: 30, isGround: false },

        { x: 1060, y: 468, w: 160, h: 30, isGround: false },
        { x: 1140, y: 286, w: 245, h: 30, isGround: false },

        { x: 1450, y: 382, w: 125, h: 30, isGround: false },
        { x: 1580, y: 476, w: 170, h: 30, isGround: false },
        { x: 1675, y: 304, w: 155, h: 30, isGround: false },
        { x: 1875, y: 422, w: 145, h: 30, isGround: false },

        // --- ACT 3B: Deep Mycelium Chasm & Crystal Grotto (x: 2100..4120) ---
        { x: 2100, y: 476, w: 195, h: 30, isGround: false },
        { x: 2345, y: 380, w: 165, h: 30, isGround: false },
        { x: 2560, y: 282, w: 235, h: 30, isGround: false },
        { x: 2600, y: 476, w: 155, h: 30, isGround: false },

        { x: 2865, y: 382, w: 160, h: 30, isGround: false },
        { x: 3080, y: 476, w: 185, h: 30, isGround: false },
        { x: 3110, y: 284, w: 145, h: 30, isGround: false },
        { x: 3325, y: 378, w: 195, h: 30, isGround: false },

        { x: 3585, y: 476, w: 170, h: 30, isGround: false },
        { x: 3805, y: 380, w: 160, h: 30, isGround: false },
        { x: 4000, y: 468, w: 120, h: 30, isGround: false },

        // --- BOSS SANCTUARY: Myconid Stalker Grove (x: 4180..5150) ---
        { x: 4300, y: 468, w: 185, h: 30, isGround: false },
        { x: 4570, y: 370, w: 160, h: 30, isGround: false },
        { x: 4820, y: 468, w: 185, h: 30, isGround: false }
      ];

      this.hazards = [
        { x: 965, y: GROUND_Y - 34, w: 86, h: 34 },
        { x: 1740, y: GROUND_Y - 34, w: 86, h: 34 },
        { x: 2450, y: GROUND_Y - 34, w: 94, h: 34 },
        { x: 3130, y: GROUND_Y - 34, w: 94, h: 34 },
        { x: 3840, y: GROUND_Y - 34, w: 90, h: 34 }
      ];

      this.flameVents = [
        { x: 690, y: GROUND_Y, w: 46, cycle: 4.0, timer: 0.0 },
        { x: 1280, y: GROUND_Y, w: 46, cycle: 4.0, timer: 1.3 },
        { x: 1900, y: GROUND_Y, w: 46, cycle: 4.0, timer: 2.6 },
        { x: 2245, y: GROUND_Y, w: 46, cycle: 4.0, timer: 0.6 },
        { x: 2910, y: GROUND_Y, w: 46, cycle: 4.0, timer: 1.9 },
        { x: 3450, y: GROUND_Y, w: 46, cycle: 4.0, timer: 3.2 },
        { x: 4030, y: GROUND_Y, w: 46, cycle: 4.0, timer: 1.0 }
      ];

      this.crawlers = [
        new SporeSkitterer(530, GROUND_Y, 370, 900, audio),
        new SporeSkitterer(1260, 286, 1150, 1375, audio),
        new SporeSkitterer(1440, GROUND_Y, 1120, 1680, audio),
        new SporeSkitterer(2195, GROUND_Y, 2010, 2400, audio),
        new SporeSkitterer(2675, 282, 2570, 2785, audio),
        new SporeSkitterer(2785, GROUND_Y, 2580, 3070, audio),
        new SporeSkitterer(3510, GROUND_Y, 3260, 3780, audio)
      ];

      this.wisps = [
        new GloomCap(770, 232, 46, audio),
        new GloomCap(1560, 242, 50, audio),
        new GloomCap(1950, 305, 42, audio),
        new GloomCap(2500, 222, 48, audio),
        new GloomCap(3195, 226, 54, audio),
        new GloomCap(3880, 286, 46, audio)
      ];

      this.pickups = [
        this.makePickup(445, 452, 'shard'),
        this.makePickup(892, 256, 'heal'),
        this.makePickup(1140, 442, 'shard'),
        this.makePickup(1262, 258, 'surge'),
        this.makePickup(1512, 354, 'shard'),
        this.makePickup(1752, 278, 'heal'),
        this.makePickup(1945, 394, 'surge'),

        this.makePickup(2425, 354, 'shard'),
        this.makePickup(2675, 256, 'heal'),
        this.makePickup(3182, 258, 'surge'),
        this.makePickup(3420, 352, 'shard'),
        this.makePickup(3885, 354, 'heal'),
        this.makePickup(4060, 442, 'shard'),

        this.makePickup(4392, 442, 'shard'),
        this.makePickup(4650, 344, 'heal'),
        this.makePickup(4912, 442, 'shard')
      ];

      this.midgroundProps = [
        { x: 360, type: 'bigBlue', h: 126 },
        { x: 890, type: 'bigPurple', h: 122 },
        { x: 1410, type: 'crates', h: 64 },
        { x: 1920, type: 'bigBlue', h: 130 },
        { x: 2420, type: 'bigPurple', h: 124 },
        { x: 2920, type: 'crates', h: 64 }
      ];

      this.chest = { x: 4980, y: GROUND_Y - 56, w: 68, h: 56, opened: false };

      this.groundTile = createCaveGroundTile();
      this.platformSpriteCache = new Map();
      this.chestSprites = chestSprites;

      this.propRegions = null;
      this.buildPropRegions();
    }

    makePickup(x, y, type, dropped = false) {
      return {
        x,
        y,
        baseY: y,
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
        this.platformSpriteCache.set(key, createCavePlatformSprite(w, h));
      }
      return this.platformSpriteCache.get(key);
    }

    getVentState(v) {
      if (v.timer < 2.1) return 'DORMANT';
      if (v.timer < 2.95) return 'TELEGRAPH';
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
          game.spawnParticles(v.x, v.y - 12, '#5ef6ff', 10);
          game.spawnParticles(v.x, v.y - 16, '#c77dff', 8);
        }

        if (nextState === 'ERUPTING') {
          const sporeBox = { x: v.x - 16, y: v.y - 116, w: 32, h: 116 };
          if (rectsOverlap(sporeBox, player.getBounds())) {
            player.takeDamage(1, player.x < v.x ? -1 : 1, game, 'flame');
          }
        }
      }

      for (const c of this.crawlers) {
        c.update(dt, player, game);
      }
      for (const w of this.wisps) {
        w.update(dt, player, game);
      }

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
          game.score += 120;
          if (p.type === 'heal') {
            const healed = Math.min(player.maxHp - player.hp, 4);
            player.hp = Math.min(player.maxHp, player.hp + 4);
            this.audio.pickupHeal();
            game.spawnParticles(p.x, p.y, '#ff595e', 16);
            game.spawnParticles(p.x, p.y, '#ffd166', 8);
            game.spawnFloatingText(p.x, p.y - 18, healed > 0 ? `+${healed} HP` : 'MAX HP', '#ff758f');
          } else if (p.type === 'shard') {
            player.shieldOverloadTimer = 0;
            player.shieldCharge = Math.min(player.maxShield, player.shieldCharge + 40);
            this.audio.pickupShard();
            game.spawnParticles(p.x, p.y, '#5ef6ff', 16);
            game.spawnParticles(p.x, p.y, '#ffffff', 8);
            game.spawnFloatingText(p.x, p.y - 18, '+40% SHIELD', '#6cf7ff');
          } else if (p.type === 'surge') {
            player.bladeSurgeTimer = 12.0;
            this.audio.pickupSurge();
            game.addShake(4, 0.14);
            game.spawnParticles(p.x, p.y, '#ffd166', 20);
            game.spawnParticles(p.x, p.y, '#5ef6ff', 12);
            game.spawnFloatingText(p.x, p.y - 20, 'BLADE SURGE!', '#ffd166');
          }
        }
      }
    }

    extractConnectedProp(imgData, W, H, normX, normY, fallback) {
      const startX = Math.max(0, Math.min(W - 1, Math.round(W * normX)));
      const startY = Math.max(0, Math.min(H - 1, Math.round(H * normY)));

      const isOpaque = (x, y) =>
        x >= 0 && x < W && y >= 0 && y < H && imgData[(y * W + x) * 4 + 3] > 25;

      let seedX = -1, seedY = -1;
      for (let rad = 0; rad <= 36 && seedX === -1; rad += 2) {
        for (let dy = -rad; dy <= rad && seedX === -1; dy += 2) {
          for (let dx = -rad; dx <= rad; dx += 2) {
            if (isOpaque(startX + dx, startY + dy)) {
              seedX = startX + dx;
              seedY = startY + dy;
              break;
            }
          }
        }
      }
      if (seedX === -1) return fallback;

      const visited = new Uint8Array(W * H);
      const queue = [[seedX, seedY]];
      visited[seedY * W + seedX] = 1;

      let minX = seedX, maxX = seedX, minY = seedY, maxY = seedY, count = 0;
      const maxPixels = Math.floor(W * H * 0.25);

      while (queue.length > 0 && count < maxPixels) {
        const [cx, cy] = queue.shift();
        count++;
        if (cx < minX) minX = cx;
        if (cx > maxX) maxX = cx;
        if (cy < minY) minY = cy;
        if (cy > maxY) maxY = cy;

        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            if (dx === 0 && dy === 0) continue;
            const nx = cx + dx, ny = cy + dy;
            if (nx >= 0 && nx < W && ny >= 0 && ny < H) {
              const idx = ny * W + nx;
              if (!visited[idx] && isOpaque(nx, ny)) {
                visited[idx] = 1;
                queue.push([nx, ny]);
              }
            }
          }
        }
      }

      if (count < 40) return fallback;
      return { sx: minX, sy: minY, sw: maxX - minX + 1, sh: maxY - minY + 1 };
    }

    buildPropRegions() {
      const sheet = this.assets.get('cavesProps');
      if (!sheet) return;
      const W = sheet.width;
      const H = sheet.height;

      const fallbacks = {
        bigBlue: { sx: W * 0.495, sy: H * 0.04, sw: W * 0.095, sh: H * 0.43 },
        bigPurple: { sx: W * 0.59, sy: H * 0.14, sw: W * 0.085, sh: H * 0.34 },
        crates: { sx: W * 0.755, sy: H * 0.28, sw: W * 0.115, sh: H * 0.22 },
        spikes: { sx: W * 0.678, sy: H * 0.55, sw: W * 0.045, sh: H * 0.12 }
      };

      const off = document.createElement('canvas');
      off.width = W; off.height = H;
      const octx = off.getContext('2d');
      octx.drawImage(sheet, 0, 0);

      let imgData = null;
      try {
        imgData = octx.getImageData(0, 0, W, H).data;
      } catch (e) {
        imgData = null;
      }

      if (!imgData) {
        this.propRegions = fallbacks;
        return;
      }

      this.propRegions = {
        bigBlue: this.extractConnectedProp(imgData, W, H, 0.545, 0.24, fallbacks.bigBlue),
        bigPurple: this.extractConnectedProp(imgData, W, H, 0.632, 0.31, fallbacks.bigPurple),
        crates: this.extractConnectedProp(imgData, W, H, 0.812, 0.39, fallbacks.crates),
        spikes: this.extractConnectedProp(imgData, W, H, 0.70, 0.61, fallbacks.spikes)
      };
    }

    drawPropGrounded(ctx, name, centerX, bottomY, targetH) {
      const sheet = this.assets.get('cavesProps');
      if (!sheet || !this.propRegions || !this.propRegions[name]) return false;
      const r = this.propRegions[name];
      const scale = targetH / r.sh;
      const dw = Math.round(r.sw * scale);
      const dh = Math.round(targetH);
      ctx.drawImage(
        sheet,
        r.sx, r.sy, r.sw, r.sh,
        Math.round(centerX - dw * 0.5),
        Math.round(bottomY - dh),
        dw, dh
      );
      return true;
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
      const sky = this.assets.get('cavesSky');
      if (sky) {
        this.drawTiledLayer(ctx, sky, cameraX, 0.05, 0, LOGICAL_H, 1);
      } else {
        const grad = ctx.createLinearGradient(0, 0, 0, LOGICAL_H);
        grad.addColorStop(0, '#0d0c1d');
        grad.addColorStop(0.55, '#192a3e');
        grad.addColorStop(1, '#264653');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
      }

      const farMid = this.assets.get('cavesFarMidground');
      if (farMid) {
        this.drawTiledLayer(ctx, farMid, cameraX, 0.16, 0, LOGICAL_H, 0.9);
      }

      const mid = this.assets.get('cavesMidground');
      if (mid) {
        this.drawTiledLayer(ctx, mid, cameraX, 0.34, 0, LOGICAL_H, 0.95);
      }

      ctx.save();
      ctx.globalAlpha = 0.94;
      const midScroll = Math.round(cameraX * 0.34);
      for (const p of this.midgroundProps) {
        const screenX = p.x - midScroll;
        if (screenX > -160 && screenX < LOGICAL_W + 160) {
          this.drawPropGrounded(ctx, p.type, screenX, GROUND_Y + 4, p.h);
        }
      }
      ctx.restore();
    }

    drawSporeVent(ctx, v, time) {
      const state = this.getVentState(v);
      const vx = Math.round(v.x);
      const vy = Math.round(v.y);

      ctx.fillStyle = '#181224';
      ctx.fillRect(vx - 24, vy - 8, 48, 10);
      ctx.fillStyle = '#4c3863';
      ctx.fillRect(vx - 22, vy - 7, 44, 7);
      ctx.fillStyle = '#7b2cbf';
      ctx.fillRect(vx - 22, vy - 7, 44, 2);

      ctx.fillStyle = '#0f0b17';
      ctx.fillRect(vx - 16, vy - 5, 32, 4);

      if (state === 'DORMANT') {
        ctx.fillStyle = 'rgba(94, 246, 255, 0.45)';
        ctx.fillRect(vx - 14, vy - 4, 28, 2);
      } else if (state === 'TELEGRAPH') {
        const blink = Math.floor(time * 20) % 2 === 0;
        ctx.fillStyle = blink ? '#5ef6ff' : '#c77dff';
        ctx.fillRect(vx - 16, vy - 5, 32, 4);

        for (let i = 0; i < 5; i++) {
          const p = (time * 3.2 + i * 0.2) % 1;
          const sx = vx - 13 + ((i * 8) % 27);
          const sy = vy - 10 - Math.round(p * 38);
          ctx.fillStyle = i % 2 === 0 ? '#5ef6ff' : '#e0aaff';
          ctx.fillRect(sx, sy, 3, 3);
        }
      } else {
        const flicker = Math.round(Math.sin(time * 32) * 8);
        const h = 116 + flicker;
        const glow = ctx.createRadialGradient(vx, vy - 56, 6, vx, vy - 56, 78);
        glow.addColorStop(0, 'rgba(94, 246, 255, 0.36)');
        glow.addColorStop(0.55, 'rgba(157, 78, 221, 0.25)');
        glow.addColorStop(1, 'rgba(94, 246, 255, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(vx, vy - 56, 78, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#7b2cbf';
        ctx.fillRect(vx - 16, vy - h, 32, h - 6);
        ctx.fillRect(vx - 11, vy - h - 10, 22, 10);

        ctx.fillStyle = '#26b5d4';
        ctx.fillRect(vx - 11, vy - Math.round(h * 0.85), 22, Math.round(h * 0.85) - 6);
        ctx.fillRect(vx - 6, vy - Math.round(h * 0.94), 12, 12);

        ctx.fillStyle = '#9cfaff';
        ctx.fillRect(vx - 5, vy - Math.round(h * 0.65), 10, Math.round(h * 0.65) - 6);
      }
    }

    drawPickups(ctx, time) {
      for (const p of this.pickups) {
        if (p.collected) continue;
        if (p.life !== null && p.life < 2.5 && Math.floor(p.life * 14) % 2 === 0) continue;

        const px = Math.round(p.x);
        const py = Math.round(p.y);

        if (p.type === 'heal') {
          const glow = ctx.createRadialGradient(px, py, 2, px, py, 24);
          glow.addColorStop(0, 'rgba(255, 89, 94, 0.5)');
          glow.addColorStop(1, 'rgba(255, 89, 94, 0)');
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(px, py, 24, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#241b15';
          ctx.fillRect(px - 8, py - 8, 16, 16);
          ctx.fillStyle = '#b81d33';
          ctx.fillRect(px - 7, py - 7, 14, 14);
          ctx.fillStyle = '#ff595e';
          ctx.fillRect(px - 6, py - 6, 12, 11);
          ctx.fillStyle = '#ffd166';
          ctx.fillRect(px - 4, py - 9, 8, 2);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(px - 4, py - 4, 3, 3);
        } else if (p.type === 'shard') {
          const glow = ctx.createRadialGradient(px, py, 2, px, py, 24);
          glow.addColorStop(0, 'rgba(94, 246, 255, 0.52)');
          glow.addColorStop(1, 'rgba(94, 246, 255, 0)');
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(px, py, 24, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#14242b';
          ctx.fillRect(px - 4, py - 10, 8, 20);
          ctx.fillRect(px - 7, py - 6, 14, 12);

          ctx.fillStyle = '#1b8ca8';
          ctx.fillRect(px - 6, py - 5, 12, 10);
          ctx.fillStyle = '#5ef6ff';
          ctx.fillRect(px - 3, py - 9, 6, 18);
          ctx.fillRect(px - 5, py - 5, 10, 10);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(px - 2, py - 6, 2, 7);
        } else if (p.type === 'surge') {
          const pulse = 26 + Math.sin(time * 9) * 4;
          const glow = ctx.createRadialGradient(px, py, 3, px, py, pulse);
          glow.addColorStop(0, 'rgba(255, 209, 102, 0.65)');
          glow.addColorStop(0.6, 'rgba(94, 246, 255, 0.25)');
          glow.addColorStop(1, 'rgba(255, 209, 102, 0)');
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(px, py, pulse, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#241b15';
          ctx.fillRect(px - 10, py - 10, 20, 20);
          ctx.fillStyle = '#cfa75e';
          ctx.fillRect(px - 9, py - 4, 18, 8);
          ctx.fillStyle = '#ffd166';
          ctx.fillRect(px - 3, py - 11, 6, 22);
          ctx.fillRect(px - 8, py - 3, 16, 6);
          ctx.fillStyle = '#5ef6ff';
          ctx.fillRect(px - 2, py - 8, 4, 14);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(px - 1, py - 6, 2, 10);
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

      for (const h of this.hazards) {
        if (!this.drawPropGrounded(ctx, 'spikes', h.x + h.w * 0.5, GROUND_Y + 2, 42)) {
          ctx.fillStyle = '#5ef6ff';
          ctx.fillRect(h.x, h.y, h.w, h.h);
        }
      }

      for (const v of this.flameVents) {
        this.drawSporeVent(ctx, v, time);
      }

      this.drawPickups(ctx, time);

      const cx = this.chest.x;
      const cy = GROUND_Y - this.chest.h;
      ctx.fillStyle = 'rgba(12, 10, 20, 0.42)';
      ctx.fillRect(cx + 4, GROUND_Y - 2, this.chest.w - 8, 4);

      const chestImg = this.chest.opened ? this.chestSprites.open : this.chestSprites.closed;
      ctx.drawImage(chestImg, cx, cy, this.chest.w, this.chest.h);

      if (this.arenaCleared && !this.chest.opened) {
        for (let i = 0; i < 4; i++) {
          const phase = (time * 1.4 + i * 0.25) % 1;
          const gx = cx + 12 + ((i * 15) % (this.chest.w - 24));
          const gy = cy + 6 - Math.round(phase * 28);
          ctx.fillStyle = phase < 0.7 ? '#5ef6ff' : '#e0aaff';
          ctx.fillRect(gx, gy, 3, 3);
        }
      }

      if (this.arenaLocked && !this.arenaCleared) {
        const bx = this.arenaStartX;
        const pulse = 0.45 + Math.sin(time * 7) * 0.12;
        const beamGrad = ctx.createLinearGradient(0, GROUND_Y - 340, 0, GROUND_Y);
        beamGrad.addColorStop(0, 'rgba(157, 78, 221, 0)');
        beamGrad.addColorStop(0.25, `rgba(157, 78, 221, ${pulse})`);
        beamGrad.addColorStop(1, `rgba(94, 246, 255, ${pulse + 0.15})`);
        ctx.fillStyle = beamGrad;
        ctx.fillRect(bx - 7, GROUND_Y - 340, 14, 340);

        const coreGrad = ctx.createLinearGradient(0, GROUND_Y - 340, 0, GROUND_Y);
        coreGrad.addColorStop(0, 'rgba(224, 170, 255, 0)');
        coreGrad.addColorStop(0.3, 'rgba(224, 170, 255, 0.85)');
        coreGrad.addColorStop(1, 'rgba(210, 255, 255, 0.95)');
        ctx.fillStyle = coreGrad;
        ctx.fillRect(bx - 2, GROUND_Y - 340, 4, 340);
      }

      ctx.restore();

      // Upper ceiling & cavern framing foreground overlay
      const fg = this.assets.get('cavesForeground');
      if (fg) {
        this.drawTiledLayer(ctx, fg, cameraX, 1.05, 0, LOGICAL_H, 0.92);
      }
    }
  }

  // ============================================================================
  // BOSS 3: MYCONID STALKER (WITH SPORE OVERDRIVE AT <= 50% HP)
  // ============================================================================
  class MyconidStalker {
    constructor(assets, audio, SpriteAnimator) {
      this.audio = audio;
      this.primaryAnimator = new SpriteAnimator(assets.get('myconidStalkerSheet'), 4, 4, [4, 4, 4, 3]);
      this.enragedAnimator = new SpriteAnimator(assets.get('myconidStalkerOverdriveSheet'), 4, 4, [4, 4, 4, 3]);
      this.animator = this.primaryAnimator;
      this.reset();
    }

    reset() {
      this.animator = this.primaryAnimator;
      this.x = 4810;
      this.y = GROUND_Y;
      this.w = 96;
      this.h = 136;
      this.vx = 0;
      this.facing = -1;
      this.maxHp = 26;
      this.hp = 26;
      this.displayHp = 26;
      this.active = false;
      this.defeated = false;
      this.enraged = false;
      this.flashTimer = 0;
      this.state = 'DORMANT';
      this.stateTimer = 0;
      this.slamExecuted = false;
      this.shockwaves = [];
      this.boulders = [];
    }

    getBounds() {
      return { x: this.x - this.w * 0.5, y: this.y - this.h, w: this.w, h: this.h };
    }

    spawnSporeDrop(player, level) {
      const minArenaX = level.arenaStartX + 90;
      const maxArenaX = level.width - 90;
      const clampedPlayerX = Math.max(minArenaX, Math.min(maxArenaX, player.x));

      const dropXs = [
        clampedPlayerX,
        level.arenaStartX + 170 + Math.round(Math.random() * 160),
        level.width - 210 - Math.round(Math.random() * 160)
      ];

      dropXs.forEach((bx, idx) => {
        this.boulders.push({
          x: Math.round(bx - 15),
          y: 26,
          w: 30,
          h: 30,
          vy: 0,
          telegraphTimer: 0.3 + idx * 0.15
        });
      });
    }

    takeDamage(amount, game) {
      if (this.defeated || !this.active) return;
      this.hp = Math.max(0, this.hp - amount);
      this.flashTimer = 0.12;
      this.audio.hitStone();
      game.triggerHitstop(0.04);
      game.addShake(5, 0.12);
      game.spawnParticles(this.x, this.y - 70, this.enraged ? '#c77dff' : '#5ef6ff', 12);

      if (this.hp <= 0) {
        this.defeated = true;
        this.state = 'DEFEATED';
        this.vx = 0;
        this.shockwaves = [];
        this.boulders = [];
        this.animator.setState(3, { fps: 5, loop: false, reset: true });
        this.audio.bossSlam();
        game.addShake(15, 0.48);
        game.spawnParticles(this.x, this.y - 55, '#9d4edd', 26);
        game.spawnParticles(this.x, this.y - 60, '#5ef6ff', 22);
        game.score += 2500;
        return;
      }

      if (!this.enraged && this.hp <= Math.ceil(this.maxHp * 0.5)) {
        this.enraged = true;
        if (this.enragedAnimator && this.enragedAnimator.frames.length) {
          this.animator = this.enragedAnimator;
        }
        this.enterState('ENRAGE', 0.95);
        this.audio.bossEnrage();
        game.addShake(16, 0.5);
        game.spawnParticles(this.x, this.y - 70, '#c77dff', 24);
        game.spawnParticles(this.x, this.y - 70, '#5ef6ff', 18);
        game.spawnFloatingText(this.x, this.y - 148, 'SPORE OVERDRIVE!', '#c77dff');
      }
    }

    update(dt, player, level, game) {
      if (this.flashTimer > 0) this.flashTimer -= dt;
      if (this.displayHp > this.hp) {
        this.displayHp = Math.max(this.hp, this.displayHp - dt * 10);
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
          if (Math.random() < 0.35) {
            game.spawnParticles(b.x + 15, 22, '#c77dff', 1);
          }
          continue;
        }

        b.vy = Math.min(780, b.vy + 1180 * dt);
        b.y += b.vy * dt;

        if (rectsOverlap(b, player.getBounds())) {
          player.takeDamage(1, player.x < b.x + b.w * 0.5 ? -1 : 1, game, 'boss');
          game.spawnParticles(b.x + 15, b.y + 15, '#c77dff', 14);
          this.boulders.splice(i, 1);
          continue;
        }

        if (b.y + b.h >= GROUND_Y) {
          this.audio.hitStone();
          game.addShake(4, 0.1);
          game.spawnParticles(b.x + 15, GROUND_Y - 4, '#9d4edd', 14);
          game.spawnParticles(b.x + 15, GROUND_Y - 6, '#5ef6ff', 8);
          this.boulders.splice(i, 1);
        }
      }

      if (this.defeated) {
        this.animator.update(dt);
        return;
      }

      if (!this.active) {
        if (player.x >= level.arenaStartX + 70) {
          this.active = true;
          level.arenaLocked = true;
          this.state = 'IDLE';
          this.stateTimer = 0.72;
          this.audio.bossSlam();
          game.addShake(9, 0.26);
        } else {
          this.animator.setState(0, { fps: 5, loop: true });
          this.animator.update(dt);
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
          this.animator.setState(2, { fps: 4, loop: false });
          if (this.stateTimer <= 0) {
            this.slamExecuted = false;
            this.enterState('SLAM', 0.48);
          }
          break;
        case 'IDLE':
          this.vx = 0;
          this.facing = distX >= 0 ? 1 : -1;
          this.animator.setState(0, { fps: this.enraged ? 8 : 6, loop: true });
          if (this.stateTimer <= 0) {
            const meleeRange = this.enraged ? 195 : 180;
            const teleDur = this.enraged ? 0.5 : 0.65;
            const marchDur = this.enraged ? 1.1 : 1.4;
            this.enterState(absDist < meleeRange ? 'TELEGRAPH' : 'MARCH', absDist < meleeRange ? teleDur : marchDur);
          }
          break;
        case 'MARCH':
          this.facing = distX >= 0 ? 1 : -1;
          this.vx = this.facing * (this.enraged ? 210 : 148);
          this.animator.setState(1, { fps: this.enraged ? 10 : 8, loop: true });
          if (absDist < (this.enraged ? 175 : 160) || this.stateTimer <= 0) {
            this.enterState('TELEGRAPH', this.enraged ? 0.5 : 0.62);
          }
          break;
        case 'TELEGRAPH':
          this.vx = 0;
          this.facing = distX >= 0 ? 1 : -1;
          this.animator.setState(2, { fps: this.enraged ? 6 : 5, loop: false });
          if (this.stateTimer <= 0) {
            this.slamExecuted = false;
            this.enterState('SLAM', this.enraged ? 0.46 : 0.52);
          }
          break;
        case 'SLAM':
          this.vx = 0;
          if (!this.slamExecuted) {
            this.slamExecuted = true;
            this.animator.setState(2, { fps: 8, loop: false, reset: true });
            this.animator.frameIndex = 2;
            this.audio.bossSlam();
            game.addShake(this.enraged ? 16 : 13, 0.34);
            game.spawnParticles(this.x + this.facing * 68, this.y - 8, '#5ef6ff', 16);
            game.spawnParticles(this.x + this.facing * 68, this.y - 12, '#c77dff', 14);

            const slamBox = {
              x: this.facing === 1 ? this.x + 15 : this.x - 140,
              y: this.y - 98,
              w: 125,
              h: 98
            };
            if (rectsOverlap(slamBox, player.getBounds())) {
              player.takeDamage(2, this.facing, game, 'boss');
            }

            if (this.enraged) {
              [-1, 1].forEach((dir) => {
                this.shockwaves.push({
                  x: this.x + dir * 58 - 20,
                  y: this.y - 38,
                  w: 40,
                  h: 38,
                  vx: dir * 490,
                  life: 1.45,
                  enraged: true
                });
              });
              this.spawnSporeDrop(player, level);
            } else {
              this.shockwaves.push({
                x: this.x + this.facing * 62 - 20,
                y: this.y - 36,
                w: 40,
                h: 36,
                vx: this.facing * 410,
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
          this.animator.setState(0, { fps: 5, loop: true });
          if (this.stateTimer <= 0) {
            this.enterState('IDLE', this.enraged ? 0.26 : 0.42);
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
          game.spawnFloatingText(this.x, this.y - 114, `-${dmg}`, '#ffd166');
        }
        player.addShieldCharge(25);
      }

      if (!this.defeated && rectsOverlap(this.getBounds(), player.getBounds())) {
        player.takeDamage(1, player.x < this.x ? -1 : 1, game, 'boss');
      }

      this.animator.update(dt);
    }

    enterState(next, duration) {
      this.state = next;
      this.stateTimer = duration;
      this.animator.setState(
        next === 'MARCH' ? 1 : (next === 'TELEGRAPH' || next === 'SLAM' || next === 'ENRAGE') ? 2 : 0,
        {
          fps: next === 'MARCH' ? (this.enraged ? 10 : 8) : 6,
          loop: next !== 'TELEGRAPH' && next !== 'SLAM' && next !== 'ENRAGE',
          reset: true
        }
      );
    }

    draw(ctx, cameraX, time) {
      const sx = this.x - cameraX;
      const sy = this.y;

      if (this.enraged && !this.defeated) {
        const corePulse = 0.28 + Math.sin(time * 14) * 0.1;
        const rageGlow = ctx.createRadialGradient(sx, sy - 70, 12, sx, sy - 70, 98);
        rageGlow.addColorStop(0, `rgba(199, 125, 255, ${corePulse + 0.18})`);
        rageGlow.addColorStop(0.6, `rgba(94, 246, 255, ${corePulse})`);
        rageGlow.addColorStop(1, 'rgba(157, 78, 221, 0)');
        ctx.fillStyle = rageGlow;
        ctx.beginPath();
        ctx.arc(sx, sy - 70, 98, 0, Math.PI * 2);
        ctx.fill();
      }

      if (this.state === 'TELEGRAPH' || this.state === 'ENRAGE') {
        const pulse = 0.45 + Math.sin(time * 24) * 0.25;
        ctx.fillStyle = this.enraged
          ? `rgba(199, 125, 255, ${pulse})`
          : `rgba(94, 246, 255, ${pulse})`;
        ctx.beginPath();
        ctx.arc(sx, sy - 78, this.state === 'ENRAGE' ? 88 : 72, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!this.animator.draw(ctx, sx, sy, 0.56, this.facing === 1, this.flashTimer > 0)) {
        ctx.fillStyle = this.flashTimer > 0 ? '#ffffff' : '#5a4332';
        ctx.fillRect(sx - 48, sy - 136, 96, 136);
      }

      for (const sw of this.shockwaves) {
        const wx = Math.round(sw.x - cameraX);
        if (sw.enraged) {
          ctx.fillStyle = '#7b2cbf';
          ctx.fillRect(wx, sw.y, sw.w, sw.h);
          ctx.fillStyle = '#c77dff';
          ctx.fillRect(wx + 5, sw.y + 4, sw.w - 10, sw.h - 8);
          ctx.fillStyle = '#5ef6ff';
          ctx.fillRect(wx + 10, sw.y + 8, sw.w - 20, sw.h - 14);
        } else {
          ctx.fillStyle = '#1b8ca8';
          ctx.fillRect(wx, sw.y, sw.w, sw.h);
          ctx.fillStyle = '#9cfaff';
          ctx.fillRect(wx + 6, sw.y + 4, sw.w - 12, sw.h - 10);
        }
      }

      for (const b of this.boulders) {
        const bx = Math.round(b.x - cameraX);
        const by = Math.round(b.y);
        if (b.telegraphTimer > 0) {
          const blink = Math.floor(time * 24) % 2 === 0;
          ctx.fillStyle = blink ? '#c77dff' : '#5ef6ff';
          ctx.fillRect(bx + 6, 8, b.w - 12, 6);
          ctx.fillRect(bx + 12, 14, 6, 6);
          continue;
        }

        // Falling bioluminescent spore cluster / crystal
        ctx.fillStyle = '#1b1526';
        ctx.fillRect(bx + 4, by, b.w - 8, b.h);
        ctx.fillRect(bx, by + 4, b.w, b.h - 8);

        ctx.fillStyle = '#7b2cbf';
        ctx.fillRect(bx + 5, by + 2, b.w - 10, b.h - 4);
        ctx.fillRect(bx + 2, by + 5, b.w - 4, b.h - 10);

        ctx.fillStyle = '#5ef6ff';
        ctx.fillRect(bx + 9, by + 9, 12, 12);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(bx + 12, by + 12, 6, 6);
      }
    }
  }

  window.Stage3 = {
    CAVES_SEQUENCE,
    MushroomCavesLevel,
    MyconidStalker
  };
})();