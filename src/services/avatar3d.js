// Modular 3D avatar built from Three.js primitives (zero-cost, no paid assets).
// Exposes named parts so clothing/hat/accessory can be swapped without rebuilding.
import * as THREE from 'three';

export const AVATAR_THEMES = {
  civilian: { shirt: '#22d3ee', pants: '#1f2937' },
  haunter: { shirt: '#ff2d4a', pants: '#374151' },
};

export const DEFAULT_AVATAR3D = { skin: 0, hair: 0, shirt: 0, pants: 0, shoes: 0, headwear: 'none', accessory: 'none', theme: 'civilian' };

export function normalizeAvatar3d(a) { return { ...DEFAULT_AVATAR3D, ...(a || {}) }; }

export function createAvatar3d(THREE) {
  const group = new THREE.Group();
  const SKINS = [0xf5c9a0, 0xe0a878, 0xc68642, 0x8d5524, 0x5c3317];
  const HAIRS = [0x1a1a1a, 0x3b2416, 0x8b5a2b, 0xd4a017, 0xc0392b, 0x9b59b6];
  const SHIRTS = [0x22d3ee, 0xff2d4a, 0x22c55e, 0xfacc15, 0xa855f7, 0x1f2937];
  const PANTS = [0x1f2937, 0x374151, 0x4b5563, 0x1e3a5f, 0x3f2a1d];
  const SHOES = [0x0b0b0b, 0xffffff, 0xff2d4a, 0x22d3ee, 0x22c55e];

  const mats = {
    skin: new THREE.MeshStandardMaterial({ color: SKINS[0] }),
    hair: new THREE.MeshStandardMaterial({ color: HAIRS[0] }),
    shirt: new THREE.MeshStandardMaterial({ color: SHIRTS[0] }),
    pants: new THREE.MeshStandardMaterial({ color: PANTS[0] }),
    shoes: new THREE.MeshStandardMaterial({ color: SHOES[0] }),
  };

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 32, 32), mats.skin);
  head.position.y = 1.55;
  head.castShadow = true;
  const hairMesh = new THREE.Mesh(new THREE.SphereGeometry(0.34, 24, 24, 0, Math.PI * 2, 0, Math.PI / 2), mats.hair);
  hairMesh.position.y = 1.7;
  hairMesh.castShadow = true;
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.4, 0.7, 16), mats.shirt);
  body.position.y = 0.95;
  body.castShadow = true;
  const legs = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.14, 0.7, 12), mats.pants);
  legs.position.y = 0.35;
  legs.castShadow = true;
  const lFoot = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.3), mats.shoes);
  lFoot.position.set(-0.12, 0.02, 0.05);
  lFoot.castShadow = true;
  const rFoot = lFoot.clone();
  rFoot.position.x = 0.12;
  const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.12, 24), mats.hair);
  hat.position.y = 1.92;
  hat.visible = false;

  group.add(head, hairMesh, body, legs, lFoot, rFoot, hat);

  const ids = { skin: 0, hair: 0, shirt: 0, pants: 0, shoes: 0, headwear: 'none' };

  function apply(a) {
    const n = normalizeAvatar3d(a);
    mats.skin.color.setHex(SKINS[n.skin % SKINS.length]);
    mats.hair.color.setHex(HAIRS[n.hair % HAIRS.length]);
    mats.shirt.color.setHex(SHIRTS[n.shirt % SHIRTS.length]);
    mats.pants.color.setHex(PANTS[n.pants % PANTS.length]);
    mats.shoes.color.setHex(SHOES[n.shoes % SHOES.length]);
    hairMesh.visible = n.headwear !== 'none'; // if hat covers hair
    hat.visible = n.headwear === 'hat';
    ids.skin = n.skin; ids.hair = n.hair; ids.shirt = n.shirt; ids.pants = n.pants; ids.shoes = n.shoes;
    ids.headwear = n.headwear;
  }

  return { group, apply, mats, head, hair: hairMesh, body, legs, lFoot, rFoot, hat, ids };
}
