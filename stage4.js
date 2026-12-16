(() => {
  'use strict';

  const LOGICAL_W = 1280;
  const LOGICAL_H = 720;
  const GROUND_Y = 580;
  const MAX_LIVES = 5;

  function rectsOverlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  function extractTightSpriteBounds(img) {
    if (!img || !img.width || !img.height) return null;
    const w = img.width;
    const h = img.height;
    const off = document.createElement('canvas');
    off.width = w;
    off.height = h;
    const octx = off.getContext('2d');
    octx.drawImage(img, 0, 0);

    let data = null;
    try {
      data = octx.getImageData(0, 0, w, h).data;
    } catch (_) {
      return { sx: 0, sy: 0, sw: w, sh: h };
    }

    let minX = w, minY = h, maxX = -1, maxY = -1;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (data[(y * w + x) * 4 + 3] > 20) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }

    if (maxX < minX || maxY < minY) {
      return { sx: 0, sy: 0, sw: w, sh: h };
    }
    return {
      sx: minX,
      sy: minY,
      sw: maxX - minX + 1,
      sh: maxY - minY + 1
    };
  }

  function createForestGroundTile() {
    const pw = 64, ph = 48;
    const c = document.createElement('canvas');
    c.width = pw;
    c.height = ph;
    const g = c.getContext('2d');

    g.fillStyle = '#241913';
    g.fillRect(0, 0, pw, ph);

    const rows = [
      { y: 2, h: 10, blocks: [0, 20, 42, 64] },
      { y: 12, h: 12, blocks: [0, 14, 36, 52, 64] },
      { y: 24, h: 12, blocks: [0, 24, 44, 64] },
      { y: 36, h: 12, blocks: [0, 18, 40, 64] }
    ];

    rows.forEach((row, rIdx) => {
      for (let i = 0; i < row.blocks.length - 1; i++) {
        const x0 = row.blocks[i];
        const bw = row.blocks[i + 1] - x0;
        const tone = (rIdx + i) % 3;
        const base = rIdx === 0
          ? (tone === 0 ? '#7d5636' : tone === 1 ? '#6e4a2e' : '#8a603e')
          : (tone === 0 ? '#4d3524' : tone === 1 ? '#3f2a1c' : '#593e2b');
        const hi = rIdx === 0 ? '#b88652' : '#6e4e35';
        const sh = rIdx === 0 ? '#472f1d' : '#291b12';

        g.fillStyle = base;
        g.fillRect(x0 + 1, row.y + 1, bw - 2, row.h - 2);
        g.fillStyle = hi;
        g.fillRect(x0 + 1, row.y + 1, bw - 2, 1);
        g.fillStyle = sh;
        g.fillRect(x0 + 1, row.y + row.h - 2, bw - 2, 1);
        g.fillStyle = '#1b120d';
        g.fillRect(x0, row.y, bw, 1);
        g.fillRect(x0, row.y, 1, row.h);
      }
    });

    g.fillStyle = '#1b120d';
    g.fillRect(0, 0, pw, 1);
    g.fillStyle = '#5a8f3d';
    g.fillRect(0, 1, pw, 3);
    g.fillStyle = '#8cc64e';
    g.fillRect(0, 1, pw, 1);
    g.fillStyle = '#ffd166';
    for (let gx = 4; gx < pw; gx += 16) {
      g.fillRect(gx, 1, 3, 1);
    }
    g.fillStyle = '#3b6327';
    for (let mx = 2; mx < pw - 2; mx += 5) {
      g.fillRect(mx, 4, 2, 1 + (mx % 3));
    }

    return c;
  }

  function createForestLedgeSprite(logicalW, logicalH) {
    const pixelW = Math.max(24, Math.round(logicalW / 3));
    const pixelH = Math.max(8, Math.round(logicalH / 3));
    const c = document.createElement('canvas');
    c.width = pixelW;
    c.height = pixelH;
    const g = c.getContext('2d');

    g.fillStyle = '#1b120d';
    g.fillRect(1, 0, pixelW - 2, pixelH - 1);

    const segs = Math.max(2, Math.round(pixelW / 16));
    for (let i = 0; i < segs; i++) {
      const x0 = 1 + Math.round(((pixelW - 2) * i) / segs);
      const x1 = 1 + Math.round(((pixelW - 2) * (i + 1)) / segs);
      const bw = Math.max(3, x1 - x0);
      g.fillStyle = i % 2 === 0 ? '#6e4a2e' : '#5e3e26';
      g.fillRect(x0, 2, bw, pixelH - 3);
      g.fillStyle = '#9c6b40';
      g.fillRect(x0, 2, bw, 1);
      if (i > 0) {
        g.fillStyle = '#1b120d';
        g.fillRect(x0, 2, 1, pixelH - 2);
      }
    }

    g.fillStyle = '#5a8f3d';
    g.fillRect(2, 0, pixelW - 4, 2);
    g.fillStyle = '#96cc52';
    g.fillRect(3, 0, pixelW - 6, 1);
    g.fillStyle = '#3b6327';
    for (let vx = 4; vx < pixelW - 4; vx += 5) {
      g.fillRect(vx, 2, 2, 1 + (vx % 2));
    }

    return c;
  }

  class GroveCrawler {
    constructor(x, y, minX, maxX, audio) {
      this.x = x;
      this.y = y;
      this.minX = minX;
      this.maxX = maxX;
      this.audio = audio;

      this.w = 46;
      this.h = 30;
      this.vx = 74;
      this.facing = 1;
      this.maxHp = 3;
      this.hp = 3;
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
      game.spawnParticles(this.x, this.y - 16, '#ffb703', 10);

      if (this.hp <= 0) {
        this.dead = true;
        this.audio.enemyDie();
        game.addShake(6, 0.16);
        game.spawnParticles(this.x, this.y - 15, '#7c4d2b', 18);
        game.spawnParticles(this.x, this.y - 18, '#96cc52', 12);
        const dropType = Math.random() < 0.12 ? 'life' : 'heal';
        game.level.spawnDroppedPickup(this.x, this.y - 14, dropType);
        game.enemiesDefeated++;
        game.score += 175;
        game.awardExp(140, this.x, this.y - 28);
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
        if (this.knockTimer <= 0) {
          this.vx = this.facing * 74;
        }
        return;
      }

      const dx = player.x - this.x;
      const dy = Math.abs(player.y - this.y);

      if (this.charging) {
        this.chargeTimer -= dt;
        this.vx = this.facing * 185;
        if (this.chargeTimer <= 0) {
          this.charging = false;
          this.chargeCooldown = 1.5;
          this.vx = this.facing * 74;
        }
      } else {
        this.vx = this.facing * 74;
        if (Math.abs(dx) < 200 && dy < 52 && this.chargeCooldown <= 0) {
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
      const legStep = Math.round(Math.sin(time * (this.charging ? 24 : 11)) * 2);
      const flash = this.flashTimer > 0;

      ctx.save();
      ctx.translate(sx, sy);
      if (this.facing === -1) ctx.scale(-1, 1);

      ctx.fillStyle = 'rgba(20, 14, 10, 0.35)';
      ctx.fillRect(-20, -2, 40, 4);

      ctx.fillStyle = flash ? '#ffffff' : '#3b2516';
      [-14, -2, 10].forEach((lx, idx) => {
        const lift = idx % 2 === 0 ? legStep : -legStep;
        ctx.fillRect(lx, -7 + lift, 5, 7 - lift);
      });

      ctx.fillStyle = flash ? '#ffffff' : '#1b120d';
      ctx.fillRect(-19, -24, 38, 18);
      ctx.fillRect(-15, -28, 30, 4);

      ctx.fillStyle = flash ? '#ffffff' : '#7c4d2b';
      ctx.fillRect(-17, -23, 34, 15);
      ctx.fillStyle = flash ? '#ffffff' : '#9c6b40';
      ctx.fillRect(-14, -26, 28, 5);

      ctx.fillStyle = flash ? '#ffffff' : '#659e3c';
      ctx.fillRect(-13, -29, 26, 4);
      ctx.fillStyle = flash ? '#ffffff' : '#a3d95b';
      ctx.fillRect(-10, -30, 18, 2);

      ctx.fillStyle = flash ? '#ffffff' : (this.charging ? '#ff595e' : '#ffb703');
      ctx.fillRect(11, -18, 6, 4);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(14, -17, 2, 2);

      ctx.restore();
    }
  }

  class SunWisp {
    constructor(x, y, patrolSpan, audio) {
      this.anchorX = x;
      this.anchorY = y;
      this.x = x;
      this.y = y;
      this.patrolSpan = patrolSpan;
      this.audio = audio;

      this.w = 34;
      this.h = 44;
      this.maxHp = 2;
      this.hp = 2;
      this.dead = false;
      this.flashTimer = 0;
      this.knockVx = 0;
      this.knockTimer = 0;
      this.phase = Math.random() * Math.PI * 2;
      this.fireTimer = 1.5 + Math.random() * 0.8;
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
      game.spawnParticles(this.x, this.y, '#ffb703', 12);

      if (this.hp <= 0) {
        this.dead = true;
        this.audio.enemyDie();
        game.addShake(6, 0.16);
        game.spawnParticles(this.x, this.y, '#ffb703', 22);
        game.spawnParticles(this.x, this.y, '#9effd2', 10);
        const dropType = Math.random() < 0.12 ? 'life' : 'shard';
        game.level.spawnDroppedPickup(this.x, this.y, dropType);
        game.enemiesDefeated++;
        game.score += 225;
        game.awardExp(170, this.x, this.y - 16);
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

      this.phase += dt * 2.2;
      this.x = this.anchorX + Math.sin(this.phase * 0.7) * this.patrolSpan;
      this.y = this.anchorY + Math.sin(this.phase * 1.9) * 14;

      const dx = player.x - this.x;
      const dy = (player.y - 32) - this.y;
      const dist = Math.hypot(dx, dy);

      if (dist < 440) {
        this.fireTimer -= dt;
        if (this.fireTimer <= 0) {
          this.fireTimer = 2.25;
          const speed = 235;
          const len = Math.max(1, dist);
          game.spawnWispOrb(this.x, this.y + 4, (dx / len) * speed, (dy / len) * speed, false);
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

      const glow = ctx.createRadialGradient(sx, sy, 3, sx, sy, 48);
      glow.addColorStop(0, 'rgba(255, 183, 3, 0.36)');
      glow.addColorStop(1, 'rgba(255, 183, 3, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(sx, sy, 48, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.translate(sx, sy);

      ctx.fillStyle = flash ? '#ffffff' : '#241913';
      ctx.fillRect(-13, -20, 26, 40);
      ctx.fillStyle = flash ? '#ffffff' : '#96cc52';
      ctx.fillRect(-4, -24, 8, 4);

      if (!flash) {
        const flicker = Math.round(Math.sin(time * 16) * 2);
        ctx.fillStyle = '#fb8500';
        ctx.fillRect(-8, -12 + flicker, 16, 24 - flicker);
        ctx.fillStyle = '#ffb703';
        ctx.fillRect(-6, -8 + flicker, 12, 16 - flicker);
        ctx.fillStyle = '#fff3b0';
        ctx.fillRect(-3, -4 + flicker, 6, 8);
      } else {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-9, -14, 18, 28);
      }

      ctx.restore();
    }
  }

  class EnchantedForestLevel {
    constructor(assets, audio, chestSprites) {
      this.assets = assets;
      this.audio = audio;
      this.name = 'ENCHANTED FOREST';
      this.width = 5050;
      this.height = LOGICAL_H;
      this.arenaStartX = 4100;
      this.arenaLocked = false;
      this.arenaCleared = false;

      this.platforms = [
        { x: -100, y: GROUND_Y, w: 5250, h: 200, isGround: true },

        { x: 350, y: 476, w: 210, h: 28, isGround: false },
        { x: 630, y: 382, w: 180, h: 28, isGround: false },
        { x: 890, y: 288, w: 200, h: 28, isGround: false },
        { x: 1170, y: 468, w: 170, h: 28, isGround: false },
        { x: 1420, y: 368, w: 190, h: 28, isGround: false },
        { x: 1690, y: 472, w: 180, h: 28, isGround: false },

        { x: 1960, y: 378, w: 200, h: 28, isGround: false },
        { x: 2240, y: 284, w: 210, h: 28, isGround: false },
        { x: 2530, y: 468, w: 185, h: 28, isGround: false },
        { x: 2790, y: 364, w: 195, h: 28, isGround: false },
        { x: 3060, y: 472, w: 190, h: 28, isGround: false },
        { x: 3330, y: 372, w: 200, h: 28, isGround: false },
        { x: 3610, y: 468, w: 175, h: 28, isGround: false },

        { x: 4220, y: 468, w: 180, h: 28, isGround: false },
        { x: 4490, y: 372, w: 150, h: 28, isGround: false },
        { x: 4730, y: 468, w: 180, h: 28, isGround: false }
      ];

      this.hazards = [
        { x: 1020, y: GROUND_Y - 18, w: 72, h: 18 },
        { x: 2090, y: GROUND_Y - 18, w: 76, h: 18 },
        { x: 3190, y: GROUND_Y - 18, w: 76, h: 18 }
      ];

      this.flameVents = [];

      this.crawlers = [
        new GroveCrawler(520, GROUND_Y, 360, 940, audio),
        new GroveCrawler(1255, 468, 1175, 1335, audio),
        new GroveCrawler(1560, GROUND_Y, 1360, 1980, audio),
        new GroveCrawler(2345, 284, 2245, 2445, audio),
        new GroveCrawler(2680, GROUND_Y, 2480, 3120, audio),
        new GroveCrawler(3430, 372, 3335, 3525, audio),
        new GroveCrawler(3520, GROUND_Y, 3290, 3920, audio)
      ];

      this.wisps = [
        new SunWisp(740, 245, 44, audio),
        new SunWisp(1515, 235, 48, audio),
        new SunWisp(2060, 245, 46, audio),
        new SunWisp(2885, 235, 50, audio),
        new SunWisp(3740, 285, 44, audio)
      ];

      this.pickups = [
        this.makePickup(455, 450, 'shard'),
        this.makePickup(990, 260, 'heal'),
        this.makePickup(1515, 340, 'surge'),
        this.makePickup(2345, 256, 'shard'),
        this.makePickup(2885, 336, 'heal'),
        this.makePickup(3430, 344, 'surge'),
        this.makePickup(4490, 344, 'heal')
      ];

      this.chest = { x: 4890, y: GROUND_Y - 56, w: 68, h: 56, opened: false };
      this.chestSprites = chestSprites;
      this.groundTile = createForestGroundTile();
      this.ledgeCache = new Map();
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
        life: dropped ? (type === 'life' ? 24.0 : 16.0) : null
      };
    }

    spawnDroppedPickup(x, y, type) {
      this.pickups.push(this.makePickup(x, y, type, true));
    }

    getLedgeSprite(w, h) {
      const key = `${w}x${h}`;
      if (!this.ledgeCache.has(key)) {
        this.ledgeCache.set(key, createForestLedgeSprite(w, h));
      }
      return this.ledgeCache.get(key);
    }

    updateHazardsAndEnemies(dt, player, game) {
      for (const c of this.crawlers) {
        c.update(dt, player, game);
      }
      for (const w of this.wisps) {
        w.update(dt, player, game);
      }

      const pb = player.getBounds();
      for (const h of this.hazards) {
        if (rectsOverlap(pb, h)) {
          player.takeDamage(1, -player.facing, game, 'hazard');
        }
      }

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
          if (p.type === 'heal' && player.hp >= player.maxHp) continue;

          p.collected = true;
          game.score += 100;
          game.awardExp(50, p.x, p.y - 6);
          if (p.type === 'life') {
            if (game.lives < MAX_LIVES) {
              game.lives++;
              this.audio.pickupLife();
              game.spawnParticles(p.x, p.y, '#9effd2', 24);
              game.spawnFloatingText(p.x, p.y - 22, '+1 LIFE!', '#9effd2');
            } else {
              player.hp = player.maxHp;
              this.audio.pickupHeal();
              game.spawnFloatingText(p.x, p.y - 20, 'MAX LIVES (FULL HP)', '#ffd166');
            }
          } else if (p.type === 'heal') {
            const healed = Math.min(player.maxHp - player.hp, 4);
            player.hp = Math.min(player.maxHp, player.hp + 4);
            this.audio.pickupHeal();
            game.spawnParticles(p.x, p.y, '#ff595e', 16);
            game.spawnFloatingText(p.x, p.y - 18, `+${healed} HP`, '#ff758f');
          } else if (p.type === 'shard') {
            player.shieldOverloadTimer = 0;
            player.shieldCharge = Math.min(player.maxShield, player.shieldCharge + 40);
            this.audio.pickupShard();
            game.spawnParticles(p.x, p.y, '#5ef6ff', 16);
            game.spawnFloatingText(p.x, p.y - 18, '+40% SHIELD', '#6cf7ff');
          } else if (p.type === 'surge') {
            player.bladeSurgeTimer = 12.0;
            this.audio.pickupSurge();
            game.spawnParticles(p.x, p.y, '#ffd166', 20);
            game.spawnFloatingText(p.x, p.y - 20, 'BLADE SURGE!', '#ffd166');
          }
        }
      }
    }

    drawLayer(ctx, img, cameraX, parallax, yOffset, targetH, alpha = 1) {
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
        const mirrored = (((firstTile + i) % 2) + 2) % 2 === 1;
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
      const sky = this.assets.get('forestSky');
      if (sky) {
        this.drawLayer(ctx, sky, cameraX, 0.05, 0, LOGICAL_H, 1);
      } else {
        ctx.fillStyle = '#3d2838';
        ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
      }

      const sil = this.assets.get('forestSilhouette');
      if (sil) {
        this.drawLayer(ctx, sil, cameraX, 0.16, 0, LOGICAL_H, 0.88);
      }

      const mid = this.assets.get('forestMidground');
      if (mid) {
        this.drawLayer(ctx, mid, cameraX, 0.36, 0, LOGICAL_H, 0.96);
      }
    }

    drawPickups(ctx, time) {
      for (const p of this.pickups) {
        if (p.collected) continue;
        if (p.life !== null && p.life < 2.5 && Math.floor(p.life * 14) % 2 === 0) continue;

        const px = Math.round(p.x);
        const py = Math.round(p.y);

        if (p.type === 'life') {
          ctx.fillStyle = '#25b874';
          ctx.fillRect(px - 8, py - 8, 16, 16);
          ctx.fillStyle = '#ffd166';
          ctx.fillRect(px - 2, py - 6, 4, 12);
          ctx.fillRect(px - 6, py - 2, 12, 4);
        } else if (p.type === 'heal') {
          ctx.fillStyle = '#b81d33';
          ctx.fillRect(px - 7, py - 7, 14, 14);
          ctx.fillStyle = '#ff595e';
          ctx.fillRect(px - 6, py - 6, 12, 11);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(px - 4, py - 4, 3, 3);
        } else if (p.type === 'shard') {
          ctx.fillStyle = '#1b8ca8';
          ctx.fillRect(px - 6, py - 8, 12, 16);
          ctx.fillStyle = '#5ef6ff';
          ctx.fillRect(px - 3, py - 9, 6, 18);
        } else if (p.type === 'surge') {
          ctx.fillStyle = '#ffd166';
          ctx.fillRect(px - 3, py - 10, 6, 20);
          ctx.fillRect(px - 8, py - 3, 16, 6);
          ctx.fillStyle = '#5ef6ff';
          ctx.fillRect(px - 2, py - 7, 4, 12);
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
        const sprite = this.getLedgeSprite(p.w, p.h + 2);
        ctx.drawImage(sprite, p.x, p.y - 1, p.w, p.h + 2);
      }

      for (const h of this.hazards) {
        ctx.fillStyle = '#3b2516';
        ctx.fillRect(h.x + 2, GROUND_Y - 5, h.w - 4, 5);
        for (let bx = h.x + 6; bx < h.x + h.w - 8; bx += 14) {
          ctx.fillStyle = '#5a8f3d';
          ctx.fillRect(bx, GROUND_Y - 12, 8, 7);
          ctx.fillStyle = '#ffb703';
          ctx.fillRect(bx + 2, GROUND_Y - 16, 4, 4);
        }
      }

      this.drawPickups(ctx, time);

      const cx = this.chest.x;
      const cy = GROUND_Y - this.chest.h;
      ctx.fillStyle = 'rgba(20, 14, 10, 0.36)';
      ctx.fillRect(cx + 4, GROUND_Y - 2, this.chest.w - 8, 4);
      if (this.chestSprites) {
        const img = this.chest.opened ? this.chestSprites.open : this.chestSprites.closed;
        ctx.drawImage(img, cx, cy, this.chest.w, this.chest.h);
      }

      if (this.arenaLocked && !this.arenaCleared) {
        const bx = this.arenaStartX;
        const pulse = 0.45 + Math.sin(time * 7) * 0.12;
        const grad = ctx.createLinearGradient(0, GROUND_Y - 340, 0, GROUND_Y);
        grad.addColorStop(0, 'rgba(255, 183, 3, 0)');
        grad.addColorStop(0.3, `rgba(255, 183, 3, ${pulse})`);
        grad.addColorStop(1, `rgba(158, 255, 210, ${pulse + 0.15})`);
        ctx.fillStyle = grad;
        ctx.fillRect(bx - 6, GROUND_Y - 340, 12, 340);
      }

      ctx.restore();
    }

    drawForeground(ctx, cameraX) {
      const fg = this.assets.get('forestForeground');
      if (fg) {
        this.drawLayer(ctx, fg, cameraX, 1.12, 0, LOGICAL_H, 0.9);
      }
    }
  }

  class GroveGuardianBoss {
    constructor(assets, audio, SpriteAnimatorClass) {
      this.audio = audio;
      const sheet = assets.get('groveGuardianSheet');
      // 5 rows (Idle, Walk, Slam, Solar Shot, Enrage) with 6 frames per row
      this.animator = SpriteAnimatorClass && sheet
        ? new SpriteAnimatorClass(sheet, 5, 6, [6, 6, 6, 6, 6])
        : null;

      this.deathImage = assets.get('groveGuardianDeath') || null;
      this.deathCrop = this.deathImage ? extractTightSpriteBounds(this.deathImage) : null;

      this.reset();
    }

    reset() {
      this.x = 4720;
      this.y = GROUND_Y;
      this.w = 92;
      this.h = 136;
      this.vx = 0;
      this.facing = -1;
      this.maxHp = 22;
      this.hp = 22;
      this.displayHp = 22;
      this.active = false;
      this.defeated = false;
      this.enraged = false;
      this.flashTimer = 0;
      this.attackTimer = 1.6;
      this.attackAnimTimer = 0;
      this.skyStrikeTimer = 2.4;
      this.skyMeteors = [];
      this.animTime = 0;
      if (this.animator) {
        this.animator.setState(0, { fps: 6, loop: true, reset: true });
      }
    }

    getBounds() {
      return { x: this.x - this.w * 0.5, y: this.y - this.h, w: this.w, h: this.h };
    }

    spawnSkySalvo(player, level) {
      const minX = level.arenaStartX + 90;
      const maxX = level.width - 90;
      const targetX = Math.max(minX, Math.min(maxX, player.x));
      const xs = [
        targetX,
        Math.max(minX, Math.min(maxX, targetX - 170)),
        Math.max(minX, Math.min(maxX, targetX + 170))
      ];
      xs.forEach((mx, i) => {
        this.skyMeteors.push({
          x: Math.round(mx - 16),
          y: 24,
          w: 32,
          h: 32,
          vy: 0,
          telegraphTimer: 0.34 + i * 0.16
        });
      });
    }

    takeDamage(amount, game) {
      if (this.defeated || !this.active) return;
      this.hp = Math.max(0, this.hp - amount);
      this.flashTimer = 0.12;
      this.audio.enemyHit();
      game.triggerHitstop(0.035);
      game.addShake(5, 0.12);
      game.spawnParticles(this.x, this.y - 68, '#ffb703', 12);

      if (!this.enraged && this.hp <= Math.ceil(this.maxHp * 0.5)) {
        this.enraged = true;
        this.skyStrikeTimer = 0.45;
        this.audio.bossEnrage();
        game.addShake(12, 0.35);
        game.spawnParticles(this.x, this.y - 68, '#ffb703', 22);
        game.spawnFloatingText(this.x, this.y - 144, 'SOLAR OVERGROWTH!', '#ffb703');
      }

      if (this.hp <= 0) {
        this.defeated = true;
        this.vx = 0;
        this.flashTimer = 0;
        this.skyMeteors = [];
        this.audio.bossSlam();
        game.addShake(14, 0.45);
        game.spawnParticles(this.x, this.y - 55, '#9effd2', 28);
        game.spawnParticles(this.x, this.y - 75, '#ffb703', 20);
        game.spawnFloatingText(this.x, this.y - 130, 'GROVE GUARDIAN FALLEN!', '#ffd166');
        game.score += 1800;
        game.awardExp(1500, this.x, this.y - 110);
      }
    }

    updateSkyMeteors(dt, player, game) {
      for (let i = this.skyMeteors.length - 1; i >= 0; i--) {
        const m = this.skyMeteors[i];
        if (m.telegraphTimer > 0) {
          m.telegraphTimer -= dt;
          if (Math.random() < 0.35) {
            game.spawnParticles(m.x + 16, 20, '#ffb703', 1);
          }
          continue;
        }

        m.vy = Math.min(760, m.vy + 1120 * dt);
        m.y += m.vy * dt;

        if (rectsOverlap(m, player.getBounds())) {
          player.takeDamage(1, player.x < m.x + m.w * 0.5 ? -1 : 1, game, 'boss');
          game.spawnParticles(m.x + 16, m.y + 16, '#ffb703', 14);
          this.skyMeteors.splice(i, 1);
          continue;
        }

        if (m.y + m.h >= GROUND_Y) {
          this.audio.hitStone();
          game.addShake(5, 0.12);
          game.spawnParticles(m.x + 16, GROUND_Y - 4, '#ffb703', 14);
          game.spawnParticles(m.x + 16, GROUND_Y - 6, '#9effd2', 8);
          this.skyMeteors.splice(i, 1);
        }
      }
    }

    update(dt, player, level, game) {
      this.animTime += dt;
      if (this.flashTimer > 0) this.flashTimer = Math.max(0, this.flashTimer - dt);
      if (this.attackAnimTimer > 0) this.attackAnimTimer = Math.max(0, this.attackAnimTimer - dt);
      if (this.displayHp > this.hp) {
        this.displayHp = Math.max(this.hp, this.displayHp - dt * 10);
      }

      if (this.defeated) {
        this.skyMeteors = [];
        return;
      }

      if (!this.active) {
        if (player.x >= level.arenaStartX + 70) {
          this.active = true;
          level.arenaLocked = true;
          this.audio.bossSlam();
          game.addShake(8, 0.25);
        } else {
          if (this.animator) {
            this.animator.setState(0, { fps: 5, loop: true });
            this.animator.update(dt);
          }
          return;
        }
      }

      const dx = player.x - this.x;
      this.facing = dx >= 0 ? 1 : -1;
      const speed = this.enraged ? 165 : 115;
      this.vx = Math.abs(dx) > 95 ? this.facing * speed : 0;
      this.x += this.vx * dt;
      this.x = Math.max(level.arenaStartX + 80, Math.min(level.width - 100, this.x));

      this.attackTimer -= dt;
      if (this.attackTimer <= 0) {
        this.attackTimer = this.enraged ? 1.45 : 1.95;
        this.attackAnimTimer = 0.55;
        const orbSpeed = this.enraged ? 310 : 250;
        game.spawnWispOrb(this.x + this.facing * 42, this.y - 64, this.facing * orbSpeed, -35, false);
        this.audio.wispShot();
      }

      if (this.enraged) {
        this.skyStrikeTimer -= dt;
        if (this.skyStrikeTimer <= 0) {
          this.skyStrikeTimer = 2.6;
          this.spawnSkySalvo(player, level);
          this.audio.flameJet();
        }
      }
      this.updateSkyMeteors(dt, player, game);

      const atkBox = player.getAttackBox();
      if (atkBox && !player.attackHitIds.has('boss') && rectsOverlap(atkBox, this.getBounds())) {
        player.attackHitIds.add('boss');
        const dmg = player.getSwordDamage(game, this.x, this.y - 70);
        this.takeDamage(dmg, game);
        if (dmg > 1) {
          game.spawnFloatingText(this.x, this.y - 110, `-${dmg}`, '#ffb703');
        }
      }

      if (rectsOverlap(this.getBounds(), player.getBounds())) {
        player.takeDamage(1, player.x < this.x ? -1 : 1, game, 'boss');
      }

      if (this.animator) {
        if (this.attackAnimTimer > 0) {
          this.animator.setState(3, { fps: 10, loop: true });
        } else if (Math.abs(this.vx) > 10) {
          this.animator.setState(1, { fps: this.enraged ? 10 : 7, loop: true });
        } else if (this.enraged) {
          this.animator.setState(4, { fps: 8, loop: true });
        } else {
          this.animator.setState(0, { fps: 6, loop: true });
        }
        this.animator.update(dt);
      }
    }

    draw(ctx, cameraX, time) {
      const sx = Math.round(this.x - cameraX);
      const sy = Math.round(this.y);
      const flash = this.flashTimer > 0;

      if (this.defeated) {
        if (this.deathImage && this.deathCrop) {
          const c = this.deathCrop;
          const targetH = 122;
          const scale = targetH / c.sh;
          const dw = Math.round(c.sw * scale);
          const dh = Math.round(targetH);

          ctx.save();
          ctx.translate(sx, sy + 4);
          if (this.facing === 1) ctx.scale(-1, 1);
          ctx.drawImage(
            this.deathImage,
            c.sx, c.sy, c.sw, c.sh,
            Math.round(-dw * 0.5),
            -dh,
            dw,
            dh
          );
          ctx.restore();
        }
        return;
      }

      if (this.animator && this.animator.draw(ctx, sx, sy, 0.52, this.facing === -1, flash)) {
        // Rendered active sprite frame cleanly without artificial filters
      } else {
        const sway = Math.round(Math.sin(this.animTime * (this.enraged ? 7 : 3.5)) * 4);
        ctx.save();
        ctx.translate(sx, sy);

        ctx.fillStyle = 'rgba(15, 10, 8, 0.42)';
        ctx.fillRect(-46, -3, 92, 6);

        ctx.fillStyle = flash ? '#ffffff' : '#24170f';
        ctx.fillRect(-34, -34, 24, 34);
        ctx.fillRect(10, -34, 24, 34);
        ctx.fillStyle = flash ? '#ffffff' : '#6e4728';
        ctx.fillRect(-31, -32, 18, 30);
        ctx.fillRect(13, -32, 18, 30);

        ctx.fillStyle = flash ? '#ffffff' : '#1b110b';
        ctx.fillRect(-42, -104 + sway, 84, 72);
        ctx.fillStyle = flash ? '#ffffff' : (this.enraged ? '#8c4a1d' : '#5e3b22');
        ctx.fillRect(-38, -100 + sway, 76, 64);

        const pulse = 0.65 + Math.sin((time || this.animTime) * 8) * 0.35;
        ctx.fillStyle = flash ? '#ffffff' : `rgba(255, 183, 3, ${pulse})`;
        ctx.fillRect(-10, -76 + sway, 20, 20);

        ctx.fillStyle = flash ? '#ffffff' : '#2d5a27';
        ctx.fillRect(-54, -124 + sway, 108, 24);
        ctx.fillStyle = flash ? '#ffffff' : '#659e3c';
        ctx.fillRect(-46, -132 + sway, 92, 14);

        ctx.restore();
      }

      for (const m of this.skyMeteors) {
        const mx = Math.round(m.x - cameraX);
        const my = Math.round(m.y);
        if (m.telegraphTimer > 0) {
          const blink = Math.floor((time || this.animTime) * 24) % 2 === 0;
          ctx.fillStyle = blink ? '#ffb703' : '#ff595e';
          ctx.fillRect(mx + 6, 8, m.w - 12, 6);
          ctx.fillRect(mx + 13, 14, 6, 6);
          continue;
        }

        ctx.fillStyle = 'rgba(255, 183, 3, 0.32)';
        ctx.fillRect(mx - 4, my - 4, m.w + 8, m.h + 8);
        ctx.fillStyle = '#d97706';
        ctx.fillRect(mx + 2, my + 2, m.w - 4, m.h - 4);
        ctx.fillStyle = '#ffb703';
        ctx.fillRect(mx + 6, my + 6, m.w - 12, m.h - 12);
        ctx.fillStyle = '#fff3b0';
        ctx.fillRect(mx + 10, my + 10, m.w - 20, m.h - 20);
      }
    }
  }

  window.Stage4 = {
    EnchantedForestLevel,
    GroveGuardianBoss
  };
})();
