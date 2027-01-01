import { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useUser } from '../App.jsx';
import { fs } from '../services/firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Avatar } from '../components/ui/Avatar';

// Lazy Three.js loader keeps main bundle small
let THREE = null;
const loadThree = async () => { if (THREE) return THREE; const m = await import('three'); THREE = m; return m; };

// Avatar configuration schema
const AVATAR_SCHEMA = {
  skinTone: { type: 'color', label: 'Skin Tone', category: 'body', options: 5 },
  hairStyle: { type: 'style', label: 'Hair Style', category: 'hair', options: 6 },
  hairColor: { type: 'color', label: 'Hair Color', category: 'hair', options: 8 },
  eyeColor: { type: 'color', label: 'Eye Color', category: 'face', options: 6 },
  facialHair: { type: 'style', label: 'Facial Hair', category: 'face', options: 5 },
  eyebrows: { type: 'style', label: 'Eyebrows', category: 'face', options: 4 },
  shirtStyle: { type: 'style', label: 'Shirt Style', category: 'clothing', options: 6 },
  shirtColor: { type: 'color', label: 'Shirt Color', category: 'clothing', options: 8 },
  pantsStyle: { type: 'style', label: 'Pants Style', category: 'clothing', options: 5 },
  pantsColor: { type: 'color', label: 'Pants Color', category: 'clothing', options: 8 },
  shoesStyle: { type: 'style', label: 'Shoes Style', category: 'clothing', options: 4 },
  shoesColor: { type: 'color', label: 'Shoes Color', category: 'clothing', options: 8 },
  headwear: { type: 'style', label: 'Headwear', category: 'accessories', options: 6 },
  eyewear: { type: 'style', label: 'Eyewear', category: 'accessories', options: 4 },
  mask: { type: 'style', label: 'Mask', category: 'accessories', options: 4 },
  theme: { type: 'theme', label: 'Theme', category: 'theme', options: 2 },
};

const DEFAULT_AVATAR = {
  skinTone: 0,
  hairStyle: 0,
  hairColor: 0,
  eyeColor: 0,
  facialHair: 0,
  eyebrows: 0,
  shirtStyle: 0,
  shirtColor: 0,
  pantsStyle: 0,
  pantsColor: 0,
  shoesStyle: 0,
  shoesColor: 0,
  headwear: 0,
  eyewear: 0,
  mask: 0,
  theme: 'civilian',
};

const COLOR_PALETTES = {
  skinTones: [0xf5c9a0, 0xe0a878, 0xc68642, 0x8d5524, 0x5c3317],
  hairColors: [0x1a1a1a, 0x3b2416, 0x8b5a2b, 0xd4a017, 0xc0392b, 0x9b59b6, 0xe8c547, 0x6b4423],
  eyeColors: [0x1a1a2e, 0x2c3e50, 0x27ae60, 0x3498db, 0x8e44ad, 0xe74c3c],
  shirtColors: [0x22d3ee, 0xff304f, 0x00d9ff, 0xffca45, 0xa855f7, 0x1f2937, 0xecf0f1, 0x27ae60],
  pantsColors: [0x1f2937, 0x374151, 0x4b5563, 0x1e3a5f, 0x3f2a1d, 0x2c3e50, 0x8b4513, 0x2c3e50],
  shoesColors: [0x0b0b0b, 0xffffff, 0xff304f, 0x00d9ff, 0x22c55e, 0xffca45, 0xa855f7, 0x8b4513],
  accentColors: [0xff304f, 0x00d9ff, 0xffca45, 0x22c55e],
};

const STYLE_OPTIONS = {
  hairStyles: ['short', 'medium', 'long', 'ponytail', 'buzz', 'curly'],
  facialHair: ['none', 'stubble', 'beard', 'goatee', 'mustache'],
  eyebrows: ['natural', 'thick', 'thin', 'arched'],
  shirtStyles: ['t-shirt', 'hoodie', 'jacket', 'tactical', 'longsleeve', 'vest'],
  pantsStyles: ['jeans', 'cargo', 'tactical', 'shorts', 'leggings'],
  shoesStyles: ['sneakers', 'boots', 'tactical', 'sandals'],
  headwear: ['none', 'cap', 'beanie', 'hood', 'bandana', 'helmet'],
  eyewear: ['none', 'sunglasses', 'glasses', 'goggles'],
  masks: ['none', 'surgical', 'tactical', 'bandana'],
  themes: ['civilian', 'haunter'],
};

