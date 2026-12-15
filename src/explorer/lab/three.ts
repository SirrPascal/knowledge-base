import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { url } from '../../lib/urls';
import type { Device, Point } from './scene';
export type Frame = {
  devices: Device[];
  links: [string, string][];
  paths: string[][];
  labels: boolean;
  selected: string;
  medium: string;
  caption: string;
  failed: boolean;
};
const world = ([x, y]: Point) =>
  new T.Vector3((x - 380) * 0.71 + (y - 210) * 1.22, 0, (y - 210) * 1.22 - (x - 380) * 0.71);
export async function createLab(
  host: HTMLElement,
  onPick: (id: string) => void,
  onFail: () => void,
) {
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  host.replaceChildren(renderer.domElement);
  renderer.domElement.addEventListener('webglcontextlost', onFail);
  const scene = new T.Scene();
  scene.background = new T.Color(0x15283f);
  const camera = new T.OrthographicCamera(-380, 380, 210, -210, 1, 4000);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.maxPolarAngle = Math.PI * 0.46;
  controls.minZoom = 0.6;
  controls.maxZoom = 2.5;
  controls.enableDamping = false;
  const ground = new T.Mesh(
    new T.PlaneGeometry(2500, 2500),
    new T.MeshStandardMaterial({ color: 0x233952, roughness: 0.9 }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -5;
  ground.receiveShadow = true;
  scene.add(ground, new T.GridHelper(1600, 64, 0x406079, 0x31475e));
  scene.add(new T.HemisphereLight(0xc6e8ff, 0x8f9fba, 2.1));
  const sun = new T.DirectionalLight(0xfff0cf, 3.1);
  sun.position.set(-190, 430, 210);
  sun.castShadow = true;
  sun.shadow.normalBias = 0.45;
  sun.shadow.bias = -0.0004;
  sun.shadow.camera.left = sun.shadow.camera.bottom = -450;
  sun.shadow.camera.right = sun.shadow.camera.top = 450;
  sun.shadow.camera.far = 1200;
  sun.shadow.mapSize.set(1024, 1024);
  scene.add(sun);
  const loader = new GLTFLoader(),
    cache = new Map<string, Promise<T.Group>>();
  let devices: Device[] = [];
  let layer = new T.Group();
  scene.add(layer);
  let token = 0,
    dead = false,
    signature = '',
    frame: Frame | undefined;
  let fraction = 0;
  const overlays = new Map<string, HTMLButtonElement>();
  let markers: T.Mesh[] = [];
  const pos = (id: string) => world(devices.find((d) => d.id === id)!.point);
  function paint() {
    if (dead || host.hidden) return;
    renderer.render(scene, camera);
    const rect = host.getBoundingClientRect();
    const occupied: { x: number; y: number; w: number; h: number }[] = [];
    for (const d of devices) {
      const label = overlays.get(d.id);
      if (!label) continue;
      const pt = pos(d.id);
      pt.y = -12;
      pt.project(camera);
      const w = label.offsetWidth,
        h = label.offsetHeight;
      const x = Math.max(2, Math.min(rect.width - w - 2, (pt.x * 0.5 + 0.5) * rect.width - w / 2));
      const y0 = Math.max(0, Math.min(rect.height - h, (-pt.y * 0.5 + 0.5) * rect.height));
      const offsets = [0, 1, -1, 2, -2, 3, -3, 4, -4];
      const y =
        offsets
          .map((n) => y0 + n * (h + 2))
          .find(
            (y) =>
              y >= 0 &&
              y + h <= rect.height &&
              occupied.every(
                (b) => x + w <= b.x || b.x + b.w <= x || y + h <= b.y || b.y + b.h <= y,
              ),
          ) ?? y0;
      occupied.push({ x, y, w, h });
      label.style.left = x + w / 2 + 'px';
      label.style.top = y + 'px';
    }
  }
  function reset(top = false) {
    camera.position.set(top ? 0 : 620, top ? 1000 : 620, top ? 0.01 : 620);
    controls.target.set(0, 15, 0);
    camera.zoom = 1;
    camera.updateProjectionMatrix();
    controls.update();
    paint();
  }
  function resize() {
    const w = host.clientWidth,
      h = host.clientHeight;
    if (!w || !h) return;
    const scale = Math.max(750 / w, (devices.length > 5 ? 410 : 325) / h);
    camera.left = (-w * scale) / 2;
    camera.right = -camera.left;
    camera.top = (h * scale) / 2;
    camera.bottom = -camera.top;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    paint();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  controls.addEventListener('change', paint);
  reset();
  resize();
  function motion(t: number) {
    fraction = t;
    if (!frame) return;
    frame.paths.forEach((path, i) => {
      const m = markers[i];
      if (!m) return;
      const f = t * (path.length - 1),
        a = Math.min(path.length - 2, Math.floor(f));
      m.position.copy(pos(path[a]!)).lerp(pos(path[a + 1]!), f - a);
      m.position.y = 9;
    });
    paint();
  }
  async function show(next: Frame) {
    const sig = JSON.stringify([next.devices, next.links]);
    const generation = ++token;
    if (sig !== signature) {
      const assets = await Promise.all(
        next.devices.map((d) => {
          if (!cache.has(d.role))
            cache.set(
              d.role,
              loader.loadAsync(url('lab-assets/' + d.role + '.gltf')).then((g) => g.scene),
            );
          return cache.get(d.role)!;
        }),
      );
      if (dead || generation !== token) return;
      layer.removeFromParent();
      layer.traverse((o) => {
        if (o.userData.owned) {
          const m = o as T.Mesh;
          m.geometry.dispose();
          (m.material as T.Material).dispose();
        }
      });
      layer = new T.Group();
      scene.add(layer);
      devices = next.devices;
      signature = sig;
      resize();
      for (const label of overlays.values()) label.remove();
      overlays.clear();
      markers = [];
      devices.forEach((d, i) => {
        const mesh = assets[i]!.clone();
        mesh.position.copy(pos(d.id));
        mesh.scale.setScalar(1.16);
        const base = new T.Mesh(
          new T.BoxGeometry(89, 3, 64),
          new T.MeshStandardMaterial({ color: 0x50677e, roughness: 0.7 }),
        );
        base.position.copy(mesh.position);
        base.position.y = -1.5;
        base.receiveShadow = true;
        base.userData.owned = true;
        layer.add(base);
        mesh.userData.device = d.id;
        mesh.traverse((o) => {
          o.castShadow = true;
          o.receiveShadow = true;
        });
        layer.add(mesh);
        const label = document.createElement('button');
        label.type = 'button';
        label.textContent = d.name + ' · ' + d.address;
        label.title = 'Inspect ' + d.name;
        label.onclick = () => onPick(d.id);
        host.append(label);
        overlays.set(d.id, label);
      });
      for (const [a, b] of next.links) {
        const from = pos(a),
          to = pos(b),
          delta = to.clone().sub(from);
        const medium = a === 'lan' || b === 'lan' ? 'ethernet' : next.medium;
        if (medium === 'wireless' || medium === 'tunnel') {
          const line = new T.Line(
            new T.BufferGeometry().setFromPoints([from, to]),
            new T.LineDashedMaterial({
              color: medium === 'tunnel' ? 0xbaaaff : 0x83d3cd,
              dashSize: 8,
              gapSize: 5,
            }),
          );
          line.position.y = 2;
          line.computeLineDistances();
          line.userData.owned = true;
          layer.add(line);
          continue;
        }
        const cable = new T.Mesh(
          new T.CylinderGeometry(1.6, 1.6, delta.length(), 8),
          new T.MeshStandardMaterial({ color: medium === 'fiber' ? 0xffbe62 : 0x78adc0 }),
        );
        cable.position.copy(from).lerp(to, 0.5);
        cable.position.y = 1;
        cable.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), delta.normalize());
        cable.userData.owned = true;
        layer.add(cable);
      }
    }
    if (dead || generation !== token) return;
    frame = next;
    for (const [id, label] of overlays) {
      label.hidden = !next.labels;
      label.setAttribute('aria-pressed', String(id === next.selected));
    }
    for (let i = 0; i < next.paths.length; i++)
      if (!markers[i]) {
        const m = new T.Mesh(new T.OctahedronGeometry(8), new T.MeshBasicMaterial());
        m.userData.owned = true;
        layer.add(m);
        markers.push(m);
      }
    markers.forEach((m, i) => {
      m.visible = i < next.paths.length;
      (m.material as T.MeshBasicMaterial).color.set(next.failed ? 0xff765c : 0x45ffe2);
    });
    motion(fraction);
  }
  const ray = new T.Raycaster();
  let down = [0, 0];
  renderer.domElement.onpointerdown = (e) => {
    down = [e.clientX, e.clientY];
  };
  renderer.domElement.onpointerup = (e) => {
    if (Math.hypot(e.clientX - down[0]!, e.clientY - down[1]!) > 5) return;
    const r = renderer.domElement.getBoundingClientRect();
    ray.setFromCamera(
      new T.Vector2(
        ((e.clientX - r.left) / r.width) * 2 - 1,
        1 - ((e.clientY - r.top) / r.height) * 2,
      ),
      camera,
    );
    for (const hit of ray.intersectObjects(layer.children, true)) {
      let o: T.Object3D | null = hit.object;
      while (o) {
        if (o.userData.device) {
          onPick(o.userData.device);
          return;
        }
        o = o.parent;
      }
    }
  };
  return {
    show,
    motion,
    reset,
    zoom(f: number) {
      camera.zoom = T.MathUtils.clamp(camera.zoom * f, 0.6, 2.5);
      camera.updateProjectionMatrix();
      paint();
    },
    pan(dx: number) {
      const right = new T.Vector3().setFromMatrixColumn(camera.matrixWorld, 0).multiplyScalar(dx);
      camera.position.add(right);
      controls.target.add(right);
      controls.update();
      paint();
    },
    dispose() {
      dead = true;
      observer.disconnect();
      controls.dispose();
      renderer.domElement.removeEventListener('webglcontextlost', onFail);
      renderer.dispose();
      renderer.forceContextLoss();
      host.replaceChildren();
      scene.traverse((o) => {
        if (o instanceof T.Mesh) {
          o.geometry.dispose();
          for (const m of [o.material].flat()) m.dispose();
        }
      });
    },
  };
}
