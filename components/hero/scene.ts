import {
  AmbientLight,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  DirectionalLight,
  ExtrudeGeometry,
  Group,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PCFShadowMap,
  Path,
  PerspectiveCamera,
  PlaneGeometry,
  Raycaster,
  Scene,
  ShadowMaterial,
  Shape,
  ShapeGeometry,
  SRGBColorSpace,
  Vector2,
  WebGLRenderer,
} from "three";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import { DEPLOY_ORDER, PAGE, RADIUS, TILES, type Palette, type TileSpec } from "./tiles";

/* The hero scene: one page assembled from independent tiles, the way a micro-frontend shell works.
   The portrait in the HTML turns into the first tile, the rest fly in and dock, and from then on
   tiles lift out and ship a new version while the others stay put. Scrolling pulls the page apart. */

export type HeroScene = { setPlaying: (playing: boolean) => void; destroy: () => void };

type Options = {
  stage: HTMLElement;
  canvas: HTMLCanvasElement;
  portrait: HTMLImageElement;
  onLive: () => void;
  onLost: () => void;
};

const THICKNESS = 0.2;
const BEVEL = 0.05;
const PAGE_Z = -0.32; // front face of the backplate
const PX = 110; // texture pixels per unit
const VIEW_W = 11.3; // units across the stage
const FOV = 26;
const REST = { rx: -0.4, ry: -0.5, rz: -0.03, y: 0.55 };

function readPalette(): Palette {
  const css = getComputedStyle(document.documentElement);
  const get = (name: string) => css.getPropertyValue(name).trim();
  return {
    surface: get("--surface"),
    surface2: get("--surface-2"),
    border: get("--border"),
    text: get("--text"),
    muted: get("--muted"),
    accent: get("--accent"),
    accentInk: get("--accent-ink"),
  };
}

function roundedRect<T extends Path>(path: T, w: number, h: number, r: number): T {
  const x = -w / 2;
  const y = -h / 2;
  path.moveTo(x + r, y);
  path.lineTo(x + w - r, y);
  path.absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false);
  path.lineTo(x + w, y + h - r);
  path.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false);
  path.lineTo(x + r, y + h);
  path.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false);
  path.lineTo(x, y + r);
  path.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);
  return path;
}

// A slab whose front face sits at z = 0 and whose caps are mapped 0..1 across the full width and height.
function slab(w: number, h: number, depth: number) {
  const geometry = new ExtrudeGeometry(roundedRect(new Shape(), w, h, RADIUS), {
    depth: depth - BEVEL * 2,
    bevelThickness: BEVEL,
    bevelSize: BEVEL,
    bevelOffset: -BEVEL,
    bevelSegments: 3,
    curveSegments: 8,
  });
  geometry.translate(0, 0, BEVEL - depth);
  const pos = geometry.attributes.position;
  const uv = geometry.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / w + 0.5, pos.getY(i) / h + 0.5);
  return geometry;
}

function canvasTexture(w: number, h: number, scale: number) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return { canvas, ctx: canvas.getContext("2d")!, texture, scale };
}

type Tile = {
  spec: TileSpec;
  mesh: Mesh;
  face: ReturnType<typeof canvasTexture>;
  cap: MeshBasicMaterial;
  side: MeshStandardMaterial;
  glow: MeshBasicMaterial;
  home: Vector2;
  version: number;
  fresh: boolean;
  busy: boolean;
  // Animated by GSAP, composed in render().
  lift: number;
  hover: number;
  fly: { x: number; y: number; z: number };
  flip: number;
};