const CATEGORY_ORDER = ['body', 'face', 'hair', 'clothing', 'accessories', 'theme'];

function AvatarStudio() {
  const u = useUser();
  const canvasRef = useRef(null);
  const sceneRef = useRef(null);
  const [cfg, setCfg] = useState(DEFAULT_AVATAR);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [activeCategory, setActiveCategory] = useState('body');
  const [previewModeState, setPreviewModeState] = useState('full');

  const setField = useCallback((k, v) => setCfg((c) => ({ ...c, [k]: v })), []);

  // Initialize Three.js scene
  useEffect(() => {
    let disposed = false;
    (async () => {
      const THREE = await loadThree();
      if (disposed || !canvasRef.current) return;
      const canvas = canvasRef.current;
      const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;

      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0x0a0e1a);
      scene.fog = new THREE.FogExp2(0x0a0e1a, 0.02);

      // Lighting
      const ambient = new THREE.AmbientLight(0xffffff, 0.6);
      scene.add(ambient);

      const keyLight = new THREE.DirectionalLight(0xffffff, 1.2);
      keyLight.position.set(3, 5, 3);
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.width = 1024;
      keyLight.shadow.mapSize.height = 1024;
      keyLight.shadow.camera.near = 0.5;
      keyLight.shadow.camera.far = 20;
      scene.add(keyLight);

      const fillLight = new THREE.DirectionalLight(0x00d9ff, 0.3);
      fillLight.position.set(-3, 2, -3);
      scene.add(fillLight);

      const rimLight = new THREE.DirectionalLight(0xff304f, 0.2);
      rimLight.position.set(0, 3, -5);
      scene.add(rimLight);

      const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
      camera.position.set(0, 1.5, 3.5);
      camera.lookAt(0, 1.2, 0);

      // Build avatar
      const group = new THREE.Group();
      buildAvatar(group, cfg);

      scene.add(group);

      sceneRef.current = { renderer, scene, camera, group, canvas };

      // Resize handler
      const resize = () => {
        const w = canvas.clientWidth || 320;
        const h = canvas.clientHeight || 320;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
      };
      resize();
      window.addEventListener('resize', resize);

      // Drag-to-rotate
      let dragging = false, lastX = 0, lastY = 0;
      const onDown = (e) => { dragging = true; lastX = e.touches ? e.touches[0].clientX : e.clientX; lastY = e.touches ? e.touches[0].clientY : e.clientY; };
      const onMove = (e) => {
        if (!dragging) return;
        const x = e.touches ? e.touches[0].clientX : e.clientX;
        const y = e.touches ? e.touches[0].clientY : e.clientY;
        group.rotation.y += (x - lastX) * 0.006;
        group.rotation.x = Math.max(-0.5, Math.min(0.5, group.rotation.x + (y - lastY) * 0.004));
        lastX = x; lastY = y;
      };
      const onUp = () => { dragging = false; };
      canvas.addEventListener('mousedown', onDown);
      window.addEventListener('mousemove', onMove);
      window.addEventListener('mouseup', onUp);
      canvas.addEventListener('touchstart', onDown, { passive: false });
      window.addEventListener('touchmove', onMove, { passive: false });
      window.addEventListener('touchend', onUp);

      // Pinch zoom
      let initialPinchDist = 0;
      const onTouchStart = (e) => { if (e.touches.length === 2) { initialPinchDist = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY); } };
      const onTouchMove = (e) => {
        if (e.touches.length === 2 && initialPinchDist > 0) {
          const dist = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
          const scale = dist / initialPinchDist;
          camera.position.z = Math.max(1.5, Math.min(6, camera.position.z / scale));
          initialPinchDist = dist;
        }
      };
      canvas.addEventListener('touchstart', onTouchStart, { passive: true });
      canvas.addEventListener('touchmove', onTouchMove, { passive: false });

      // Idle animation
      let start = Date.now();
      const animate = () => {
        if (!disposed) requestAnimationFrame(animate);
        const t = (Date.now() - start) / 1000;
        group.position.y = Math.sin(t * 1.2) * 0.015;
        group.scale.y = 1 + Math.sin(t * 2) * 0.005;
        renderer.render(scene, camera);
      };
      animate();

      setLoading(false);

      return () => {
        disposed = true;
        window.removeEventListener('resize', resize);
        window.removeEventListener('mousemove', onMove);
        window.removeEventListener('mouseup', onUp);
        window.removeEventListener('touchmove', onMove);
        window.removeEventListener('touchend', onUp);
        renderer.dispose();
      };
    })();
    return () => { disposed = true; };
  }, []);

  function buildAvatar(group, cfg) {
    group.clear();

    const materials = {
      skin: new THREE.MeshStandardMaterial({ color: COLOR_PALETTES.skinTones[cfg.skinTone % COLOR_PALETTES.skinTones.length], roughness: 0.7, metalness: 0.1 }),
      hair: new THREE.MeshStandardMaterial({ color: COLOR_PALETTES.hairColors[cfg.hairColor % COLOR_PALETTES.hairColors.length], roughness: 0.8, metalness: 0.05 }),
      shirt: new THREE.MeshStandardMaterial({ color: getShirtColor(cfg), roughness: 0.6, metalness: 0.1 }),
      pants: new THREE.MeshStandardMaterial({ color: getPantsColor(cfg), roughness: 0.6, metalness: 0.1 }),
      shoes: new THREE.MeshStandardMaterial({ color: getShoesColor(cfg), roughness: 0.7, metalness: 0.1 }),
      accessory: new THREE.MeshStandardMaterial({ color: COLOR_PALETTES.accentColors[cfg.theme === 'haunter' ? 0 : 1], roughness: 0.5, metalness: 0.2 }),
      eye: new THREE.MeshStandardMaterial({ color: COLOR_PALETTES.eyeColors[cfg.eyeColor % COLOR_PALETTES.eyeColors.length], roughness: 0.3, metalness: 0.8 }),
    };

    // Body proportions
    const height = 1.8;
    const headRadius = 0.22;
    const bodyHeight = 0.7;
    const legHeight = 0.75;
    const armHeight = 0.65;

    // Head
    const head = new THREE.Mesh(new THREE.SphereGeometry(headRadius, 32, 32), materials.skin);
    head.position.y = height - headRadius * 0.5;
    head.castShadow = true;
    group.add(head);

    // Eyes
    const eyeGeom = new THREE.SphereGeometry(0.035, 16, 16);
    const leftEye = new THREE.Mesh(eyeGeom, materials.eye);
    leftEye.position.set(-0.06, height - headRadius * 0.3, headRadius * 0.85);
    leftEye.castShadow = true;
    group.add(leftEye);
    const rightEye = leftEye.clone();
    rightEye.position.x = 0.06;
    group.add(rightEye);

    // Eyebrows
    if (cfg.eyebrows > 0) {
      const browGeom = new THREE.BoxGeometry(0.05, 0.01, 0.01);
      const browMat = new THREE.MeshStandardMaterial({ color: COLOR_PALETTES.hairColors[cfg.hairColor % COLOR_PALETTES.hairColors.length] });
      ['left', 'right'].forEach((side, i) => {
        const brow = new THREE.Mesh(browGeom, browMat);
        brow.position.set((side === 'left' ? -0.05 : 0.05), height - headRadius * 0.15, headRadius * 0.9);
        if (cfg.eyebrows === 3) brow.rotation.z = side === 'left' ? 0.2 : -0.2;
        group.add(brow);
      });
    }

    // Facial hair
    if (cfg.facialHair > 0) {
      const beardGeom = new THREE.SphereGeometry(0.18, 16, 16, 0, Math.PI * 2, 0, Math.PI / 1.8);
      const beard = new THREE.Mesh(beardGeom, materials.hair);
      beard.position.y = height - headRadius * 1.3;
      beard.scale.set(1, 0.7, 0.9);
      beard.castShadow = true;
      group.add(beard);
    }

    // Hair
    const hairStyle = STYLE_OPTIONS.hairStyles[cfg.hairStyle % STYLE_OPTIONS.hairStyles.length];
    if (hairStyle !== 'none') {
      const hairGeom = new THREE.SphereGeometry(headRadius * 1.08, 24, 24, 0, Math.PI * 2, 0, hairStyle === 'long' ? Math.PI / 1.5 : Math.PI / 2);
      const hair = new THREE.Mesh(hairGeom, materials.hair);
      hair.position.y = height - headRadius * 0.3;
      hair.castShadow = true;
      group.add(hair);
      if (hairStyle === 'ponytail') {
        const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.03, 0.35, 8), materials.hair);
        tail.position.set(0, height - headRadius * 0.8, -headRadius * 0.7);
        tail.rotation.x = 0.3;
        tail.castShadow = true;
        group.add(tail);
      }
    }

    // Headwear
    const headwearStyle = STYLE_OPTIONS.headwear[cfg.headwear % STYLE_OPTIONS.headwear.length];
    if (headwear !== 'none') {
      const hwGeom = headwear === 'cap' ? new THREE.CylinderGeometry(0.24, 0.24, 0.08, 24) :
                     headwear === 'beanie' ? new THREE.SphereGeometry(0.25, 20, 20, 0, Math.PI * 2, 0, Math.PI / 2) :
                     headwear === 'hood' ? new THREE.SphereGeometry(0.26, 20, 20, 0, Math.PI * 2, 0, Math.PI / 1.8) :
                     headwear === 'bandana' ? new THREE.BoxGeometry(0.4, 0.04, 0.4) :
                     new THREE.CylinderGeometry(0.25, 0.25, 0.12, 24);
      const hw = new THREE.Mesh(hwGeom, materials.accessory);
      hw.position.y = height + 0.05;
      hw.castShadow = true;
      group.add(hw);
    }

    // Eyewear
    const eyewear = STYLE_OPTIONS.eyewear[cfg.eyewear % STYLE_OPTIONS.eyewear.length];
    if (eyewear !== 'none') {
      const ewGeom = eyewear === 'glasses' ? new THREE.TorusGeometry(0.06, 0.01, 8, 16) :
                     eyewear === 'sunglasses' ? new THREE.BoxGeometry(0.14, 0.04, 0.02) :
                     new THREE.CylinderGeometry(0.07, 0.07, 0.01, 16);
      const ewMat = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.2, metalness: 0.8 });
      ['left', 'right'].forEach((side) => {
        const ew = new THREE.Mesh(ewGeom, ewMat);
        ew.position.set(side === 'left' ? -0.07 : 0.07, height - headRadius * 0.3, headRadius * 0.95);
        group.add(ew);
      });
      if (eyewear === 'goggles') {
        const strap = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.01, 8, 16), materials.hair);
        strap.position.y = height - headRadius * 0.3;
        group.add(strap);
      }
    }

    // Mask
    const maskStyle = STYLE_OPTIONS.masks[cfg.mask % STYLE_OPTIONS.masks.length];
    if (maskStyle !== 'none') {
      const maskGeom = maskStyle === 'surgical' ? new THREE.BoxGeometry(0.35, 0.12, 0.03) :
                       maskStyle === 'tactical' ? new THREE.BoxGeometry(0.25, 0.2, 0.03) :
                       new THREE.BoxGeometry(0.3, 0.15, 0.02);
      const mask = new THREE.Mesh(maskGeom, materials.accessory);
      mask.position.y = height - headRadius * 1.5;
      mask.position.z = headRadius * 0.7;
      mask.castShadow = true;
      group.add(mask);
    }

    // Neck
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.12, 16), materials.skin);
    neck.position.y = height - headRadius * 1.7;
    neck.castShadow = true;
    group.add(neck);

    // Torso
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.18, 0.7, 16), materials.shirt);
    torso.position.y = height - headRadius - 0.35;
    torso.castShadow = true;
    group.add(torso);

    // Arms
    const armGeom = new THREE.CylinderGeometry(0.055, 0.045, 0.65, 12);
    ['left', 'right'].forEach((side) => {
      const arm = new THREE.Mesh(armGeom, materials.skin);
      arm.position.set(side === 'left' ? -0.28 : 0.28, height - headRadius - 0.35, 0);
      arm.rotation.z = side === 'left' ? 0.3 : -0.3;
      arm.castShadow = true;
      group.add(arm);
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 12), materials.skin);
      hand.position.set(side === 'left' ? -0.35 : 0.35, height - headRadius - 1.0, 0);
      hand.castShadow = true;
      group.add(hand);
    });

    // Legs
    const legGeom = new THREE.CylinderGeometry(0.07, 0.05, 0.75, 12);
    ['left', 'right'].forEach((side) => {
      const leg = new THREE.Mesh(legGeom, materials.pants);
      leg.position.set(side === 'left' ? -0.1 : 0.1, height - headRadius - 0.7 - 0.375 - 0.05, 0);
      leg.castShadow = true;
      group.add(leg);
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.06, 0.2), materials.shoes);
      foot.position.set(side === 'left' ? -0.1 : 0.1, height - 0.22 - 0.75 - 0.05, 0.06);
      foot.castShadow = true;
      group.add(foot);
    });

    // Accessories based on theme
    if (cfg.theme === 'haunter') {
      const accent = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.02, 8, 16), new THREE.MeshStandardMaterial({ color: 0xff304f, emissive: 0xff304f, emissiveIntensity: 0.5, roughness: 0.2, metalness: 0.8 }));
      accent.position.y = height - 0.22 - 0.4;
      accent.rotation.x = Math.PI / 2;
      group.add(accent);
    } else {
      const accent = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.02, 8, 16), new THREE.MeshStandardMaterial({ color: 0x00d9ff, emissive: 0x00d9ff, emissiveIntensity: 0.5, roughness: 0.2, metalness: 0.8 }));
      accent.position.y = height - 0.22 - 0.4;
      accent.rotation.x = Math.PI / 2;
      group.add(accent);
    }

    // Backpack for civilian
    if (cfg.theme === 'civilian') {
      const pack = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.25, 0.1), materials.pants);
      pack.position.set(0, height - 0.22 - 0.5, -0.25);
      pack.castShadow = true;
      group.add(pack);
    }
  }

  function getShirtColor(cfg) {
    const base = COLOR_PALETTES.shirtColors[cfg.shirtColor % COLOR_PALETTES.shirtColors.length];
    return cfg.theme === 'haunter' ? lerpColor(base, 0xff304f, 0.15) : base;
  }
  function getPantsColor(cfg) {
    return COLOR_PALETTES.pantsColors[cfg.pantsColor % COLOR_PALETTES.pantsColors.length];
  }
  function getShoesColor(cfg) {
    return COLOR_PALETTES.shoesColors[cfg.shoesColor % COLOR_PALETTES.shoesColors.length];
  }

  function lerpColor(a, b, t) {
    const r = ((a >> 16) & 255) * (1 - t) + ((b >> 16) & 255) * t;
    const g = ((a >> 8) & 255) * (1 - t) + ((b >> 8) & 255) * t;
    const blue = (a & 255) * (1 - t) + ((b >> 8) & 255) * t;
    return (Math.round(r) << 16) | (Math.round(g) << 8) | Math.round(blue);
  }

  // Apply colors when cfg changes
  useEffect(() => {
    const s = sceneRef.current;
    if (!s) return;
    s.group.clear();
    buildAvatar(s.group, cfg);
  }, [cfg]);

  // Load saved avatar from Firebase
  useEffect(() => {
    if (!fs || !u) return;
    getDoc(doc(fs, 'profiles', u.uid)).then(snap => {
      if (snap.exists() && snap.data().avatar) setCfg({ ...DEFAULT_AVATAR, ...snap.data().avatar });
    }).catch(() => {});
  }, [u]);

  const save = async () => {
    if (!fs || !u) return;
    setSaving(true); setMsg('');
    try {
      await setDoc(doc(fs, 'profiles', u.uid), { avatar: cfg }, { merge: true });
      setMsg('Avatar saved successfully!');
    } catch (e) { setMsg('Save failed: ' + (e?.message || e)); }
    finally { setSaving(false); }
  };

  const resetAvatar = () => setCfg(DEFAULT_AVATAR);

  const resetView = useCallback(() => {
    const s = sceneRef.current;
    if (!s) return;
    s.camera.position.set(0, 1.5, 3.5);
    s.camera.lookAt(0, 1.2, 0);
    s.group.rotation.set(0, 0, 0);
  }, []);

  const zoom = useCallback((dir) => {
    const s = sceneRef.current;
    if (!s) return;
    const dist = Math.hypot(s.camera.position.x, s.camera.position.z);
    s.camera.position.z = Math.max(1.5, Math.min(6, s.camera.position.z + dir * 0.5));
    s.camera.position.x = 0;
    s.camera.lookAt(0, 1.2, 0);
  }, []);

  const setPreviewMode = useCallback((mode) => setPreviewModeState(mode), []);

  const categories = useMemo(() => CATEGORY_ORDER.map(cat => ({
    id: cat,
    label: cat.charAt(0).toUpperCase() + cat.slice(1),
    fields: Object.entries(AVATAR_SCHEMA).filter(([_, v]) => v.category === cat).map(([k]) => k),
  })), []);

  const categoryFields = useMemo(() => {
    const fields = activeCategory === 'theme' ? ['theme'] :
                   activeCategory === 'body' ? ['skinTone'] :
                   activeCategory === 'face' ? ['eyeColor', 'facialHair', 'eyebrows'] :
                   activeCategory === 'hair' ? ['hairStyle', 'hairColor'] :
                   activeCategory === 'clothing' ? ['shirtStyle', 'shirtColor', 'pantsStyle', 'pantsColor', 'shoesStyle', 'shoesColor'] :
                   ['headwear', 'eyewear', 'mask'];
    return fields.map(f => ({ key: f, schema: AVATAR_SCHEMA[f] }));
  }, [activeCategory]);

  const ColorSwatch = ({ color, active, onClick }) => (
    <button onClick={onClick} style={{
      width: 28, height: 28, borderRadius: 8,
      background: '#' + color.toString(16).padStart(6, '0'),
      border: active ? '2px solid #00d9ff' : '1px solid #444',
      cursor: 'pointer', flexShrink: 0
    }} />
  );

  const StyleButton = ({ label, active, onClick }) => (
    <button onClick={onClick} className={`px-3 py-1.5 text-sm rounded-lg transition-all ${
      active ? 'bg-[var(--haunter)] text-white' : 'bg-[var(--panel-2)] text-[var(--fg-primary)] border border-[var(--border-primary)]'
    }`}>{label}</button>
  );

  const PreviewModeButton = ({ mode, label, icon }) => (
    <button onClick={() => setPreviewMode(mode)} className={`px-3 py-1.5 text-sm rounded-lg transition-all flex items-center gap-1 ${
      previewModeState === mode ? 'bg-[var(--haunter)] text-white' : 'bg-[var(--panel-2)] text-[var(--fg-primary)] border border-[var(--border-primary)]'
    }`}>
      {icon} {label}
    </button>
  );

  const CategoryTab = ({ category, active, onClick }) => (
    <button onClick={() => setActiveCategory(category)} className={`px-3 py-1.5 text-sm rounded-lg transition-all capitalize ${
      activeCategory === category ? 'bg-[var(--haunter)] text-white' : 'bg-[var(--panel-2)] text-[var(--fg-primary)] border border-[var(--border-primary)]'
    }`}>{category}</button>
  );

  return (
    <div className="min-h-screen min-h-[100dvh] bg-[var(--bg-page)] text-[var(--fg-primary)]">
      <nav className="border-b border-[var(--border-primary)] bg-[var(--panel)] flex items-center justify-between px-4 py-3">
        <div className="flex items-center gap-4">
          <h1 className="text-xl font-bold">Avatar Studio</h1>
        </div>
        <div className="flex items-center gap-2">
          <Link to="/account" className="btn ghost text-sm">← Back</Link>
        </div>
      </nav>

      <main className="p-4 md:p-6 max-w-4xl mx-auto">
        <div className="flex flex-col lg:flex-row gap-6">
          {/* Left: 3D Preview */}
          <div className="flex-1 min-w-0">
            <div className="avatar-stage relative aspect-square rounded-2xl overflow-hidden bg-gradient-to-br from-[var(--panel)] to-[var(--panel-2)]">
              <canvas ref={canvasRef} className="w-full h-full" />
              {loading && (
                <div className="absolute inset-0 flex items-center justify-center bg-[rgba(9,13,20,0.8)] text-[var(--fg-primary)]">
                  <div className="flex flex-col items-center gap-3">
                    <div className="animate-spin w-8 h-8 border-2 border-[var(--civilian)] border-t-transparent rounded-full" />
                    <span>Loading 3D…</span>
                  </div>
                </div>
              )}
              {/* Preview mode buttons */}
              <div className="absolute top-3 right-3 flex gap-1 bg-[var(--panel)]/90 backdrop-blur rounded-lg p-1">
                <button onClick={() => setPreviewMode('full')} className={`px-2 py-1 rounded text-xs transition ${previewModeState === 'full' ? 'bg-[var(--haunter)] text-white' : 'text-[var(--fg-muted)]'}`}>Full Body</button>
                <button onClick={() => setPreviewMode('upper')} className="px-2 py-1 rounded text-xs transition ${previewModeState === 'upper' ? 'bg-[var(--haunter)] text-white' : 'text-[var(--fg-muted)]'}">Upper</button>
                <button onClick={() => setPreviewMode('face')} className="px-2 py-1 rounded text-xs transition ${previewModeState === 'face' ? 'bg-[var(--haunter)] text-white' : 'text-[var(--fg-muted)]'}">Face</button>
              </div>
              {loading && <div className="absolute inset-0 flex items-center justify-center bg-[rgba(9,13,20,0.8)] text-[var(--fg-primary)]"><div className="animate-spin w-8 h-8 border-2 border-[var(--civilian)] border-t-transparent rounded-full" /></div>}
            </div>
            <div className="flex gap-2 mt-3">
              <Button variant="ghost" size="sm" onClick={() => zoom(-1)}>− Zoom</Button>
              <Button variant="ghost" size="sm" onClick={() => zoom(1)}>+ Zoom</Button>
              <Button variant="ghost" size="sm" onClick={resetView}>Reset View</Button>
            </div>
          </div>

          {/* Right: Customization Panel */}
          <div className="w-full lg:w-96 space-y-4">
            {/* Category Tabs */}
            <div className="flex gap-1 overflow-x-auto pb-2 border-b border-[var(--border-primary)] mb-4">
              {CATEGORY_ORDER.map(cat => (
                <button key={cat} onClick={() => setActiveCategory(cat)} className={`px-3 py-1.5 text-sm rounded-lg transition-all whitespace-nowrap capitalize ${activeCategory === cat ? 'bg-[var(--haunter)] text-white' : 'bg-[var(--panel-2)] text-[var(--fg-primary)] border border-[var(--border-primary)]'}`}>
                  {cat}
                </button>
              ))}
            </div>

            {/* Fields for active category */}
            <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-2">
              {categoryFields.map(({ key, schema }) => (
                <div key={key} className="space-y-2">
                  <label className="block text-sm font-medium text-[var(--fg-muted)] mb-2 capitalize">{schema.label}</label>
                  {schema.type === 'color' && (
                    <div className="flex gap-2 flex-wrap">
                      {COLOR_PALETTES[`${key}s`]?.map((color, i) => (
                        <button key={i} onClick={() => setField(key, i)} style={{
                          width: 28, height: 28, borderRadius: 8,
                          background: '#' + color.toString(16).padStart(6, '0'),
                          border: cfg[key] === i ? '2px solid #00d9ff' : '1px solid #444',
                          cursor: 'pointer', flexShrink: 0
                        }} />
                      ))}
                    </div>
                  )}
                  {schema.type === 'style' && (
                    <div className="flex gap-2 flex-wrap">
                      {STYLE_OPTIONS[`${key}s`]?.map((style, i) => (
                        <button key={i} onClick={() => setField(key, i)} className={`px-3 py-1.5 text-sm rounded-lg transition-all ${
                          cfg[key] === i ? 'bg-[var(--haunter)] text-white' : 'bg-[var(--panel-2)] text-[var(--fg-primary)] border border-[var(--border-primary)]'
                        }`}>{style.charAt(0).toUpperCase() + style.slice(1)}</button>
                      ))}
                    </div>
                  )}
                  {schema.type === 'theme' && (
                    <div className="flex gap-2">
                      {STYLE_OPTIONS.themes.map((t, i) => (
                        <button key={i} onClick={() => setField('theme', t)} className={`px-4 py-2 rounded-lg font-medium transition-all capitalize ${cfg.theme === t ? 'bg-[var(--haunter)] text-white' : 'bg-[var(--panel-2)] text-[var(--fg-primary)] border border-[var(--border-primary)]'}`}>
                          {t.charAt(0).toUpperCase() + t.slice(1)}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Actions */}
            <div className="flex gap-2 pt-4 border-t border-[var(--border-primary)]">
              <Button variant="ghost" onClick={resetAvatar} className="flex-1">Reset</Button>
              <Button variant="primary" onClick={save} disabled={saving} className="flex-1">{saving ? 'Saving…' : 'Save Avatar'}</Button>
              <Link to="/account"><Button variant="ghost">Back</Button></Link>
            </div>
            {msg && <p className={`mt-3 text-sm ${msg.startsWith('Save failed') ? 'text-[var(--danger)]' : 'text-[var(--health)]'}`}>{msg}</p>}
          </div>
        </div>
      </main>
    </div>
  );
}

export default AvatarStudio;