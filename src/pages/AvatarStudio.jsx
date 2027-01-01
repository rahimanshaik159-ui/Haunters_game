import { useEffect, useRef, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useUser } from '../App.jsx';
import { fs } from '../services/firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';

// Lazy Three.js loader keeps main bundle small
let THREE = null;
const loadThree = async () => { if (THREE) return THREE; const m = await import('three'); THREE = m; return m; };

export default function AvatarStudio() {
  const u = useUser();
  const canvasRef = useRef(null);
  const sceneRef = useRef(null);
  const [cfg, setCfg] = useState({ skin: 0, hair: 0, shirt: 0, pants: 0, shoes: 0, headwear: 'none', accessory: 'none' });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');

  const setField = useCallback((k, v) => setCfg((c) => ({ ...c, [k]: v })), []);

  useEffect(() => {
    let disposed = false;
    (async () => {
      const THREE = await loadThree();
      if (disposed || !canvasRef.current) return;
      const canvas = canvasRef.current;
      const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      const scene = new THREE.Scene();
      scene.add(new THREE.AmbientLight(0xffffff, 0.5));
      const light = new THREE.DirectionalLight(0xffffff, 1.1);
      light.position.set(2, 4, 3);
      scene.add(light);

      const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
      camera.position.set(0, 1.4, 3.2);
      camera.lookAt(0, 1.1, 0);

      // Optimized humanoid character built from THREE primitives
      const group = new THREE.Group();
      const skinMat = new THREE.MeshStandardMaterial({ color: 0xf5c9a0 });
      const hairMat = new THREE.MeshStandardMaterial({ color: 0x1a1a1a });
      const shirtMat = new THREE.MeshStandardMaterial({ color: 0x22d3ee });
      const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1f2937 });
      const shoesMat = new THREE.MeshStandardMaterial({ color: 0x0b0b0b });

      // Head
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 32, 32), skinMat);
      head.position.y = 1.55; head.castShadow = true;
      // Hair
      const hair = new THREE.Mesh(new THREE.SphereGeometry(0.34, 24, 24, 0, Math.PI * 2, 0, Math.PI / 2), hairMat);
      hair.position.y = 1.7; hair.castShadow = true;
      // Body
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.4, 0.7, 16), shirtMat);
      body.position.y = 0.95; body.castShadow = true;
      // Legs
      const legs = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.14, 0.7, 12), pantsMat);
      legs.position.y = 0.35; legs.castShadow = true;
      // Feet
      const lFoot = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.3), shoesMat);
      lFoot.position.set(-0.12, 0.02, 0.05); lFoot.castShadow = true;
      const rFoot = lFoot.clone(); rFoot.position.x = 0.12;
      // Hat (headwear)
      const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.12, 24), hairMat);
      hat.position.y = 1.92; hat.visible = false;

      group.add(head, hair, body, legs, lFoot, rFoot, hat);
      scene.add(group);

      sceneRef.current = { renderer, scene, camera, group, skinMat, hairMat, shirtMat, pantsMat, shoesMat, head, hair, body, legs, lFoot, rFoot, hat };

      // Resize handler
      const resize = () => {
        const w = canvas.clientWidth || 320, h = canvas.clientHeight || 320;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
      };
      resize();
      window.addEventListener('resize', resize);

      // Drag-to-rotate
      let dragging = false, lastX = 0;
      const onDown = (e) => { dragging = true; lastX = e.touches ? e.touches[0].clientX : e.clientX; };
      const onMove = (e) => {
        if (!dragging) return;
        const x = e.touches ? e.touches[0].clientX : e.clientX;
        group.rotation.y += (x - lastX) * 0.008;
        lastX = x;
      };
      const onUp = () => { dragging = false; };
      canvas.addEventListener('mousedown', onDown);
      window.addEventListener('mousemove', onMove);
      window.addEventListener('mouseup', onUp);
      canvas.addEventListener('touchstart', onDown, { passive: false });
      window.addEventListener('touchmove', onMove, { passive: false });
      window.addEventListener('touchend', onUp);

      // Idle bob animation
      let start = Date.now();
      const animate = () => {
        if (!disposed) requestAnimationFrame(animate);
        const t = (Date.now() - start) / 1000;
        group.position.y = Math.sin(t * 1.5) * 0.02;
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

  // Apply colors based on cfg
  useEffect(() => {
    const s = sceneRef.current;
    if (!s) return;
    if (s.skinMat) s.skinMat.color.set([0xf5c9a0, 0xe0a878, 0xc68642, 0x8d5524, 0x5c3317][cfg.skin % 5] || 0xf5c9a0);
    if (s.hairMat) s.hairMat.color.set([0x1a1a1a, 0x3b2416, 0x8b5a2b, 0xd4a017, 0xc0392b, 0x9b59b6][cfg.hair % 6] || 0x1a1a1a);
    if (s.shirtMat) s.shirtMat.color.set([0x22d3ee, 0xff304f, 0x00d9ff, 0xffca45, 0xa855f7, 0x1f2937][cfg.shirt % 6] || 0x22d3ee);
    if (s.pantsMat) s.pantsMat.color.set([0x1f2937, 0x374151, 0x4b5563, 0x1e3a5f, 0x3f2a1d][cfg.pants % 5] || 0x1f2937);
    if (s.shoesMat) s.shoesMat.color.set([0x0b0b0b, 0xffffff, 0xff304f, 0x00d9ff, 0x00d9ff][cfg.shoes % 5] || 0x0b0b0b);
  }, [cfg]);

  // Load saved avatar from Firebase
  useEffect(() => {
    if (!fs || !u) return;
    getDoc(doc(fs, 'profiles', u.uid)).then(snap => {
      if (snap.exists() && snap.data().avatar) setCfg(normalizeAvatar(snap.data().avatar));
    }).catch(() => {});
  }, [u]);

  const normalizeAvatar = a => ({ skin: 0, hair: 0, shirt: 0, pants: 0, shoes: 0, headwear: 'none', accessory: 'none', ...a });

  const save = async () => {
    if (!fs || !u) return;
    setSaving(true); setMsg('');
    try {
      await setDoc(doc(fs, 'profiles', u.uid), { avatar: cfg }, { merge: true });
      setMsg('Avatar saved.');
    } catch (e) { setMsg('Save failed: ' + (e?.message || e)); }
    finally { setSaving(false); }
  };

  const resetAvatar = () => setCfg({ skin: 0, hair: 0, shirt: 0, pants: 0, shoes: 0, headwear: 'none', accessory: 'none' });

  // Zoom controls
  const zoom = useCallback((dir) => {
    const s = sceneRef.current;
    if (!s) return;
    const dist = Math.hypot(s.camera.position.x, s.camera.position.z);
    s.camera.position.z += dir * 0.4;
    s.camera.position.x = 0;
    s.camera.lookAt(0, 1.1, 0);
  }, []);

  const resetView = useCallback(() => {
    const s = sceneRef.current;
    if (!s) return;
    s.camera.position.set(0, 1.4, 3.2);
    s.camera.lookAt(0, 1.1, 0);
    s.group.rotation.set(0, 0, 0);
  }, []);

  // Color swatches UI helper
  const swatch = color => ({ width: 28, height: 28, borderRadius: 14, border: '2px solid #444', background: color, cursor: 'pointer' });
  const Option = ({ label, values, value, onChange }) => (
    <div style={{ marginBottom: 10 }}>
      <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 4 }}>{label}</div>
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        {values.map((v, i) => (
          <button key={i} type="button" onClick={() => onChange(i)}
            style={{ ...swatch(v), border: value === i ? '2px solid #22d3ee' : '1px solid #444' }} />
        ))}
      </div>
    </div>
  );

  return (
    <div className="card avatar-studio" style={{ maxWidth: 900, margin: '0 auto' }}>
      <h1>Avatar Studio</h1>
      <p style={{ color: 'var(--muted)', marginBottom: 12 }}>
        Drag to rotate • zoom • reset • save appearance
      </p>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        <div style={{ position: 'relative' }}>
          <div className="avatar-stage">
            <canvas ref={canvasRef} style={{ width: '100%', height: '100%', borderRadius: 12, background: 'radial-gradient(circle at 50% 30%, #1a2a3a, #07101b)' }} />
          </div>
          {loading && <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(7,16,27,0.7)', color: '#e8ecf5', borderRadius: 12 }}>Loading 3D…</div>}
          <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
            <button type="button" className="btn ghost" onClick={() => zoom(-1)}>− Zoom</button>
            <button type="button" className="btn ghost" onClick={() => zoom(1)}>+ Zoom</button>
            <button type="button" className="btn ghost" onClick={resetView}>Reset view</button>
          </div>
        </div>
        <div>
          <Option label="Skin" values={[0xf5c9a0,0xe0a878,0xc68642,0x8d5524,0x5c3317]} value={cfg.skin} onChange={(v) => setField('skin', v)} />
          <Option label="Hair" values={[0x1a1a1a,0x3b2416,0x8b5a2b,0xd4a017,0xc0392b,0x9b59b6]} value={cfg.hair} onChange={(v) => setField('hair', v)} />
          <Option label="Shirt" values={[0x22d3ee,0xff304f,0x00d9ff,0xffca45,0xa855f7,0x1f2937]} value={cfg.shirt} onChange={(v) => setField('shirt', v)} />
          <Option label="Pants" values={[0x1f2937,0x374151,0x4b5563,0x1e3a5f,0x3f2a1d]} value={cfg.pants} onChange={(v) => setField('pants', v)} />
          <Option label="Shoes" values={[0x0b0b0b,0xffffff,0xff304f,0x00d9ff,0x00d9ff]} value={cfg.shoes} onChange={(v) => setField('shoes', v)} />
          <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
            <button type="button" className="btn" onClick={resetAvatar} style={{ flex: 1 }}>Reset</button>
            <button type="button" className="btn g" onClick={save} disabled={saving}>{saving ? 'Saving…' : 'Save Avatar'}</button>
            <Link className="btn ghost" to="/account">Back to Profile</Link>
          </div>
          {msg && <p className={msg.startsWith('Save failed') ? 'err' : 'ok'} style={{ marginTop: 8 }}>{msg}</p>}
        </div>
      </div>
    </div>
  );
}