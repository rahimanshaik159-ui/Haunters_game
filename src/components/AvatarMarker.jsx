import { Marker } from 'react-leaflet';
import L from 'leaflet';
import { avatarDataUrl } from '../services/avatar.js';

const cache = new Map();

function markerIcon({ avatar, name, team, alive, heading }) {
  const key = JSON.stringify({ avatar, name, team, alive, heading });
  if (cache.has(key)) return cache.get(key);
  const image = avatarDataUrl(avatar, 44);
  const border = team === 'haunter' ? '#ff304f' : '#00d9ff';
  const opacity = alive === false ? 0.45 : 1;
  const angle = Number.isFinite(heading) ? heading : 0;
  const html = `<div class="haunter-avatar-marker" style="--marker-border:${border};opacity:${opacity}"><img src="${image}" alt=""/><span class="haunter-avatar-heading" style="transform:rotate(${angle}deg)"></span><b>${String(name || 'Player').slice(0, 18)}</b></div>`;
  const icon = L.divIcon({ className: 'haunter-avatar-icon', html, iconSize: [64, 64], iconAnchor: [32, 32] });
  cache.set(key, icon);
  return icon;
}

export default function AvatarMarker({ position, avatar, name, team, alive, heading }) {
  if (!position || !Number.isFinite(position.lat) || !Number.isFinite(position.lng)) return null;
  return <Marker position={[position.lat, position.lng]} icon={markerIcon({ avatar, name, team, alive, heading })} />;
}

export { AvatarMarker };
