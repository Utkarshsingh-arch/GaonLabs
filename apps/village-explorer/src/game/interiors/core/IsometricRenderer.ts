import Phaser from 'phaser';
import { InteriorTheme } from './InteriorDefinition';

/**
 * Generates crisp Scene-3-style 2.5D isometric procedural pixel-art assets
 * (nearest-neighbour Canvas 2D) for:
 * - Overworld exterior industrial/research facility buildings
 * - Theme-specific diamond isometric floor tiles (64x32)
 * - 3D isometric walls with visible top thickness, panels & industrial windows
 * - Multi-sided isometric machinery, conveyors, vats, turbines, greenhouses, cranes & props
 */
export function generateIsometricAssets(scene: Phaser.Scene): void {
  const makeSprite = (
    key: string,
    w: number,
    h: number,
    draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void
  ) => {
    if (scene.textures.exists(key)) return;
    const c = scene.textures.createCanvas(key, w, h);
    if (!c) return;
    const ctx = c.getContext();
    ctx.imageSmoothingEnabled = false;
    draw(ctx, w, h);
    c.refresh();
  };

  // =========================================================================
  // 1. PRIMITIVES FOR TRUE 2.5D ISOMETRIC PIXEL-ART VOLUMES
  // =========================================================================
  const fillDiamond = (
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    tw: number,
    th: number,
    fill: string,
    stroke?: string
  ) => {
    ctx.beginPath();
    ctx.moveTo(cx, cy - th / 2);
    ctx.lineTo(cx + tw / 2, cy);
    ctx.lineTo(cx, cy + th / 2);
    ctx.lineTo(cx - tw / 2, cy);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  };

  const drawIsoBox = (
    ctx: CanvasRenderingContext2D,
    cx: number,
    baseY: number,
    rx: number,
    ry: number,
    height: number,
    topColor: string,
    leftColor: string,
    rightColor: string,
    outline = '#1e293b'
  ) => {
    // Ground contact shadow
    ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
    ctx.beginPath();
    ctx.moveTo(cx, baseY - ry);
    ctx.lineTo(cx + rx + 5, baseY + 2);
    ctx.lineTo(cx, baseY + ry + 5);
    ctx.lineTo(cx - rx - 3, baseY + 2);
    ctx.closePath();
    ctx.fill();

    const topY = baseY - height;
    // Top face
    ctx.beginPath();
    ctx.moveTo(cx, topY - ry);
    ctx.lineTo(cx + rx, topY);
    ctx.lineTo(cx, topY + ry);
    ctx.lineTo(cx - rx, topY);
    ctx.closePath();
    ctx.fillStyle = topColor;
    ctx.fill();

    // Left visible face
    ctx.beginPath();
    ctx.moveTo(cx - rx, topY);
    ctx.lineTo(cx, topY + ry);
    ctx.lineTo(cx, baseY + ry);
    ctx.lineTo(cx - rx, baseY);
    ctx.closePath();
    ctx.fillStyle = leftColor;
    ctx.fill();

    // Right visible face
    ctx.beginPath();
    ctx.moveTo(cx + rx, topY);
    ctx.lineTo(cx, topY + ry);
    ctx.lineTo(cx, baseY + ry);
    ctx.lineTo(cx + rx, baseY);
    ctx.closePath();
    ctx.fillStyle = rightColor;
    ctx.fill();

    // Crisp pixel edges
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx, topY - ry);
    ctx.lineTo(cx + rx, topY);
    ctx.lineTo(cx, topY + ry);
    ctx.lineTo(cx - rx, topY);
    ctx.closePath();
    ctx.moveTo(cx - rx, topY);
    ctx.lineTo(cx - rx, baseY);
    ctx.lineTo(cx, baseY + ry);
    ctx.lineTo(cx + rx, baseY);
    ctx.lineTo(cx + rx, topY);
    ctx.moveTo(cx, topY + ry);
    ctx.lineTo(cx, baseY + ry);
    ctx.stroke();
  };

  const drawIsoCylinder = (
    ctx: CanvasRenderingContext2D,
    cx: number,
    baseY: number,
    rx: number,
    ry: number,
    height: number,
    bodyLight: string,
    bodyDark: string,
    capColor: string
  ) => {
    // Shadow
    ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
    ctx.beginPath();
    ctx.ellipse(cx + 3, baseY + 2, rx + 4, ry + 2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Body cylinder
    const grad = ctx.createLinearGradient(cx - rx, baseY, cx + rx, baseY);
    grad.addColorStop(0, bodyDark);
    grad.addColorStop(0.35, bodyLight);
    grad.addColorStop(1, bodyDark);
    ctx.fillStyle = grad;
    ctx.fillRect(cx - rx, baseY - height, rx * 2, height);

    ctx.beginPath();
    ctx.ellipse(cx, baseY, rx, ry, 0, 0, Math.PI);
    ctx.fill();
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Top cap
    ctx.beginPath();
    ctx.ellipse(cx, baseY - height, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = capColor;
    ctx.fill();
    ctx.stroke();
  };

  // =========================================================================
  // 2. THEME-DISTINCT ISOMETRIC FLOOR TILES (64x32 Diamond) & WALLS
  // =========================================================================
  const themes: Record<
    InteriorTheme,
    { floorA: string; floorB: string; gridLine: string; accent: string; wallTop: string; wallLeft: string; wallRight: string }
  > = {
    mill: {
      floorA: '#d6c7b2',
      floorB: '#cabaa3',
      gridLine: '#b29e83',
      accent: '#f59e0b',
      wallTop: '#9a3412',
      wallLeft: '#d97706',
      wallRight: '#b45309',
    },
    water: {
      floorA: '#cbd5e1',
      floorB: '#bfdbfe',
      gridLine: '#94a3b8',
      accent: '#0284c7',
      wallTop: '#0369a1',
      wallLeft: '#e2e8f0',
      wallRight: '#cbd5e1',
    },
    power: {
      floorA: '#94a3b8',
      floorB: '#8695a8',
      gridLine: '#64748b',
      accent: '#eab308',
      wallTop: '#334155',
      wallLeft: '#64748b',
      wallRight: '#475569',
    },
    agri: {
      floorA: '#d9f99d',
      floorB: '#bef264',
      gridLine: '#84cc16',
      accent: '#15803d',
      wallTop: '#166534',
      wallLeft: '#dcfce7',
      wallRight: '#bbf7d0',
    },
    dairy: {
      floorA: '#f8fafc',
      floorB: '#e0f2fe',
      gridLine: '#bae6fd',
      accent: '#0ea5e9',
      wallTop: '#0284c7',
      wallLeft: '#f1f5f9',
      wallRight: '#e2e8f0',
    },
    textile: {
      floorA: '#fef3c7',
      floorB: '#fde68a',
      gridLine: '#d97706',
      accent: '#be185d',
      wallTop: '#9d174d',
      wallLeft: '#fce7f3',
      wallRight: '#fbcfe8',
    },
    construction: {
      floorA: '#d6d3d1',
      floorB: '#c7c2bd',
      gridLine: '#a8a29e',
      accent: '#ea580c',
      wallTop: '#c2410c',
      wallLeft: '#e7e5e4',
      wallRight: '#d6d3d1',
    },
  };

  (Object.keys(themes) as InteriorTheme[]).forEach((theme) => {
    const pal = themes[theme];
    makeSprite(`iso_floor_${theme}_a`, 64, 32, (ctx) => {
      fillDiamond(ctx, 32, 16, 62, 30, pal.floorA, pal.gridLine);
      // Subtle isometric surface rivet/texture speckle
      ctx.fillStyle = pal.gridLine;
      ctx.fillRect(28, 12, 2, 1);
      ctx.fillRect(38, 18, 2, 1);
    });
    makeSprite(`iso_floor_${theme}_b`, 64, 32, (ctx) => {
      fillDiamond(ctx, 32, 16, 62, 30, pal.floorB, pal.gridLine);
      ctx.fillStyle = pal.accent;
      ctx.globalAlpha = 0.28;
      ctx.fillRect(29, 15, 6, 2);
      ctx.globalAlpha = 1;
    });

    // North-West facing isometric wall segment (32px right-down)
    makeSprite(`iso_wall_nw_${theme}`, 36, 72, (ctx) => {
      // Wall prism slanting along NE-SW edge (left-to-center-up)
      ctx.fillStyle = pal.wallLeft;
      ctx.beginPath();
      ctx.moveTo(2, 54);
      ctx.lineTo(34, 38);
      ctx.lineTo(34, 6);
      ctx.lineTo(2, 22);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#1e293b';
      ctx.stroke();
      // Top bevel thickness
      ctx.fillStyle = pal.wallTop;
      ctx.beginPath();
      ctx.moveTo(2, 22);
      ctx.lineTo(34, 6);
      ctx.lineTo(36, 9);
      ctx.lineTo(4, 25);
      ctx.closePath();
      ctx.fill();
      // Industrial stripe/window trim
      ctx.fillStyle = pal.accent;
      ctx.beginPath();
      ctx.moveTo(4, 48);
      ctx.lineTo(33, 33);
      ctx.lineTo(33, 37);
      ctx.lineTo(4, 52);
      ctx.closePath();
      ctx.fill();
      // Sunlit glass window cutout
      ctx.fillStyle = '#bae6fd';
      ctx.beginPath();
      ctx.moveTo(10, 34);
      ctx.lineTo(26, 26);
      ctx.lineTo(26, 16);
      ctx.lineTo(10, 24);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#334155';
      ctx.stroke();
    });

    // North-East facing isometric wall segment (sloping downward-right)
    makeSprite(`iso_wall_ne_${theme}`, 36, 72, (ctx) => {
      ctx.fillStyle = pal.wallRight;
      ctx.beginPath();
      ctx.moveTo(2, 38);
      ctx.lineTo(34, 54);
      ctx.lineTo(34, 22);
      ctx.lineTo(2, 6);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#1e293b';
      ctx.stroke();
      ctx.fillStyle = pal.wallTop;
      ctx.beginPath();
      ctx.moveTo(2, 6);
      ctx.lineTo(34, 22);
      ctx.lineTo(32, 25);
      ctx.lineTo(0, 9);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = pal.accent;
      ctx.beginPath();
      ctx.moveTo(3, 34);
      ctx.lineTo(33, 49);
      ctx.lineTo(33, 53);
      ctx.lineTo(3, 38);
      ctx.closePath();
      ctx.fill();
    });
  });

  // =========================================================================
  // 3. ISOMETRIC MACHINERY, PRODUCTION UNITS, PIPES & PROPS
  // =========================================================================
  makeSprite('iso_mach_hopper', 76, 86, (ctx) => {
    drawIsoCylinder(ctx, 38, 70, 22, 11, 38, '#fcd34d', '#b45309', '#fef08a');
    // Steel support struts + funnel spout
    ctx.fillStyle = '#475569';
    ctx.fillRect(22, 60, 4, 14);
    ctx.fillRect(50, 60, 4, 14);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(32, 64, 12, 8);
  });

  makeSprite('iso_mach_cleaner', 80, 82, (ctx) => {
    drawIsoBox(ctx, 40, 64, 26, 14, 34, '#38bdf8', '#0284c7', '#0369a1');
    // Vibrating sieve chute
    drawIsoBox(ctx, 40, 32, 18, 9, 8, '#bae6fd', '#7dd3fc', '#0ea5e9');
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(26, 48, 8, 5);
  });

  makeSprite('iso_mach_mill', 84, 92, (ctx) => {
    drawIsoBox(ctx, 42, 72, 28, 15, 42, '#f97316', '#c2410c', '#9a3412');
    // Overhead cyclone cone + motor shaft
    drawIsoCylinder(ctx, 42, 34, 14, 7, 18, '#e2e8f0', '#64748b', '#cbd5e1');
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(46, 52, 6, 4);
  });

  makeSprite('iso_mach_conveyor', 84, 58, (ctx) => {
    drawIsoBox(ctx, 42, 46, 30, 14, 12, '#334155', '#475569', '#1e293b');
    // Yellow hazard chevron stripes & rollers
    ctx.fillStyle = '#facc15';
    for (let i = -2; i <= 2; i++) {
      ctx.fillRect(40 + i * 9, 27 + Math.abs(i) * 2, 4, 2);
    }
    // Rice/product sacks riding belt
    drawIsoBox(ctx, 36, 26, 9, 5, 7, '#fef3c7', '#fde68a', '#d97706');
    drawIsoBox(ctx, 50, 32, 8, 4, 6, '#ffffff', '#e2e8f0', '#cbd5e1');
  });

  makeSprite('iso_mach_scale', 68, 72, (ctx) => {
    drawIsoBox(ctx, 34, 58, 22, 11, 8, '#cbd5e1', '#94a3b8', '#64748b');
    // Upright digital dial column
    drawIsoBox(ctx, 48, 50, 6, 4, 30, '#334155', '#1e293b', '#0f172a');
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(44, 20, 9, 6);
  });

  makeSprite('iso_mach_packager', 80, 82, (ctx) => {
    drawIsoBox(ctx, 40, 66, 26, 13, 32, '#4ade80', '#16a34a', '#15803d');
    drawIsoBox(ctx, 40, 36, 16, 8, 12, '#e2e8f0', '#cbd5e1', '#94a3b8');
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(28, 54, 10, 6);
  });

  makeSprite('iso_mach_clarifier', 86, 86, (ctx) => {
    drawIsoCylinder(ctx, 43, 68, 30, 15, 26, '#94a3b8', '#475569', '#0284c7');
    // Rotating scraper bridge across circular tank
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(16, 42);
    ctx.lineTo(70, 42);
    ctx.stroke();
  });

  makeSprite('iso_mach_filter', 80, 80, (ctx) => {
    drawIsoBox(ctx, 40, 64, 26, 13, 28, '#38bdf8', '#0ea5e9', '#0369a1');
    // Layered sand/gravel/charcoal cut-window visible on front-left!
    ctx.fillStyle = '#fde68a';
    ctx.fillRect(22, 42, 12, 5);
    ctx.fillStyle = '#9ca3af';
    ctx.fillRect(22, 47, 12, 5);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(22, 52, 12, 5);
  });

  makeSprite('iso_mach_tank', 76, 94, (ctx) => {
    drawIsoCylinder(ctx, 38, 76, 22, 11, 48, '#e2e8f0', '#94a3b8', '#f8fafc');
    // Level sight-glass gauge
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(36, 36, 4, 30);
    ctx.strokeStyle = '#0f172a';
    ctx.strokeRect(36, 36, 4, 30);
  });

  makeSprite('iso_mach_turbine', 86, 86, (ctx) => {
    drawIsoCylinder(ctx, 43, 68, 25, 13, 30, '#f59e0b', '#b45309', '#fde68a');
    drawIsoBox(ctx, 28, 66, 14, 8, 22, '#64748b', '#475569', '#334155');
    // Copper coils highlight
    ctx.fillStyle = '#fb923c';
    ctx.fillRect(34, 44, 18, 6);
  });

  makeSprite('iso_mach_generator', 84, 84, (ctx) => {
    drawIsoBox(ctx, 42, 66, 28, 14, 32, '#10b981', '#059669', '#047857');
    drawIsoCylinder(ctx, 32, 56, 10, 6, 16, '#fbbf24', '#d97706', '#fef08a');
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(46, 46, 10, 7);
  });

  makeSprite('iso_mach_console', 72, 72, (ctx) => {
    drawIsoBox(ctx, 36, 58, 22, 11, 22, '#334155', '#1e293b', '#0f172a');
    // Glowing monitor gauges
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(22, 32, 12, 8);
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(38, 34, 8, 6);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(22, 42, 5, 3);
  });

  makeSprite('iso_mach_greenhouse', 86, 84, (ctx) => {
    drawIsoBox(ctx, 43, 68, 28, 14, 14, '#78350f', '#451a03', '#713f12');
    // Translucent glass roof frame + emerald crops inside
    drawIsoBox(ctx, 43, 54, 26, 13, 22, 'rgba(186,230,253,0.72)', 'rgba(125,211,252,0.55)', 'rgba(56,189,248,0.65)', '#0284c7');
    ctx.fillStyle = '#22c55e';
    for (let gx = 28; gx <= 54; gx += 7) {
      ctx.fillRect(gx, 52, 4, 7);
    }
  });

  makeSprite('iso_mach_soil_bench', 76, 74, (ctx) => {
    drawIsoBox(ctx, 38, 60, 24, 12, 20, '#f8fafc', '#cbd5e1', '#94a3b8');
    // Colourful test tubes & pH vials
    const cols = ['#ef4444', '#f59e0b', '#22c55e', '#3b82f6'];
    cols.forEach((c, i) => {
      ctx.fillStyle = c;
      ctx.fillRect(26 + i * 7, 30, 4, 11);
    });
  });

  makeSprite('iso_mach_pasteurizer', 84, 86, (ctx) => {
    drawIsoBox(ctx, 42, 68, 26, 13, 32, '#e0f2fe', '#93c5fd', '#60a5fa');
    // Steel heat-exchanger plates + red hot pipe + blue cold pipe
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(18, 42, 8, 4);
    ctx.fillStyle = '#0ea5e9';
    ctx.fillRect(56, 46, 8, 4);
  });

  makeSprite('iso_mach_loom', 86, 82, (ctx) => {
    drawIsoBox(ctx, 43, 66, 28, 14, 24, '#f59e0b', '#b45309', '#92400e');
    // Stretched vertical warp threads & coloured cloth strip
    ctx.fillStyle = '#ec4899';
    ctx.fillRect(24, 34, 24, 12);
    ctx.fillStyle = '#fef3c7';
    for (let x = 25; x < 48; x += 4) ctx.fillRect(x, 34, 1, 12);
  });

  makeSprite('iso_mach_dye_vat', 76, 80, (ctx) => {
    drawIsoCylinder(ctx, 38, 66, 23, 12, 26, '#c084fc', '#7e22ce', '#db2777');
    ctx.fillStyle = '#f472b6';
    ctx.fillRect(32, 34, 12, 4);
  });

  makeSprite('iso_mach_crane', 92, 116, (ctx) => {
    drawIsoBox(ctx, 46, 102, 22, 11, 16, '#78716c', '#57534e', '#44403c');
    // Tall lattice tower + bright safety yellow boom
    ctx.fillStyle = '#eab308';
    ctx.fillRect(42, 24, 8, 70);
    ctx.fillRect(12, 24, 68, 6);
    ctx.strokeStyle = '#854d0e';
    ctx.strokeRect(42, 24, 8, 70);
    // Hanging hook cable + beam load
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(22, 30, 2, 24);
    drawIsoBox(ctx, 23, 64, 10, 5, 6, '#fb923c', '#ea580c', '#c2410c');
  });

  makeSprite('iso_mach_mixer', 78, 82, (ctx) => {
    drawIsoBox(ctx, 39, 68, 22, 11, 12, '#475569', '#334155', '#1e293b');
    drawIsoCylinder(ctx, 39, 54, 18, 9, 24, '#fb923c', '#ea580c', '#fdba74');
  });

  makeSprite('iso_mach_bridge_rig', 88, 78, (ctx) => {
    drawIsoBox(ctx, 44, 64, 30, 14, 12, '#94a3b8', '#64748b', '#475569');
    // Triangle truss arch above test rig
    ctx.strokeStyle = '#f97316';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(18, 52);
    ctx.lineTo(34, 30);
    ctx.lineTo(54, 30);
    ctx.lineTo(70, 52);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(34, 30);
    ctx.lineTo(44, 52);
    ctx.lineTo(54, 30);
    ctx.stroke();
  });

  makeSprite('iso_prop_crates', 64, 62, (ctx) => {
    drawIsoBox(ctx, 32, 50, 18, 9, 16, '#fde68a', '#d97706', '#b45309');
    drawIsoBox(ctx, 26, 35, 11, 6, 10, '#fef3c7', '#f59e0b', '#d97706');
  });

  makeSprite('iso_exit_mat', 68, 42, (ctx) => {
    fillDiamond(ctx, 34, 21, 60, 28, '#10b981', '#065f46');
    fillDiamond(ctx, 34, 21, 44, 20, '#a7f3d0', '#059669');
  });

  // =========================================================================
  // 4. DISTINCT OVERWORLD EXTERIOR FACILITY BUILDINGS (Placed in VillageScene)
  // =========================================================================
  const drawExteriorShell = (
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    wallCol: string,
    shadeCol: string,
    roofCol: string,
    trimCol: string,
    label: string
  ) => {
    // Ground shadow
    ctx.fillStyle = 'rgba(15, 23, 15, 0.28)';
    ctx.fillRect(10, h - 18, w - 20, 14);

    // Main factory walls
    ctx.fillStyle = wallCol;
    ctx.fillRect(16, 46, w - 32, h - 62);
    ctx.fillStyle = shadeCol;
    ctx.fillRect(w - 42, 46, 26, h - 62);

    // Saw-tooth / industrial metal roof
    ctx.fillStyle = roofCol;
    ctx.fillRect(10, 24, w - 20, 26);
    ctx.fillStyle = trimCol;
    ctx.fillRect(10, 46, w - 20, 5);

    // Industrial double steel entrance bay
    const doorX = Math.floor(w / 2) - 18;
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(doorX, h - 48, 36, 32);
    ctx.fillStyle = '#475569';
    ctx.fillRect(doorX + 3, h - 45, 14, 28);
    ctx.fillRect(doorX + 19, h - 45, 14, 28);
    // Warm welcoming floor ramp
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(doorX - 4, h - 16, 44, 4);

    // Signboard banner above door
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(28, 52, w - 56, 15);
    ctx.strokeStyle = trimCol;
    ctx.strokeRect(28, 52, w - 56, 15);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 9px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, w / 2, 63);
  };

  makeSprite('bldg_fac_rice_mill', 164, 132, (ctx, w, h) => {
    drawExteriorShell(ctx, w, h, '#fef3c7', '#fde68a', '#b45309', '#f59e0b', 'RICE MILL');
    // Grain silo tower on right side!
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(w - 34, 10, 22, h - 26);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(w - 18, 10, 6, h - 26);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(w - 36, 8, 26, 6);
  });

  makeSprite('bldg_fac_water_treatment', 164, 132, (ctx, w, h) => {
    drawExteriorShell(ctx, w, h, '#e2e8f0', '#cbd5e1', '#0369a1', '#38bdf8', 'WATER PLANT');
    // Overhead cylindrical clarifier dome
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(24, 10, 32, 18);
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(22, 8, 36, 5);
  });

  makeSprite('bldg_fac_power_station', 164, 132, (ctx, w, h) => {
    drawExteriorShell(ctx, w, h, '#64748b', '#475569', '#334155', '#facc15', 'POWER GRID');
    // Dual cooling stack & rooftop solar array
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(24, 6, 14, 24);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(22, 6, 18, 4);
    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(w - 64, 12, 40, 14);
  });

  makeSprite('bldg_fac_agri_research', 164, 132, (ctx, w, h) => {
    drawExteriorShell(ctx, w, h, '#ecfdf5', '#d1fae5', '#15803d', '#4ade80', 'AGRI LAB');
    // Glass greenhouse wing on left!
    ctx.fillStyle = '#bae6fd';
    ctx.fillRect(14, 28, 38, 22);
    ctx.strokeStyle = '#166534';
    ctx.strokeRect(14, 28, 38, 22);
  });

  makeSprite('bldg_fac_dairy_plant', 164, 132, (ctx, w, h) => {
    drawExteriorShell(ctx, w, h, '#f8fafc', '#e2e8f0', '#0284c7', '#7dd3fc', 'DAIRY PLANT');
    // Stainless steel milk silo twin domes
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(w - 42, 8, 14, 28);
    ctx.fillRect(w - 24, 8, 14, 28);
  });

  makeSprite('bldg_fac_textile_factory', 164, 132, (ctx, w, h) => {
    drawExteriorShell(ctx, w, h, '#fdf2f8', '#fce7f3', '#9d174d', '#f472b6', 'TEXTILE MILL');
    // Bright skylight windows along sawtooth roof
    ctx.fillStyle = '#bae6fd';
    for (let x = 26; x <= w - 42; x += 28) {
      ctx.fillRect(x, 28, 18, 10);
    }
  });

  makeSprite('bldg_fac_construction_site', 164, 136, (ctx, w, h) => {
    // Open engineering yard + modular shed + yellow tower crane!
    ctx.fillStyle = 'rgba(15, 23, 15, 0.25)';
    ctx.fillRect(10, h - 18, w - 20, 14);
    ctx.fillStyle = '#d6d3d1';
    ctx.fillRect(18, 62, w - 36, h - 78);
    ctx.fillStyle = '#ea580c';
    ctx.fillRect(14, 48, w - 28, 14);
    // Yellow Crane Mast rising above site!
    ctx.fillStyle = '#eab308';
    ctx.fillRect(w - 38, 6, 8, h - 28);
    ctx.fillRect(28, 6, w - 58, 6);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(26, 66, w - 52, 14);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 8px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ENG. SITE', w / 2, 76);
  });
}