export async function createHeroScene({ stage, canvas, portrait, onLive, onLost }: Options): Promise<HeroScene> {
  const mono = getComputedStyle(document.documentElement).getPropertyValue("--font-geist-mono").trim() || "monospace";
  // A plain copy of the file the browser picked. The element itself reports sizes scaled by its srcset density.
  const photo = new Image();
  photo.src = portrait.currentSrc || portrait.src;
  await Promise.all([
    photo.decode(),
    document.fonts.load(`500 16px ${mono}`).catch(() => {}),
    document.fonts.load(`600 16px ${mono}`).catch(() => {}),
  ]);

  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "low-power" });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  const maxAnisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  let palette = readPalette();
  const scene = new Scene();
  const camera = new PerspectiveCamera(FOV, 1, 1, 200);
  const rig = new Group();
  scene.add(rig);

  const ambient = new AmbientLight(0xffffff, 1.4);
  const key = new DirectionalLight(0xffffff, 3);
  key.position.set(-5, 9, 12);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.radius = 5;
  key.shadow.bias = -0.0015;
  Object.assign(key.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 40 });
  scene.add(ambient, key);

  /* Backplate: the shell, with an empty slot drawn where each tile docks. */
  const plateW = PAGE.w + 0.7;
  const plateH = PAGE.h + 0.7;
  const plateFace = canvasTexture(plateW, plateH, 90);
  plateFace.texture.anisotropy = maxAnisotropy;
  const plateCap = new MeshBasicMaterial({ map: plateFace.texture, transparent: true });
  const plateSide = new MeshStandardMaterial({ roughness: 0.6, transparent: true });
  const plate = new Mesh(slab(plateW, plateH, 0.16), [plateCap, plateSide]);
  plate.position.z = PAGE_Z;
  const shadowMaterial = new ShadowMaterial({ transparent: true });
  const shadowPlane = new Mesh(new PlaneGeometry(PAGE.w + 0.5, PAGE.h + 0.5), shadowMaterial);
  shadowPlane.position.z = PAGE_Z + 0.01;
  shadowPlane.receiveShadow = true;
  rig.add(plate, shadowPlane);

  /* Tiles */
  const tiles: Tile[] = TILES.map((spec) => {
    const face = canvasTexture(spec.w, spec.h, spec.paint ? PX : 164);
    face.texture.anisotropy = maxAnisotropy;
    const cap = new MeshBasicMaterial({ map: face.texture, transparent: true });
    const side = new MeshStandardMaterial({ roughness: 0.45, transparent: true });
    const mesh = new Mesh(slab(spec.w, spec.h, THICKNESS), [cap, side]);
    mesh.castShadow = true;
    const home = new Vector2(spec.x + spec.w / 2 - PAGE.w / 2, PAGE.h / 2 - spec.y - spec.h / 2);

    const ring = roundedRect(new Shape(), spec.w + 0.1, spec.h + 0.1, RADIUS + 0.05);
    ring.holes.push(roundedRect(new Path(), spec.w - 0.06, spec.h - 0.06, RADIUS - 0.03));
    const glow = new MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
    const glowMesh = new Mesh(new ShapeGeometry(ring, 8), glow);
    glowMesh.position.set(home.x, home.y, PAGE_Z + 0.03);

    rig.add(mesh, glowMesh);
    const tile: Tile = {
      spec, mesh, face, cap, side, glow, home,
      version: 3 + spec.id.length,
      fresh: false, busy: false, lift: 0, hover: 0, fly: { x: 0, y: 0, z: 0 }, flip: 0,
    };
    mesh.userData.tile = tile;
    return tile;
  });
  const byId = new Map(tiles.map((tile) => [tile.spec.id, tile]));
  const profile = byId.get("profile")!;
  const others = tiles.filter((tile) => tile !== profile);

  /* Guide lines from each slot to its lifted tile, like an exploded drawing. */
  const guidePositions = new BufferAttribute(new Float32Array(tiles.length * 4 * 2 * 3), 3);
  const guides = new LineSegments(new BufferGeometry().setAttribute("position", guidePositions), new LineBasicMaterial({ transparent: true, opacity: 0 }));
  guides.frustumCulled = false;
  rig.add(guides);

  function paintTile(tile: Tile) {
    const { ctx, canvas: c, texture, scale } = tile.face;
    const { w, h, paint } = tile.spec;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (paint) {
      ctx.fillStyle = palette.surface;
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.scale(scale, scale);
      paint({ ctx, w, h, c: palette, mono, version: tile.version, fresh: tile.fresh });
    } else {
      // Same crop as the square portrait on the page.
      const size = Math.min(photo.naturalWidth, photo.naturalHeight);
      ctx.drawImage(photo, (photo.naturalWidth - size) / 2, (photo.naturalHeight - size) / 2, size, size, 0, 0, c.width, c.height);
    }
    texture.needsUpdate = true;
  }

  function paintPlate() {
    const { ctx, canvas: c, texture, scale } = plateFace;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = palette.surface2;
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.scale(scale, scale);
    ctx.translate(0.35, 0.35);
    ctx.strokeStyle = palette.muted;
    ctx.globalAlpha = 0.5;
    ctx.lineWidth = 0.03;
    ctx.setLineDash([0.14, 0.1]);
    for (const { x, y, w, h } of TILES) {
      ctx.beginPath();
      ctx.roundRect(x + 0.05, y + 0.05, w - 0.1, h - 0.1, RADIUS);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    texture.needsUpdate = true;
  }

  function applyPalette() {
    palette = readPalette();
    const light = document.documentElement.dataset.theme === "light";
    const edge = new Color(palette.border).lerp(new Color(palette.text), light ? 0 : 0.16);
    for (const tile of tiles) {
      tile.side.color.copy(edge);
      tile.side.emissive.set(palette.accent);
      tile.side.emissiveIntensity = 0;
      tile.glow.color.set(palette.accent);
      paintTile(tile);
    }
    plateSide.color.copy(edge);
    guides.material.color.set(palette.accent);
    shadowMaterial.opacity = light ? 0.16 : 0.5;
    paintPlate();
  }
  applyPalette();

  /* Sizing: the canvas is larger than the stage so lifted tiles aren't cut off at its edges. */
  let unitsPerPx = 0;
  function resize() {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    unitsPerPx = VIEW_W / stage.clientWidth;
    camera.aspect = w / h;
    camera.position.z = (h * unitsPerPx) / 2 / Math.tan((FOV * Math.PI) / 360);
    camera.updateProjectionMatrix();
  }
  let pixelRatio = Math.min(window.devicePixelRatio, 2);
  renderer.setPixelRatio(pixelRatio);
  resize();
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(canvas);

  /* Animated state. `pose` 0 is the flat portrait on the page, 1 is the resting 3D view. */
  const state = { pose: 0, explode: 0, tiltX: 0, tiltY: 0 };
  const start = { x: 0, y: 0, z: 0, scale: 1 };

  function matchPortrait() {
    const box = portrait.getBoundingClientRect();
    const area = canvas.getBoundingClientRect();
    start.scale = (box.width * unitsPerPx) / profile.spec.w;
    start.x = (box.left + box.width / 2 - area.left - area.width / 2) * unitsPerPx - profile.home.x * start.scale;
    start.y = -(box.top + box.height / 2 - area.top - area.height / 2) * unitsPerPx - profile.home.y * start.scale;
  }

  function compose() {
    const { pose, explode } = state;
    const mix = gsap.utils.interpolate;
    rig.scale.setScalar(mix(start.scale, 1, pose));
    rig.position.set(mix(start.x, 0, pose), mix(start.y, REST.y - explode * 0.6, pose), mix(start.z, -explode * 3, pose));
    rig.rotation.set((REST.rx + state.tiltX - explode * 0.3) * pose, (REST.ry + state.tiltY - explode * 0.22) * pose, REST.rz * pose);

    tiles.forEach((tile, i) => {
      const z = tile.lift + tile.hover * 0.3 + tile.fly.z + explode * tile.spec.depth;
      tile.mesh.position.set(tile.home.x + tile.fly.x, tile.home.y + tile.fly.y, z);
      // Flip around the long side, so tiles need the least room to turn.
      tile.mesh.rotation.set(tile.spec.w >= tile.spec.h ? tile.flip : 0, tile.spec.w >= tile.spec.h ? 0 : tile.flip, 0);
      const dx = tile.spec.w / 2 - RADIUS;
      const dy = tile.spec.h / 2 - RADIUS;
      [[-dx, -dy], [dx, -dy], [dx, dy], [-dx, dy]].forEach(([x, y], j) => {
        const k = (i * 4 + j) * 2;
        guidePositions.setXYZ(k, tile.home.x + x, tile.home.y + y, PAGE_Z);
        guidePositions.setXYZ(k + 1, tile.home.x + x, tile.home.y + y, tile.spec.depth * explode - THICKNESS);
      });
    });
    guidePositions.needsUpdate = true;
    guides.material.opacity = Math.min(0.55, explode * 1.6);
    guides.visible = explode > 0.01;
  }

  // Drop to 1x once if this device can't keep up at full resolution.
  let slow = 0;
  function render(_time: number, delta: number) {
    compose();
    renderer.render(scene, camera);
    if (pixelRatio > 1 && delta < 200) {
      slow = Math.max(0, slow + (delta > 30 ? 1 : -1));
      if (slow > 45) {
        pixelRatio = 1;
        renderer.setPixelRatio(1);
      }
    }
  }

  /* Deploys */
  let playing = true;
  let live = false;
  let visible = false;

  function deploy(tile: Tile) {
    if (tile.busy) return;
    tile.busy = true;
    const clearance = Math.min(tile.spec.w, tile.spec.h) / 2 + 0.55;
    gsap
      .timeline({ onComplete: () => void (tile.busy = false) })
      .to(tile, { lift: clearance, duration: 0.6, ease: "power3.out" })
      .to(tile.glow, { opacity: 0.9, duration: 0.3 }, 0.1)
      .to(tile.side, { emissiveIntensity: 0.9, duration: 0.3 }, 0.1)
      .to(tile, { flip: -Math.PI * 2, duration: 0.95, ease: "power2.inOut" }, 0.3)
      .call(
        () => {
          for (const other of tiles) {
            if (other === tile || !other.fresh) continue;
            other.fresh = false;
            paintTile(other);
          }
          tile.version += 1;
          tile.fresh = true;
          paintTile(tile);
        },
        undefined,
        0.78,
      )
      .set(tile, { flip: 0 }, 1.25)
      .to(tile, { lift: 0, duration: 0.55, ease: "power3.in" }, 1.2)
      .to(tile.side, { emissiveIntensity: 0, duration: 0.9 }, 1.75)
      .to(tile.glow, { opacity: 0, duration: 1.1, ease: "power1.in" }, 1.75);
  }

  let turn = 0;
  const autopilot = gsap.delayedCall(0, function next() {
    if (playing && live && state.explode < 0.15) deploy(byId.get(DEPLOY_ORDER[turn++ % DEPLOY_ORDER.length])!);
    autopilot.restart(true);
  });
  autopilot.delay(3.4).pause();

  /* Pointer */
  const tiltX = gsap.quickTo(state, "tiltX", { duration: 0.9, ease: "power3.out" });
  const tiltY = gsap.quickTo(state, "tiltY", { duration: 0.9, ease: "power3.out" });
  const raycaster = new Raycaster();
  let hovered: Tile | undefined;

  function pick(e: PointerEvent | MouseEvent): Tile | undefined {
    const area = canvas.getBoundingClientRect();
    raycaster.setFromCamera(
      new Vector2(((e.clientX - area.left) / area.width) * 2 - 1, -((e.clientY - area.top) / area.height) * 2 + 1),
      camera,
    );
    return raycaster.intersectObjects(tiles.map((tile) => tile.mesh), false)[0]?.object.userData.tile;
  }
  function hover(tile: Tile | undefined) {
    if (tile === hovered) return;
    if (hovered) gsap.to(hovered, { hover: 0, duration: 0.4, ease: "power2.out" });
    if (tile) gsap.to(tile, { hover: 1, duration: 0.3, ease: "power2.out" });
    hovered = tile;
    canvas.style.cursor = tile ? "pointer" : "";
  }
  const onWindowMove = (e: PointerEvent) => {
    if (!live || !visible || e.pointerType !== "mouse") return;
    tiltY(gsap.utils.clamp(-1, 1, (e.clientX / window.innerWidth) * 2 - 1) * 0.16);
    tiltX(gsap.utils.clamp(-1, 1, (e.clientY / window.innerHeight) * 2 - 1) * 0.1);
  };
  const onMove = (e: PointerEvent) => live && e.pointerType === "mouse" && hover(pick(e));
  const onLeave = () => hover(undefined);
  const onClick = (e: MouseEvent) => {
    const tile = live ? pick(e) : undefined;
    if (!tile) return;
    deploy(tile);
    if (playing) autopilot.restart(true);
  };
  window.addEventListener("pointermove", onWindowMove, { passive: true });
  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerleave", onLeave);
  canvas.addEventListener("click", onClick);

  /* Opening: the portrait on the page becomes the profile tile, then the page builds itself around it. */
  matchPortrait();
  for (const tile of others) {
    tile.mesh.visible = false;
    tile.cap.opacity = tile.side.opacity = 0;
  }
  plate.visible = shadowPlane.visible = false;
  plateCap.opacity = plateSide.opacity = 0;

  const intro = gsap.timeline({ paused: true });
  intro
    .to(canvas, { opacity: 1, duration: 0.25, ease: "none" })
    .call(onLive)
    .to(state, { pose: 1, duration: 1.5, ease: "power3.inOut" }, 0.35)
    .set([plate, shadowPlane], { visible: true }, 0.8)
    .fromTo(plate.position, { z: -7 }, { z: PAGE_Z, duration: 1.1, ease: "power3.out" }, 0.8)
    .to([plateCap, plateSide], { opacity: 1, duration: 0.6, ease: "none" }, 0.8);
  others.forEach((tile, i) => {
    const at = 1.1 + i * 0.13;
    intro
      .set(tile.mesh, { visible: true }, at)
      .from(tile.fly, { x: tile.home.x * 0.7, y: tile.home.y * 0.9, z: 6, duration: 1.05, ease: "power4.out" }, at)
      .to([tile.cap, tile.side], { opacity: 1, duration: 0.35, ease: "none" }, at)
      .fromTo(tile.glow, { opacity: 0.8 }, { opacity: 0, duration: 0.8, immediateRender: false }, at + 0.55);
  });
  intro.call(() => {
    live = true;
    if (playing) autopilot.restart(true);
  });

  const scroll = ScrollTrigger.create({
    trigger: stage,
    start: "clamp(center 42%)",
    end: "bottom top",
    animation: gsap.to(state, { explode: 1, ease: "none" }),
    scrub: 0.6,
  });

  /* Only draw while the scene is on screen. gsap.ticker already sleeps in background tabs. */
  const viewObserver = new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting === visible) return;
    visible = entry.isIntersecting;
    if (visible) {
      gsap.ticker.add(render);
      intro.play();
      if (live && playing) autopilot.restart(true);
    } else {
      gsap.ticker.remove(render);
      autopilot.pause();
    }
  });
  viewObserver.observe(canvas);

  const themeObserver = new MutationObserver(applyPalette);
  themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

  const onContextLost = () => {
    destroy();
    onLost();
  };
  canvas.addEventListener("webglcontextlost", onContextLost);

  let destroyed = false;
  function destroy() {
    if (destroyed) return;
    destroyed = true;
    gsap.ticker.remove(render);
    canvas.removeEventListener("webglcontextlost", onContextLost);
    canvas.removeEventListener("pointermove", onMove);
    canvas.removeEventListener("pointerleave", onLeave);
    canvas.removeEventListener("click", onClick);
    window.removeEventListener("pointermove", onWindowMove);
    viewObserver.disconnect();
    themeObserver.disconnect();
    resizeObserver.disconnect();
    scroll.kill();
    intro.kill();
    autopilot.kill();
    gsap.killTweensOf([state, canvas, ...tiles, ...tiles.flatMap((tile) => [tile.glow, tile.side])]);
    scene.traverse((object) => {
      if (!(object instanceof Mesh || object instanceof LineSegments)) return;
      object.geometry.dispose();
      for (const material of [object.material].flat()) {
        material.map?.dispose();
        material.dispose();
      }
    });
    renderer.dispose();
  }

  return {
    setPlaying(next) {
      playing = next;
      if (next && live) autopilot.restart(true);
      else autopilot.pause();
    },
    destroy,
  };
}
