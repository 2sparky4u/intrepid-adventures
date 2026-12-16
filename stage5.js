(() => {
  'use strict';

  const LOGICAL_W = 1280;
  const LOGICAL_H = 720;
  const MAX_LIVES = 5;

  function rectsOverlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  function createSunkenRuinPlatform(logicalW, logicalH) {
    const pixelW = Math.max(24, Math.round(logicalW / 3));
    const pixelH = Math.max(8, Math.round(logicalH / 3));
    const c = document.createElement('canvas');
    c.width = pixelW;
    c.height = pixelH;
    const g = c.getContext('2d');

    g.fillStyle = '#09151f';
    g.fillRect(1, 0, pixelW - 2, pixelH - 1);

    const segs = Math.max(2, Math.round(pixelW / 18));
    for (let i = 0; i < segs; i++) {
      const x0 = 1 + Math.round(((pixelW - 2) * i) / segs);
      const x1 = 1 + Math.round(((pixelW - 2) * (i + 1)) / segs);
      const bw = Math.max(3, x1 - x0);
      g.fillStyle = i % 2 === 0 ? '#3b525e' : '#2f434e';
      g.fillRect(x0, 2, bw, pixelH - 3);
      g.fillStyle = '#6c8b99';
      g.fillRect(x0, 2, bw, 1);
      if (i > 0) {
        g.fillStyle = '#09151f';
        g.fillRect(x0, 2, 1, pixelH - 2);
      }
    }

    g.fillStyle = '#3d7a74';
    g.fillRect(2, 0, pixelW - 4, 2);
    g.fillStyle = '#74c69d';
    for (let mx = 4; mx < pixelW - 6; mx += 11) {
      g.fillRect(mx, 0, Math.min(5, pixelW - 4 - mx), 1);
    }

    return c;
  }

  class TrenchCrawler {
    constructor(x, y, minX, maxX, audio) {
      this.x = x;
      this.y = y;
      this.minX = minX;
      this.maxX = maxX;
      this.audio = audio;

      this.w = 46;
      this.h = 30;
      this.vx = 76;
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
      game.spawnParticles(this.x, this.y - 16, '#74c69d', 10);

      if (this.hp <= 0) {
        this.dead = true;
        this.audio.enemyDie();
        game.addShake(6, 0.16);
        game.spawnParticles(this.x, this.y - 15, '#3b525e', 18);
        game.spawnParticles(this.x, this.y - 18, '#90e0ef', 12);
        const roll = Math.random();
        const dropType = roll < 0.55 ? 'oxygen' : (roll < 0.85 ? 'heal' : 'life');
        game.level.spawnDroppedPickup(this.x, this.y - 14, dropType);
        game.enemiesDefeated++;
        game.score += 190;
        game.awardExp(150, this.x, this.y - 28);
      } else {
        this.audio.enemyHit();
      }
    }

    update(dt, player, game) {
      if (this.dead) return;
      if (this.flashTimer > 0) this.flashTimer = Math.max(0, this.flashTimer - dt);
      if (this.chargeCooldown > 0) this.chargeCooldown -= dt;

      if (this.knockTimer > 0) {
        this.knockTimer -= dt;
        this.x += this.vx * dt;
        this.x = Math.max(this.minX + this.w * 0.5, Math.min(this.maxX - this.w * 0.5, this.x));
        if (this.knockTimer <= 0) {
          this.vx = this.facing * 76;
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
          this.vx = this.facing * 76;
        }
      } else {
        this.vx = this.facing * 76;
        if (Math.abs(dx) < 200 && dy < 54 && this.chargeCooldown <= 0) {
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

    draw(ctx, cameraX, cameraY, time) {
      if (this.dead) return;
      const sx = Math.round(this.x - cameraX);
      const sy = Math.round(this.y - cameraY);
      const legStep = Math.round(Math.sin(time * (this.charging ? 24 : 11)) * 2);
      const flash = this.flashTimer > 0;

      ctx.save();
      ctx.translate(sx, sy);
      if (this.facing === -1) ctx.scale(-1, 1);

      ctx.fillStyle = 'rgba(4, 12, 20, 0.42)';
      ctx.fillRect(-20, -2, 40, 4);

      ctx.fillStyle = flash ? '#ffffff' : '#162836';
      [-14, -2, 10].forEach((lx, idx) => {
        const lift = idx % 2 === 0 ? legStep : -legStep;
        ctx.fillRect(lx, -7 + lift, 5, 7 - lift);
      });

      ctx.fillStyle = flash ? '#ffffff' : '#09151f';
      ctx.fillRect(-19, -24, 38, 18);
      ctx.fillRect(-15, -28, 30, 4);

      ctx.fillStyle = flash ? '#ffffff' : '#2f4e5e';
      ctx.fillRect(-17, -23, 34, 15);
      ctx.fillStyle = flash ? '#ffffff' : '#588296';
      ctx.fillRect(-14, -26, 28, 5);

      ctx.fillStyle = flash ? '#ffffff' : '#65b891';
      ctx.fillRect(-12, -29, 24, 3);

      ctx.fillStyle = flash ? '#ffffff' : (this.charging ? '#ff595e' : '#90e0ef');
      ctx.fillRect(11, -18, 6, 4);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(14, -17, 2, 2);

      ctx.restore();
    }
  }

  class AbyssDrifter {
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
      this.fireTimer = 1.6 + Math.random() * 0.8;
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
      game.spawnParticles(this.x, this.y, '#90e0ef', 12);

      if (this.hp <= 0) {
        this.dead = true;
        this.audio.enemyDie();
        game.addShake(6, 0.16);
        game.spawnParticles(this.x, this.y, '#48cae4', 22);
        game.spawnParticles(this.x, this.y, '#caf0f8', 10);
        const dropType = Math.random() < 0.65 ? 'oxygen' : 'shard';
        game.level.spawnDroppedPickup(this.x, this.y, dropType);
        game.enemiesDefeated++;
        game.score += 240;
        game.awardExp(180, this.x, this.y - 16);
      } else {
        this.audio.enemyHit();
      }
    }

    update(dt, player, game) {
      if (this.dead) return;
      if (this.flashTimer > 0) this.flashTimer = Math.max(0, this.flashTimer - dt);

      if (this.knockTimer > 0) {
        this.knockTimer -= dt;
        this.x += this.knockVx * dt;
        this.anchorX = this.x;
        return;
      }

      this.phase += dt * 2.1;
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

    draw(ctx, cameraX, cameraY, time) {
      if (this.dead) return;
      const sx = Math.round(this.x - cameraX);
      const sy = Math.round(this.y - cameraY);
      const flash = this.flashTimer > 0;

      const glow = ctx.createRadialGradient(sx, sy, 3, sx, sy, 48);
      glow.addColorStop(0, 'rgba(72, 202, 228, 0.38)');
      glow.addColorStop(1, 'rgba(72, 202, 228, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(sx, sy, 48, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.translate(sx, sy);

      ctx.fillStyle = flash ? '#ffffff' : '#09151f';
      ctx.fillRect(-13, -20, 26, 40);
      ctx.fillStyle = flash ? '#ffffff' : '#74c69d';
      ctx.fillRect(-4, -24, 8, 4);

      if (!flash) {
        const flicker = Math.round(Math.sin(time * 16) * 2);
        ctx.fillStyle = '#0096c7';
        ctx.fillRect(-8, -12 + flicker, 16, 24 - flicker);
        ctx.fillStyle = '#48cae4';
        ctx.fillRect(-6, -8 + flicker, 12, 16 - flicker);
        ctx.fillStyle = '#caf0f8';
        ctx.fillRect(-3, -4 + flicker, 6, 8);
      } else {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-9, -14, 18, 28);
      }

      ctx.restore();
    }
  }

  class UnderwaterTrenchLevel {
    constructor(assets, audio, chestSprites) {
      this.assets = assets;
      this.audio = audio;
      this.name = 'UNDERWATER TRENCH';
      this.width = 5050;
      this.height = 1120;
      this.seabedY = 1040;
      this.startX = 160;
      this.startY = this.seabedY;
      this.arenaStartX = 4100;
      this.arenaFloorY = this.seabedY;
      this.arenaLocked = false;
      this.arenaCleared = false;

      // Trench seabed with abyssal gaps (falling past seabedY + 28 costs 1 life and respawns at start)
      this.groundSegments = [
        { x: -120, y: this.seabedY, w: 920 },
        { x: 1020, y: this.seabedY, w: 860 },
        { x: 2100, y: this.seabedY, w: 940 },
        { x: 3260, y: this.seabedY, w: 1920 }
      ];

      // Multi-tier platforms with isGround: false so S drops cleanly through tiers
      // Includes high secret cave ledge at y: 170 (reachable via double jump from y: 268 ledge)
      this.platforms = [
        // Secret Cave Alcove high up (reachable via double jump from x:560, y:268)
        { x: 240, y: 170, w: 230, h: 22, isGround: false },

        // Upper trench & high branch (y: 268..472)
        { x: 280, y: 472, w: 210, h: 22, isGround: false },
        { x: 540, y: 378, w: 205, h: 22, isGround: false },
        { x: 785, y: 472, w: 210, h: 22, isGround: false },
        { x: 560, y: 268, w: 170, h: 20, isGround: false },

        // Upper-mid tier (y: 580..685)
        { x: 300, y: 580, w: 240, h: 22, isGround: false },
        { x: 610, y: 580, w: 240, h: 22, isGround: false },
        { x: 960, y: 675, w: 210, h: 22, isGround: false },
        { x: 1205, y: 580, w: 205, h: 22, isGround: false },
        { x: 1450, y: 675, w: 215, h: 22, isGround: false },

        // Lower-mid tier (y: 780..810)
        { x: 420, y: 800, w: 240, h: 22, isGround: false },
        { x: 860, y: 780, w: 260, h: 22, isGround: false },
        { x: 1180, y: 810, w: 240, h: 22, isGround: false },
        { x: 1500, y: 780, w: 260, h: 22, isGround: false },

        // Deep tier above seabed (y: 885..925)
        { x: 560, y: 920, w: 240, h: 22, isGround: false },
        { x: 1160, y: 905, w: 230, h: 22, isGround: false },
        { x: 1860, y: 885, w: 215, h: 22, isGround: false },
        { x: 2110, y: 790, w: 205, h: 22, isGround: false },
        { x: 2350, y: 885, w: 220, h: 22, isGround: false },
        { x: 2040, y: 925, w: 220, h: 22, isGround: false },

        // Lower descent toward boss sanctum (y: 820..955)
        { x: 2860, y: 915, w: 220, h: 22, isGround: false },
        { x: 3120, y: 820, w: 205, h: 22, isGround: false },
        { x: 3360, y: 915, w: 220, h: 22, isGround: false },
        { x: 3620, y: 935, w: 210, h: 22, isGround: false },
        { x: 3860, y: 955, w: 205, h: 22, isGround: false },

        // Standable invisible floor at the base of the cave artefact
        { x: 2345, y: 580, w: 270, h: 20, isGround: false, invisible: true },

        // Boss arena ledges (seabed floor at y = 1040)
        { x: 4220, y: 930, w: 190, h: 22, isGround: false },
        { x: 4490, y: 835, w: 170, h: 22, isGround: false },
        { x: 4730, y: 930, w: 190, h: 22, isGround: false }
      ];

      // Hazards across seabed AND upper/mid platforms
      this.hazards = [
        { x: 650, y: this.seabedY - 16, w: 72, h: 16 },
        { x: 1550, y: this.seabedY - 16, w: 76, h: 16 },
        { x: 2450, y: this.seabedY - 16, w: 76, h: 16 },
        { x: 3450, y: this.seabedY - 16, w: 80, h: 16 },
        // Upper & mid platform hazards
        { x: 835, y: 472 - 16, w: 68, h: 16 },
        { x: 1265, y: 580 - 16, w: 72, h: 16 },
        { x: 2410, y: 885 - 16, w: 74, h: 16 }
      ];

      // Timed hot geyser streams seated directly on platform floors and trench floor
      this.hotGeysers = [
        { x: 385, y: 472, w: 40, h: 115, cycle: 4.0, timer: 0.3 },
        { x: 730, y: 580, w: 40, h: 120, cycle: 4.0, timer: 1.2 },
        { x: 1300, y: 580, w: 40, h: 120, cycle: 4.0, timer: 2.1 },
        { x: 1555, y: 675, w: 42, h: 125, cycle: 4.0, timer: 0.8 },
        { x: 2960, y: 915, w: 42, h: 120, cycle: 4.0, timer: 1.6 },
        { x: 3460, y: 915, w: 44, h: 125, cycle: 4.0, timer: 2.7 }
      ];

      // Cave background artefact & standable invisible base platform (x: 2320, y: 580)
      this.secretCave = {
        x: 2320,
        y: 380,
        w: 320,
        h: 200,
        floorY: 580,
        lifeCollected: false,
        lifeX: 2480,
        lifeY: 538
      };

      this.crawlers = [
        new TrenchCrawler(420, 580, 305, 520, audio),
        new TrenchCrawler(1120, 780, 880, 1100, audio),
        new TrenchCrawler(1250, 905, 1170, 1375, audio),
        new TrenchCrawler(2140, 925, 2050, 2245, audio),
        new TrenchCrawler(3210, 820, 3130, 3315, audio),
        new TrenchCrawler(3760, 935, 3630, 3815, audio)
      ];

      this.drifters = [
        new AbyssDrifter(635, 325, 42, audio),
        new AbyssDrifter(1300, 525, 48, audio),
        new AbyssDrifter(2200, 725, 46, audio),
        new AbyssDrifter(3210, 760, 50, audio),
        new AbyssDrifter(3780, 870, 44, audio)
      ];

      this.pickups = [
        this.makePickup(635, 240, 'surge'),
        this.makePickup(450, 552, 'oxygen'),
        this.makePickup(1250, 877, 'oxygen'),
        this.makePickup(1295, 552, 'heal'),
        this.makePickup(2130, 897, 'oxygen'),
        this.makePickup(2200, 762, 'shard'),
        this.makePickup(3210, 792, 'oxygen'),
        this.makePickup(3715, 907, 'heal'),
        this.makePickup(4490, 807, 'oxygen')
      ];

      this.chest = { x: 4890, y: this.arenaFloorY - 56, w: 68, h: 56, opened: false };
      this.chestSprites = chestSprites;
      this.ledgeCache = new Map();
    }

    get wisps() {
      return this.drifters;
    }

    getGeyserState(g) {
      if (g.timer < 2.0) return 'DORMANT';
      if (g.timer < 2.85) return 'TELEGRAPH';
      return 'ERUPTING';
    }

    getGroundYAt(x) {
      for (const seg of this.groundSegments) {
        if (x >= seg.x && x <= seg.x + seg.w) {
          return seg.y;
        }
      }
      return this.seabedY;
    }

    makePickup(x, y, type, dropped = false) {
      return {
        x,
        y,
        baseY: y,
        vy: dropped ? -170 : 0,
        grounded: !dropped,
        type,
        collected: false,
        phase: Math.random() * Math.PI * 2,
        life: dropped ? (type === 'life' ? 24.0 : 18.0) : null
      };
    }

    spawnDroppedPickup(x, y, type) {
      this.pickups.push(this.makePickup(x, y, type, true));
    }

    getLedgeSprite(w, h) {
      const key = `${w}x${h}`;
      if (!this.ledgeCache.has(key)) {
        this.ledgeCache.set(key, createSunkenRuinPlatform(w, h));
      }
      return this.ledgeCache.get(key);
    }

    updateHazardsAndEnemies(dt, player, game) {
      for (const c of this.crawlers) {
        c.update(dt, player, game);
      }
      for (const d of this.drifters) {
        d.update(dt, player, game);
      }

      const pb = player.getBounds();
      for (const h of this.hazards) {
        if (rectsOverlap(pb, h)) {
          player.takeDamage(1, -player.facing, game, 'hazard');
        }
      }

      for (const g of this.hotGeysers) {
        const prevState = this.getGeyserState(g);
        g.timer = (g.timer + dt) % g.cycle;
        const nextState = this.getGeyserState(g);
        if (nextState === 'ERUPTING' && prevState !== 'ERUPTING') {
          if (Math.abs(player.x - g.x) < 620) {
            this.audio.flameJet();
          }
          game.spawnParticles(g.x, g.y - 16, '#90e0ef', 12);
        }
        if (nextState === 'ERUPTING') {
          const gBox = { x: g.x - g.w * 0.45, y: g.y - g.h, w: g.w * 0.9, h: g.h };
          if (rectsOverlap(pb, gBox)) {
            player.takeDamage(1, player.x < g.x ? -1 : 1, game, 'hazard');
          }
        }
      }

      // Secret cave extra-life pickup
      const sc = this.secretCave;
      if (sc && !sc.lifeCollected) {
        const lifeBox = { x: sc.lifeX - 16, y: sc.lifeY - 16, w: 32, h: 32 };
        if (rectsOverlap(lifeBox, pb)) {
          sc.lifeCollected = true;
          game.score += 300;
          game.awardExp(150, sc.lifeX, sc.lifeY - 16);
          if (game.lives < MAX_LIVES) {
            game.lives++;
            this.audio.pickupLife();
            game.spawnParticles(sc.lifeX, sc.lifeY, '#9effd2', 24);
            game.spawnFloatingText(sc.lifeX, sc.lifeY - 22, 'SECRET CAVE +1 LIFE!', '#9effd2');
          } else {
            player.hp = player.maxHp;
            this.audio.pickupHeal();
            game.spawnFloatingText(sc.lifeX, sc.lifeY - 20, 'MAX LIVES (FULL HP)', '#ffd166');
          }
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
          p.vy = Math.min(540, p.vy + 620 * dt);
          p.y += p.vy * dt;
          const floorAtX = this.getGroundYAt(p.x) - 18;
          if (p.vy >= 0 && p.y >= floorAtX) {
            p.y = floorAtX;
            p.baseY = p.y;
            p.vy = 0;
            p.grounded = true;
          } else if (p.vy >= 0) {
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
          game.score += 110;
          game.awardExp(55, p.x, p.y - 6);

          if (p.type === 'oxygen') {
            player.oxygen = Math.min(player.maxOxygen, player.oxygen + 35);
            this.audio.pickupShard();
            game.spawnParticles(p.x, p.y, '#90e0ef', 18);
            game.spawnFloatingText(p.x, p.y - 20, '+35 O2', '#90e0ef');
          } else if (p.type === 'life') {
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

    drawHorizontalParallax(ctx, img, cameraX, cameraY, parallaxX, parallaxY, alpha = 1) {
      if (!img) return;
      const drawH = LOGICAL_H;
      const scale = drawH / img.height;
      const tileW = Math.max(1, Math.round(img.width * scale));
      const scrollX = cameraX * parallaxX;
      const firstTile = Math.floor(scrollX / tileW);
      const offsetX = Math.round(scrollX - firstTile * tileW);
      const yShift = -Math.round(Math.min(LOGICAL_H * 0.22, cameraY * parallaxY));

      ctx.save();
      ctx.globalAlpha = alpha;
      for (let i = 0; ; i++) {
        const drawX = i * tileW - offsetX;
        if (drawX >= LOGICAL_W) break;
        ctx.drawImage(img, drawX, yShift, tileW, drawH);
      }
      ctx.restore();
    }

    drawBackground(ctx, cameraX, cameraY = 0) {
      const bgGrad = ctx.createLinearGradient(0, 0, 0, LOGICAL_H);
      bgGrad.addColorStop(0, '#0b2942');
      bgGrad.addColorStop(0.65, '#071b2e');
      bgGrad.addColorStop(1, '#040e1a');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

      const sky = this.assets.get('underwaterSky');
      if (sky) {
        this.drawHorizontalParallax(ctx, sky, cameraX, cameraY, 0.05, 0.08, 0.72);
      }

      const sil = this.assets.get('underwaterSilhouette');
      if (sil) {
        this.drawHorizontalParallax(ctx, sil, cameraX, cameraY, 0.16, 0.14, 0.78);
      }

      const mid = this.assets.get('underwaterMidground');
      if (mid) {
        this.drawHorizontalParallax(ctx, mid, cameraX, cameraY, 0.34, 0.2, 0.85);
      }
    }

    drawPickups(ctx, time) {
      for (const p of this.pickups) {
        if (p.collected) continue;
        if (p.life !== null && p.life < 2.5 && Math.floor(p.life * 14) % 2 === 0) continue;

        const px = Math.round(p.x);
        const py = Math.round(p.y);

        if (p.type === 'oxygen') {
          const glow = ctx.createRadialGradient(px, py, 2, px, py, 24);
          glow.addColorStop(0, 'rgba(144, 224, 239, 0.65)');
          glow.addColorStop(1, 'rgba(144, 224, 239, 0)');
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(px, py, 24, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#07121c';
          ctx.fillRect(px - 9, py - 5, 18, 10);
          ctx.fillStyle = '#90e0ef';
          ctx.fillRect(px - 8, py - 4, 8, 8);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(px, py - 4, 8, 8);
        } else if (p.type === 'life') {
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

    drawHotGeyser(ctx, g, time) {
      const state = this.getGeyserState(g);
      const gx = Math.round(g.x);
      const gy = Math.round(g.y);

      ctx.fillStyle = '#182b3a';
      ctx.fillRect(gx - 18, gy - 6, 36, 8);
      ctx.fillStyle = '#48cae4';
      ctx.fillRect(gx - 14, gy - 5, 28, 3);

      if (state === 'TELEGRAPH') {
        const blink = Math.floor(time * 18) % 2 === 0;
        ctx.fillStyle = blink ? '#90e0ef' : '#48cae4';
        ctx.fillRect(gx - 12, gy - 14, 24, 6);
      } else if (state === 'ERUPTING') {
        const pulse = Math.round(Math.sin(time * 30) * 10);
        const h = g.h + pulse;
        const grad = ctx.createLinearGradient(0, gy - h, 0, gy);
        grad.addColorStop(0, 'rgba(202, 240, 248, 0.15)');
        grad.addColorStop(0.5, 'rgba(144, 224, 239, 0.65)');
        grad.addColorStop(1, 'rgba(72, 202, 228, 0.85)');
        ctx.fillStyle = grad;
        ctx.fillRect(gx - 14, gy - h, 28, h);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(gx - 4, gy - h + 6, 8, h - 10);
      }
    }

    drawSecretCave(ctx, time) {
      const sc = this.secretCave;
      if (!sc) return;
      const caveImg = this.assets && this.assets.get('underwaterCave');
      ctx.save();
      ctx.globalAlpha = 0.86;
      if (caveImg) {
        ctx.drawImage(caveImg, sc.x, sc.y, sc.w, sc.h);
      } else {
        ctx.fillStyle = '#162736';
        ctx.fillRect(sc.x, sc.y, sc.w, sc.h);
        ctx.fillStyle = '#09141e';
        ctx.fillRect(sc.x + 14, sc.y + 14, sc.w - 28, sc.h - 14);
        ctx.strokeStyle = '#5c7c8a';
        ctx.lineWidth = 3;
        ctx.strokeRect(sc.x, sc.y, sc.w, sc.h);
      }
      ctx.restore();

      if (!sc.lifeCollected) {
        const lx = Math.round(sc.lifeX);
        const ly = Math.round(sc.lifeY + Math.sin(time * 5) * 3);
        const glow = ctx.createRadialGradient(lx, ly, 2, lx, ly, 26);
        glow.addColorStop(0, 'rgba(158, 255, 210, 0.7)');
        glow.addColorStop(1, 'rgba(158, 255, 210, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(lx, ly, 26, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#25b874';
        ctx.fillRect(lx - 8, ly - 8, 16, 16);
        ctx.fillStyle = '#ffd166';
        ctx.fillRect(lx - 2, ly - 6, 4, 12);
        ctx.fillRect(lx - 6, ly - 2, 12, 4);
      }
    }

    drawWorld(ctx, cameraX, time, cameraY = 0) {
      ctx.save();
      ctx.translate(-Math.round(cameraX), -Math.round(cameraY));

      // Draw seabed floor ONLY along groundSegments so abyssal gaps are clearly visible
      for (const seg of this.groundSegments) {
        const sx0 = Math.round(seg.x);
        const sw = Math.round(seg.w);
        const sy = Math.round(seg.y);
        ctx.fillStyle = '#091824';
        ctx.fillRect(sx0, sy, sw, 120);
        ctx.fillStyle = '#1b3647';
        ctx.fillRect(sx0, sy, sw, 6);
        ctx.fillStyle = '#48768c';
        ctx.fillRect(sx0, sy, sw, 2);
        // Subtle edge caps at gap drop-offs
        ctx.fillStyle = '#ff758f';
        ctx.fillRect(sx0, sy, 4, 10);
        ctx.fillRect(sx0 + sw - 4, sy, 4, 10);
      }

      this.drawSecretCave(ctx, time);

      for (const p of this.platforms) {
        if (p.isGround || p.invisible) continue;
        const sprite = this.getLedgeSprite(p.w, p.h + 2);
        ctx.drawImage(sprite, p.x, p.y - 1, p.w, p.h + 2);
      }

      for (const h of this.hazards) {
        ctx.fillStyle = '#0d2233';
        ctx.fillRect(h.x + 2, h.y + h.h - 5, h.w - 4, 5);
        for (let bx = h.x + 6; bx < h.x + h.w - 8; bx += 14) {
          ctx.fillStyle = '#3a86ff';
          ctx.fillRect(bx, h.y + h.h - 12, 8, 7);
          ctx.fillStyle = '#90e0ef';
          ctx.fillRect(bx + 2, h.y + h.h - 16, 4, 4);
        }
      }

      for (const g of this.hotGeysers) {
        this.drawHotGeyser(ctx, g, time);
      }

      this.drawPickups(ctx, time);

      const cx = this.chest.x;
      const cy = this.chest.y;
      ctx.fillStyle = 'rgba(4, 12, 20, 0.42)';
      ctx.fillRect(cx + 4, cy + this.chest.h - 2, this.chest.w - 8, 4);
      if (this.chestSprites) {
        const img = this.chest.opened ? this.chestSprites.open : this.chestSprites.closed;
        ctx.drawImage(img, cx, cy, this.chest.w, this.chest.h);
      }

      if (this.arenaLocked && !this.arenaCleared) {
        const bx = this.arenaStartX;
        const pulse = 0.45 + Math.sin(time * 7) * 0.12;
        const grad = ctx.createLinearGradient(0, this.arenaFloorY - 360, 0, this.arenaFloorY);
        grad.addColorStop(0, 'rgba(72, 202, 228, 0)');
        grad.addColorStop(0.3, `rgba(72, 202, 228, ${pulse})`);
        grad.addColorStop(1, `rgba(144, 224, 239, ${pulse + 0.15})`);
        ctx.fillStyle = grad;
        ctx.fillRect(bx - 6, this.arenaFloorY - 360, 12, 360);
      }

      ctx.restore();
    }

    drawForeground(ctx, cameraX, cameraY = 0) {
      const fg = this.assets.get('underwaterForeground');
      if (fg) {
        this.drawHorizontalParallax(ctx, fg, cameraX, cameraY, 1.08, 0.12, 0.16);
      }
    }
  }

  class WreckWardenBoss {
    constructor(assets, audio, SpriteAnimatorClass) {
      this.audio = audio;
      const sheet = assets.get('wreckWardenSheet');
      const altSheet = assets.get('wreckWardenAltSheet');
      this.deathImg = assets.get('wreckWardenDeath');
      this.animator = SpriteAnimatorClass && sheet
        ? new SpriteAnimatorClass(sheet, 5, 6, [6, 6, 6, 6, 6])
        : null;
      this.altAnimator = SpriteAnimatorClass && altSheet
        ? new SpriteAnimatorClass(altSheet, 2, 2, [2, 2])
        : null;
      this.reset();
    }

    reset() {
      this.x = 4720;
      this.y = 1040;
      this.w = 94;
      this.h = 138;
      this.vx = 0;
      this.facing = -1;
      this.maxHp = 24;
      this.hp = 24;
      this.displayHp = 24;
      this.active = false;
      this.defeated = false;
      this.enraged = false;
      this.flashTimer = 0;
      this.attackTimer = 1.6;
      this.attackAnimTimer = 0;
      this.skyStrikeTimer = 2.3;
      this.skyDebris = [];
      this.animTime = 0;
      if (this.animator) {
        this.animator.setState(0, { fps: 6, loop: true, reset: true });
      }
      if (this.altAnimator) {
        this.altAnimator.setState(0, { fps: 6, loop: true, reset: true });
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
      // Spawn high above the visible top of the arena so bubbles descend from top-of-screen
      const topSpawnY = Math.max(20, level.arenaFloorY - 660);
      xs.forEach((mx, i) => {
        this.skyDebris.push({
          x: Math.round(mx - 18),
          y: topSpawnY,
          w: 36,
          h: 36,
          vy: 0,
          telegraphTimer: 0.28 + i * 0.14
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
      game.spawnParticles(this.x, this.y - 68, '#48cae4', 12);

      if (!this.enraged && this.hp <= Math.ceil(this.maxHp * 0.5)) {
        this.enraged = true;
        this.skyStrikeTimer = 0.45;
        this.audio.bossEnrage();
        game.addShake(12, 0.35);
        game.spawnParticles(this.x, this.y - 68, '#48cae4', 22);
        game.spawnFloatingText(this.x, this.y - 144, 'ABYSSAL SURGE!', '#90e0ef');
      }

      if (this.hp <= 0) {
        this.defeated = true;
        this.vx = 0;
        this.flashTimer = 0;
        this.skyDebris = [];
        this.audio.bossSlam();
        game.addShake(14, 0.45);
        game.spawnParticles(this.x, this.y - 55, '#90e0ef', 28);
        game.spawnParticles(this.x, this.y - 75, '#ffd166', 20);
        game.spawnFloatingText(this.x, this.y - 130, 'WRECK WARDEN VANQUISHED!', '#ffd166');
        game.score += 2200;
        game.awardExp(1800, this.x, this.y - 110);
      }
    }

    updateSkyDebris(dt, player, level, game) {
      for (let i = this.skyDebris.length - 1; i >= 0; i--) {
        const m = this.skyDebris[i];
        if (m.telegraphTimer > 0) {
          m.telegraphTimer -= dt;
          if (Math.random() < 0.35) {
            game.spawnParticles(m.x + 18, m.y + 8, '#90e0ef', 1);
          }
          continue;
        }

        m.vy = Math.min(680, m.vy + 980 * dt);
        m.y += m.vy * dt;

        if (rectsOverlap(m, player.getBounds())) {
          player.takeDamage(1, player.x < m.x + m.w * 0.5 ? -1 : 1, game, 'boss');
          game.spawnParticles(m.x + 18, m.y + 18, '#48cae4', 14);
          this.skyDebris.splice(i, 1);
          continue;
        }

        if (m.y + m.h >= level.arenaFloorY) {
          this.audio.hitStone();
          game.addShake(5, 0.12);
          game.spawnParticles(m.x + 18, level.arenaFloorY - 4, '#48cae4', 14);
          this.skyDebris.splice(i, 1);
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
        this.skyDebris = [];
        return;
      }

      if (!this.active) {
        if (player.x >= level.arenaStartX + 70 && player.y >= level.arenaFloorY - 220) {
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
      if (this.attackAnimTimer < 0.35 && Math.abs(dx) > 6) {
        this.facing = dx > 0 ? 1 : -1;
      }
      const speed = this.enraged ? 165 : 115;
      this.vx = Math.abs(dx) > 95 ? (dx > 0 ? 1 : -1) * speed : 0;
      this.x += this.vx * dt;
      this.x = Math.max(level.arenaStartX + 80, Math.min(level.width - 100, this.x));

      this.attackTimer -= dt;
      if (this.attackTimer <= 0) {
        this.attackTimer = this.enraged ? 1.35 : 1.85;
        this.attackAnimTimer = 0.55;
        const muzzleX = this.x + this.facing * 44;
        const muzzleY = this.y - 66;
        const aimX = player.x;
        const aimY = player.y - 30;
        const adx = aimX - muzzleX;
        const ady = aimY - muzzleY;
        const dist = Math.max(1, Math.hypot(adx, ady));
        const orbSpeed = this.enraged ? 320 : 260;
        game.spawnWispOrb(muzzleX, muzzleY, (adx / dist) * orbSpeed, (ady / dist) * orbSpeed, false);
        this.audio.wispShot();

        // Direct close-range claw/slam hitbox when player is right in front of the boss
        const strikeBox = {
          x: this.facing === 1 ? this.x + 12 : this.x - 112,
          y: this.y - 104,
          w: 100,
          h: 104
        };
        if (rectsOverlap(strikeBox, player.getBounds())) {
          player.takeDamage(1, this.facing, game, 'boss');
        }
      }

      if (this.enraged) {
        this.skyStrikeTimer -= dt;
        if (this.skyStrikeTimer <= 0) {
          this.skyStrikeTimer = 2.5;
          this.spawnSkySalvo(player, level);
          this.audio.flameJet();
        }
      }
      this.updateSkyDebris(dt, player, level, game);

      const atkBox = player.getAttackBox();
      if (atkBox && !player.attackHitIds.has('boss') && rectsOverlap(atkBox, this.getBounds())) {
        player.attackHitIds.add('boss');
        const dmg = player.getSwordDamage(game, this.x, this.y - 70);
        this.takeDamage(dmg, game);
        if (dmg > 1) {
          game.spawnFloatingText(this.x, this.y - 110, `-${dmg}`, '#90e0ef');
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

      if (this.altAnimator) {
        this.altAnimator.setState(this.enraged ? 1 : 0, { fps: 7, loop: true });
        this.altAnimator.update(dt);
      }
    }

    draw(ctx, cameraX, time, cameraY = 0) {
      const sx = Math.round(this.x - cameraX);
      const sy = Math.round(this.y - cameraY);
      const flash = this.flashTimer > 0;

      if (this.defeated) {
        ctx.save();
        ctx.fillStyle = 'rgba(4, 12, 20, 0.45)';
        ctx.fillRect(sx - 76, sy - 2, 152, 5);
        if (this.deathImg) {
          const targetH = 128;
          const scale = targetH / Math.max(1, this.deathImg.height);
          const dw = Math.round(this.deathImg.width * scale);
          const dh = Math.round(targetH);
          ctx.translate(sx, sy);
          if (this.facing === -1) ctx.scale(-1, 1);
          ctx.drawImage(this.deathImg, Math.round(-dw * 0.5), -dh + 4, dw, dh);
        } else {
          ctx.fillStyle = '#0e283b';
          ctx.fillRect(sx - 48, sy - 28, 96, 24);
          ctx.fillStyle = '#1b4965';
          ctx.fillRect(sx - 42, sy - 24, 84, 16);
          ctx.fillStyle = '#90e0ef';
          ctx.fillRect(sx - 12, sy - 20, 24, 6);
        }
        ctx.restore();
        return;
      }

      if (this.animator && this.animator.draw(ctx, sx, sy, 0.52, this.facing === 1, flash)) {
        // Rendered active sprite frame
      } else if (this.altAnimator && this.altAnimator.draw(ctx, sx, sy, 0.46, this.facing === 1, flash)) {
        // Rendered secondary sprite frame
      } else {
        ctx.save();
        ctx.translate(sx, sy);
        ctx.fillStyle = flash ? '#ffffff' : '#1b4965';
        ctx.fillRect(-44, -124, 88, 124);
        ctx.fillStyle = flash ? '#ffffff' : '#48cae4';
        ctx.fillRect(-14, -84, 28, 20);
        ctx.restore();
      }

      for (const m of this.skyDebris) {
        const mx = Math.round(m.x - cameraX);
        const my = Math.round(m.y - cameraY);
        const r = Math.round(m.w * 0.5);
        if (m.telegraphTimer > 0) {
          const blink = Math.floor((time || this.animTime) * 24) % 2 === 0;
          ctx.strokeStyle = blink ? '#caf0f8' : '#48cae4';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(mx + r, my + r, r - 4, 0, Math.PI * 2);
          ctx.stroke();
          continue;
        }
        ctx.fillStyle = 'rgba(72, 202, 228, 0.35)';
        ctx.beginPath();
        ctx.arc(mx + r, my + r, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#90e0ef';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(mx + r - 6, my + r - 8, 4, 4);
      }
    }
  }

  window.Stage5 = {
    UnderwaterTrenchLevel,
    WreckWardenBoss
  };
})();
