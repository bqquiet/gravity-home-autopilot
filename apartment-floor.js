import * as THREE from 'three';

function glowGeometry(floorZones) {
  const positions = [];
  const coordinates = [];
  const indices = [];
  for (const { left, top, right, bottom } of floorZones) {
    const gap = Math.min(.18, (right - left) * .13, (bottom - top) * .13);
    const vertex = positions.length / 3;
    positions.push(
      left + gap, .024, top + gap,
      left + gap, .024, bottom - gap,
      right - gap, .024, bottom - gap,
      right - gap, .024, top + gap,
    );
    coordinates.push(0, 1, 0, 0, 1, 0, 1, 1);
    indices.push(vertex, vertex + 1, vertex + 2, vertex, vertex + 2, vertex + 3);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(coordinates, 2));
  geometry.setIndex(indices);
  return geometry;
}

function heatingRoute({ left, top, right, bottom }) {
  const alongX = right - left >= bottom - top;
  const padding = Math.min(.28, (right - left) * .22, (bottom - top) * .22);
  const firstLane = (alongX ? top : left) + padding;
  const lastLane = (alongX ? bottom : right) - padding;
  const laneCount = THREE.MathUtils.clamp(Math.round((lastLane - firstLane) / .58) + 1, 2, 11);
  const spacing = (lastLane - firstLane) / (laneCount - 1);
  const radius = spacing / 2;
  const lowEnd = (alongX ? left : top) + padding + radius;
  const highEnd = (alongX ? right : bottom) - padding - radius;
  const straightSteps = Math.max(1, Math.ceil((highEnd - lowEnd) / .17));
  const points = [];
  const addPoint = (along, across) => points.push(alongX ? [along, across] : [across, along]);
  addPoint(lowEnd, firstLane);

  for (let lane = 0; lane < laneCount; lane++) {
    const across = firstLane + lane * spacing;
    const forward = lane % 2 === 0;
    const start = forward ? lowEnd : highEnd;
    const end = forward ? highEnd : lowEnd;
    for (let step = 1; step <= straightSteps; step++) {
      addPoint(THREE.MathUtils.lerp(start, end, step / straightSteps), across);
    }
    if (lane === laneCount - 1) break;
    for (let step = 1; step <= 8; step++) {
      const angle = Math.PI * step / 8;
      const extension = Math.sin(angle) * radius * (forward ? 1 : -1);
      addPoint(end + extension, across + (1 - Math.cos(angle)) * radius);
    }
  }
  return points;
}

function traceGeometry(zone) {
  const route = heatingRoute(zone);
  const positions = new Float32Array(route.length * 6);
  const indices = [];
  const halfWidth = .029;
  for (let index = 0; index < route.length; index++) {
    const [x, z] = route[index];
    const [previousX, previousZ] = route[Math.max(0, index - 1)];
    const [nextX, nextZ] = route[Math.min(route.length - 1, index + 1)];
    const dx = nextX - previousX;
    const dz = nextZ - previousZ;
    const offset = halfWidth / Math.hypot(dx, dz);
    positions.set([x - dz * offset, .034, z + dx * offset, x + dz * offset, .034, z - dx * offset], index * 6);
    if (index < route.length - 1) {
      const vertex = index * 2;
      indices.push(vertex, vertex + 2, vertex + 1, vertex + 1, vertex + 2, vertex + 3);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.setDrawRange(0, 0);
  return geometry;
}

export function createFloorHeating(scene, target, floorZones, heatGradient) {
  const group = new THREE.Group();
  group.name = 'Underfloor heating demonstration';
  group.visible = false;
  const glowMaterial = new THREE.MeshBasicMaterial({
    map: heatGradient, transparent: true, opacity: 0, depthWrite: false, toneMapped: false,
  });
  const glow = new THREE.Mesh(glowGeometry(floorZones), glowMaterial);
  glow.renderOrder = 1;
  group.add(glow);

  const traceMaterial = new THREE.MeshBasicMaterial({
    color: '#f97820', transparent: true, opacity: 0, depthWrite: false, toneMapped: false,
  });
  const traces = floorZones.map(zone => {
    const trace = new THREE.Mesh(traceGeometry(zone), traceMaterial);
    trace.renderOrder = 2;
    group.add(trace);
    return trace.geometry;
  });
  scene.add(group);

  let lastStrength = 0;
  function setStrength(strength) {
    const progress = THREE.MathUtils.clamp(strength, 0, 1);
    if (progress === lastStrength) return;
    lastStrength = progress;
    group.visible = progress > 0;
    glowMaterial.opacity = progress * .66;
    traceMaterial.opacity = Math.sqrt(progress) * .91;
    for (const geometry of traces) {
      const segments = geometry.index.count / 6;
      geometry.setDrawRange(0, Math.floor(segments * progress) * 6);
    }
  }

  return { group, target, setStrength };
}
