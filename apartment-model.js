const TAU = Math.PI * 2;

function makeRandom(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function surfaceTexture(THREE, kind) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const random = makeRandom([...kind].reduce((seed, char) => seed * 31 + char.charCodeAt(0), 665));

  if (kind === 'oak' || kind === 'walnut') {
    const channels = kind === 'oak' ? [190, 151, 113] : [139, 104, 79];
    for (let row = 0; row < 8; row += 1) {
      const top = row * 32;
      const breakAt = (row * 83 + 47) % 256;
      for (const [left, right] of [[0, breakAt], [breakAt, 256]]) {
        const tone = (random() - .5) * 26;
        ctx.fillStyle = `rgb(${channels.map(channel => Math.round(channel + tone)).join(',')})`;
        ctx.fillRect(left, top, right - left, 32);
        ctx.fillStyle = 'rgba(53, 36, 26, .20)';
        ctx.fillRect(left, top, 1, 32);
      }
      ctx.fillStyle = 'rgba(63,38,24,.24)';
      ctx.fillRect(0, top, 256, 1);
      ctx.fillStyle = 'rgba(255,226,184,.19)';
      ctx.fillRect(0, top + 1, 256, 1);
    }
    for (let grain = 0; grain < 650; grain += 1) {
      const x = random() * 256;
      const y = random() * 256;
      ctx.fillStyle = random() < .51 ? 'rgba(73,42,22,.057)' : 'rgba(255,232,193,.075)';
      ctx.fillRect(x, y, 5 + random() * 65, .55 + random());
    }
  } else if (kind === 'boucle' || kind === 'linen' || kind === 'wool') {
    const noise = ctx.createImageData(256, 256);
    const base = kind === 'wool' ? 228 : 241;
    for (let y = 0; y < 256; y += 1) {
      for (let x = 0; x < 256; x += 1) {
        const thread = kind === 'boucle' ? ((x + y) % 4 === 0 ? -13 : 2) : (x % 3 === 0 ? -7 : y % 3 === 0 ? -4 : 2);
        const tone = base + thread + (random() - .5) * 17;
        const pixel = (y * 256 + x) * 4;
        noise.data[pixel] = tone;
        noise.data[pixel + 1] = tone - 2;
        noise.data[pixel + 2] = tone - 5;
        noise.data[pixel + 3] = 255;
      }
    }
    ctx.putImageData(noise, 0, 0);
    if (kind !== 'linen') {
      for (let knot = 0; knot < 2300; knot += 1) {
        ctx.fillStyle = random() > .52 ? '#fffae62a' : '#5e483e12';
        ctx.fillRect(random() * 256, random() * 256, .7 + random() * 3, .45 + random() * 1.4);
      }
    }
  } else if (kind === 'travertine' || kind === 'slate') {
    const dark = kind === 'slate';
    ctx.fillStyle = dark ? '#aaa69f' : '#f4eadd';
    ctx.fillRect(0, 0, 256, 256);
    for (let vein = 0; vein < 86; vein += 1) {
      const offset = random() * 328 - 35;
      const tilt = (random() - .42) * 38;
      const width = random() * 11;
      ctx.beginPath();
      ctx.moveTo(-8, offset);
      ctx.bezierCurveTo(57, offset + tilt, 142, offset - tilt, 264, offset + tilt * .6);
      ctx.strokeStyle = random() > .53 ? '#8b6b5713' : '#e6dcca39';
      ctx.lineWidth = width + .28;
      ctx.stroke();
    }
    for (let pore = 0; pore < 1150; pore += 1) {
      ctx.fillStyle = random() > .5 ? '#6f574120' : '#faf2e368';
      ctx.fillRect(random() * 256, random() * 256, .4 + random() * 3, .4 + random());
    }
  } else {
    const dark = kind === 'stone';
    ctx.fillStyle = dark ? '#aaa197' : '#c5b9aa';
    ctx.fillRect(0, 0, 256, 256);
    for (let row = 0; row < 4; row += 1) {
      for (let column = 0; column < 4; column += 1) {
        const base = dark ? 149 : 181;
        const shade = Math.round(base + random() * 14);
        ctx.fillStyle = `rgb(${shade + 12},${shade + 6},${shade})`;
        ctx.fillRect(column * 64 + 1, row * 64 + 1, 63, 63);
      }
    }
    for (let fleck = 0; fleck < 1000; fleck += 1) {
      ctx.fillStyle = random() > .5 ? 'rgba(245,235,219,.07)' : 'rgba(75,61,49,.055)';
      ctx.fillRect(random() * 256, random() * 256, 2 * random() + .4, 2 * random() + .4);
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 4;
  return texture;
}

function roundedPath(path, width, depth, radius) {
  const x = width / 2;
  const z = depth / 2;
  const r = Math.min(radius, x - .001, z - .001);
  path.moveTo(-x + r, -z);
  path.lineTo(x - r, -z);
  path.quadraticCurveTo(x, -z, x, -z + r);
  path.lineTo(x, z - r);
  path.quadraticCurveTo(x, z, x - r, z);
  path.lineTo(-x + r, z);
  path.quadraticCurveTo(-x, z, -x, z - r);
  path.lineTo(-x, -z + r);
  path.quadraticCurveTo(-x, -z, -x + r, -z);
  return path;
}

function instanceStaticMeshes(THREE, group) {
  const batches = new Map();
  group.updateMatrixWorld(true);
  group.traverse(object => {
    if (!object.isMesh || object.material.transparent) return;
    const key = `${object.geometry.id}/${object.material.id}/${object.castShadow}`;
    const batch = batches.get(key) ?? [];
    batch.push(object);
    batches.set(key, batch);
  });
  for (const batch of batches.values()) {
    if (batch.length < 2) continue;
    const [source] = batch;
    const instances = new THREE.InstancedMesh(source.geometry, source.material, batch.length);
    instances.castShadow = source.castShadow;
    instances.receiveShadow = source.receiveShadow;
    batch.forEach((object, index) => {
      instances.setMatrixAt(index, object.matrixWorld);
      object.removeFromParent();
    });
    instances.computeBoundingSphere();
    group.add(instances);
  }
}

export function buildApartment(THREE) {
  const group = new THREE.Group();
  group.name = 'Gravity concept apartment';
  const windows = [];
  const lights = [];
  const fixtures = [];
  const shades = { living: [], bedroom: [] };
  const vector = (x, y, z) => new THREE.Vector3(x, y, z);
  const anchors = {
    living: vector(8.65, .5, 3.45), bedroom: vector(8.35, .6, 8.4), hall: vector(2.7, .2, 5.82),
    bath: vector(2.45, .35, 8.87), kitchen: vector(4, .55, 2.3), balcony: vector(13.15, .35, 5.7),
    panel: vector(.217, .90, 1.73), climate: vector(8.82, 1.28, .24), floor: vector(5.82, .27, 4.31),
    dining: vector(5.72, .76, 2.88), desk: vector(10.55, .75, 6.5), entry: vector(.93, .27, 6.56),
    bedside: vector(10.01, .904, 10.13),
    valve: vector(4.35, .75, 8.55),
  };

  const paint = (color, roughness = .78, options = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...options });
  const m = {
    terrazzo: paint('#a89786'), cap: paint('#cebca7'), plaster: paint('#e4d9cb'), cream: paint('#eee6d8'),
    oak: paint('#b58b66'), walnut: paint('#674535'), dark: paint('#2d2826', .5), brass: paint('#a38155', .3, { metalness: .48 }),
    moss: paint('#536156'), olive: paint('#858963'), sage: paint('#829076'), linen: paint('#d0c2ad'), ivory: paint('#ede3d3'),
    cognac: paint('#a2563b'), rug: paint('#a6957e', .97), sand: paint('#c1aa8f'), grout: paint('#a2988c'),
    clay: paint('#ad6a52'), ceramic: paint('#f0e8db', .3), steel: paint('#8a8073', .36, { metalness: .51 }),
    glass: paint('#94b8ba', .2, { transparent: true, opacity: .26, depthWrite: false }),
    blueGlass: paint('#9babac', .23, { transparent: true, opacity: .38, depthWrite: false }),
    monitor: paint('#1f292b', .23), glow: paint('#fff0d9', .45, { emissive: '#d9944e', emissiveIntensity: .32 }),
    fridge: paint('#aaa59e', .37, { metalness: .49 }), wash: paint('#c7b9a7'), stone: paint('#e9dac5', .53),
    bronze: paint('#5e453b', .44, { metalness: .48 }), piping: paint('#a68c72', .96), sageFabric: paint('#879074', .88),
    creamFabric: paint('#ebdfcd', .87), slate: paint('#afa399', .68), mirror: paint('#c3d5d3', .16, { metalness: .16 }),
  };
  for (const [kind, materials] of [
    ['boucle', [m.ivory, m.creamFabric]], ['linen', [m.linen, m.sageFabric, m.wash]],
    ['wool', [m.rug, m.sand]], ['travertine', [m.stone]], ['slate', [m.slate, m.terrazzo]],
  ]) {
    const map = surfaceTexture(THREE, kind);
    for (const material of materials) material.map = map;
  }
  const emitters = new Map();
  function roomEmitter(room, on = .68) {
    if (emitters.has(room)) return emitters.get(room);
    const material = paint('#fff0d9', .36, { emissive: '#eead65', emissiveIntensity: on });
    fixtures.push({ room, material, on });
    emitters.set(room, material);
    return material;
  }

  const cube = new THREE.BoxGeometry(1, 1, 1);
  const cylinder = new THREE.CylinderGeometry(1, 1, 1, 18);
  const ellipsoid = new THREE.SphereGeometry(1, 14, 10);
  const beveled = new Map();

  function mesh(geo, material, x, y, z, parent = group) {
    const object = new THREE.Mesh(geo, material);
    object.position.set(x, y, z);
    object.castShadow = !material.transparent;
    object.receiveShadow = true;
    parent.add(object);
    return object;
  }

  function block(material, x, y, z, width, height, depth, parent = group) {
    const object = mesh(cube, material, x, y, z, parent);
    object.scale.set(width, height, depth);
    return object;
  }

  function rounded(material, x, y, z, width, height, depth, radius = .08, parent = group) {
    const key = `${width}/${height}/${depth}/${radius}`;
    if (!beveled.has(key)) {
      const radiusInPlane = Math.min(radius, width / 3, depth / 3);
      const bevel = Math.min(radiusInPlane / 2, height / 3, .064);
      const shape = roundedPath(new THREE.Shape(), width - bevel * 2, depth - bevel * 2, radiusInPlane);
      const geo = new THREE.ExtrudeGeometry(shape, { depth: height - bevel * 2, steps: 1, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 4 });
      geo.rotateX(-Math.PI / 2);
      geo.translate(0, -(height - bevel * 2) / 2, 0);
      geo.computeVertexNormals();
      beveled.set(key, geo);
    }
    return mesh(beveled.get(key), material, x, y, z, parent);
  }

  function at(x, y, z, angle = 0) {
    const part = new THREE.Group();
    part.position.set(x, y, z);
    part.rotation.y = angle;
    group.add(part);
    return part;
  }

  function post(material, x, y, z, radius, height, parent = group) {
    const object = mesh(cylinder, material, x, y, z, parent);
    object.scale.set(radius, height, radius);
    return object;
  }

  function sphere(material, x, y, z, width, height, depth, parent = group) {
    const object = mesh(ellipsoid, material, x, y, z, parent);
    object.scale.set(width, height, depth);
    return object;
  }

  function rod(material, from, to, size, parent = group) {
    const delta = to.clone().sub(from);
    const center = from.clone().lerp(to, .5);
    const tube = post(material, center.x, center.y, center.z, size, delta.length(), parent);
    tube.quaternion.setFromUnitVectors(vector(0, 1, 0), delta.normalize());
    return tube;
  }

  function ring(material, x, y, z, radius, thickness, parent = group) {
    const torus = mesh(new THREE.TorusGeometry(radius, thickness, 9, 24), material, x, y, z, parent);
    torus.rotation.x = -Math.PI / 2;
    return torus;
  }

  function basin(material, x, y, z, width, depth, height, radius, rimWidth) {
    const outline = roundedPath(new THREE.Shape(), width, depth, radius);
    outline.holes.push(roundedPath(new THREE.Path(), width - rimWidth * 2, depth - rimWidth * 2, radius * .83));
    const geo = new THREE.ExtrudeGeometry(outline, { depth: height, steps: 1, bevelEnabled: true, bevelSegments: 2, curveSegments: 7, bevelSize: .026, bevelThickness: .035 });
    geo.rotateX(-Math.PI / 2);
    return mesh(geo, material, x, y, z);
  }

  const curtainTexture = m.linen.map;
  const fabricDropMaterial = paint('#9b9d79', .93, { map: curtainTexture, side: THREE.DoubleSide });
  const scarfMaterial = paint('#996a53', .91, { map: curtainTexture, side: THREE.DoubleSide });

  function drape(material, x, y, z, width, length, drop, angle, parent = group, edge = .66) {
    const widthSteps = 18;
    const lengthSteps = 26;
    const positions = [];
    const uv = [];
    const indices = [];
    for (let v = 0; v <= lengthSteps; v += 1) {
      const along = v / lengthSteps;
      const fold = Math.max(0, (along - edge) / (1 - edge));
      for (let u = 0; u <= widthSteps; u += 1) {
        const across = u / widthSteps;
        const ripple = Math.sin(across * Math.PI * 7 + along * Math.PI * 3) * (.009 + fold * .025);
        const rolled = Math.sin(across * Math.PI) * (1 - fold) * .029;
        positions.push((across - .5) * (width - fold * .028), ripple + rolled - fold ** 1.3 * drop, along * length - fold ** 2 * .14);
        uv.push(across * 1.3, along);
        const current = v * (widthSteps + 1) + u;
        if (u < widthSteps && v < lengthSteps) {
          const below = current + widthSteps + 1;
          indices.push(current, below, current + 1, current + 1, below, below + 1);
        }
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    const cloth = mesh(geometry, material, x, y, z, parent);
    cloth.rotation.y = angle;
    return cloth;
  }

  function curvedTube(material, points, radius, parent = group) {
    const curve = new THREE.CatmullRomCurve3(points.map(point => vector(...point)));
    return mesh(new THREE.TubeGeometry(curve, 19, radius, 8), material, 0, 0, 0, parent);
  }

  let shadeMap = null;
  if (typeof document !== 'undefined') {
    const shadeCanvas = document.createElement('canvas');
    shadeCanvas.width = shadeCanvas.height = 128;
    const context = shadeCanvas.getContext('2d');
    if (context) {
      const gradient = context.createRadialGradient(64, 64, 3, 64, 64, 64);
      gradient.addColorStop(0, '#32201499');
      gradient.addColorStop(.58, '#49312444');
      gradient.addColorStop(1, '#49312400');
      context.fillStyle = gradient;
      context.fillRect(0, 0, 128, 128);
      shadeMap = new THREE.CanvasTexture(shadeCanvas);
      shadeMap.colorSpace = THREE.SRGBColorSpace;
    }
  }
  const shaded = shadeMap && new THREE.MeshBasicMaterial({ map: shadeMap, transparent: true, depthWrite: false });
  function softContact(x, z, width, depth, ground = .014) {
    if (!shaded) return;
    const shadow = mesh(new THREE.PlaneGeometry(width, depth), shaded, x, ground, z);
    shadow.rotation.x = -Math.PI / 2;
    shadow.receiveShadow = false;
  }

  function slab(points, thickness, topY, material, bevel = .045) {
    const shape = new THREE.Shape();
    points.forEach(([x, z], index) => { if (index === 0) shape.moveTo(x, -z); else shape.lineTo(x, -z); });
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, { depth: thickness, steps: 1, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2 });
    geo.rotateX(-Math.PI / 2);
    return mesh(geo, material, 0, topY - thickness - bevel, 0);
  }

  const surfaceMaps = Object.fromEntries(['oak', 'walnut', 'tile', 'stone'].map(kind => [kind, surfaceTexture(THREE, kind)]));
  const looseMaterials = { oak: '#bd9a78', walnut: '#876b52', tile: '#c3b5a4', stone: '#ac9e92' };
  const floorZones = [];
  function floor(kind, left, top, right, bottom) {
    const width = right - left;
    const depth = bottom - top;
    const material = paint(looseMaterials[kind], .87);
    const texture = surfaceMaps[kind];
    if (texture) {
      const map = texture.clone();
      const repeat = kind === 'tile' || kind === 'stone' ? 2.6 : 3.2;
      map.repeat.set(width / repeat, depth / repeat);
      material.map = map;
      material.color.set('#ffffff');
    }
    const board = mesh(new THREE.PlaneGeometry(width, depth), material, left + width / 2, .007, top + depth / 2);
    board.rotation.x = -Math.PI / 2;
    board.castShadow = false;
    floorZones.push({ left, top, right, bottom });
  }

  const perimeter = [[2.64, 0], [11.55, 0], [11.55, 1], [12.04, 1], [12.04, 0], [14, 0], [14, 11.15], [3.02, 11.15], [3.02, 10.35], [.62, 10.35], [.62, 7.13], [0, 7.13], [0, 1.05], [2.64, 1.05]];
  slab(perimeter, .27, -.055, m.terrazzo, .065);
  slab(perimeter, .07, .001, m.cap, .033);
  floor('oak', 2.86, .15, 11.48, 5.73);
  floor('oak', 5.42, 5.8, 11.47, 11.05);
  floor('walnut', .12, 4.78, 5.42, 7);
  floor('walnut', .12, 1.17, 2.78, 4.78);
  floor('walnut', 4.52, 7, 5.42, 11.04);
  floor('stone', .7, 7.18, 4.52, 10.32);
  floor('stone', 3.03, 10.32, 4.52, 11.06);
  floor('tile', 12.05, .1, 13.92, 11.02);

  function wall(x1, z1, x2, z2, height = 1.54, width = .16, material = m.plaster) {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const length = Math.hypot(dx, dz);
    const pos = at((x1 + x2) / 2, 0, (z1 + z2) / 2, -Math.atan2(dz, dx));
    block(material, 0, height / 2, 0, length, height, width, pos);
    block(m.cap, 0, height - .008, 0, length + .025, .03, width + .029, pos);
    if (height > .75) block(m.oak, 0, .07, 0, length, .14, width + .029, pos);
  }

  function glazing(x1, z1, x2, z2, height, panels = 2, tint = m.glass) {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const length = Math.hypot(dx, dz);
    const frame = at((x1 + x2) / 2, 0, (z1 + z2) / 2, -Math.atan2(dz, dx));
    const spacing = length / panels;
    block(m.walnut, 0, .18, 0, length, .09, .09, frame);
    block(m.walnut, 0, height, 0, length, .07, .065, frame);
    for (let panel = 0; panel <= panels; panel += 1) {
      const position = -length / 2 + spacing * panel;
      block(m.walnut, position, (height + .2) / 2, 0, .055, height - .2, .075, frame);
      if (panel < panels) windows.push(block(tint, position + spacing / 2, (height + .2) / 2, 0, spacing - .054, height - .23, .022, frame));
    }
    return frame;
  }

  wall(2.7, .08, 11.54, .08, 1.76);
  wall(.08, 1.12, 2.7, 1.12, 1.45);
  wall(.08, 1.12, .08, 6.09, 1.4);
  wall(2.7, .08, 2.7, 4.84, 1.51, .18);
  wall(.08, 4.73, .91, 4.73, 1.42);
  wall(1.95, 4.73, 2.7, 4.73, 1.35);
  wall(.08, 7.06, .91, 7.06, .65);
  wall(1.99, 7.06, 5.47, 7.06, .71);
  wall(.67, 7.08, .67, 10.35, 1.42);
  wall(.67, 10.35, 3.13, 10.35, .5);
  wall(3.13, 10.35, 3.13, 11.1, .53);
  wall(3.13, 11.08, 11.55, 11.08, .51);
  wall(4.48, 7.06, 4.48, 11.08, .88);
  wall(5.46, 6.93, 5.46, 11.08, 1.25, .18);
  wall(5.46, 5.76, 9.95, 5.76, 1.15);
  wall(11.03, 5.76, 11.55, 5.76, .72);
  wall(11.55, .08, 11.55, 1.24, 1.4);
  wall(11.55, 4.45, 11.55, 6.3, 1.06);
  wall(11.55, 10.26, 11.55, 11.08, .67);
  glazing(11.55, 1.24, 11.55, 4.45, 1.38, 3);
  glazing(11.55, 6.3, 11.55, 10.26, 1.25, 4);
  wall(12.1, .08, 13.93, .08, .42);
  wall(12.04, 11.08, 13.93, 11.08, .44);
  glazing(13.93, .08, 13.93, 11.08, .94, 8);

  const random = makeRandom(9113);
  const planterVessel = new THREE.CylinderGeometry(.225, .15, .32, 16);
  function plant(x, z, scale = 1, base = 0) {
    const pot = at(x, base, z, random() * TAU);
    pot.scale.setScalar(scale);
    mesh(planterVessel, m.clay, 0, .17, 0, pot);
    post(m.walnut, 0, .337, 0, .193, .038, pot);
    const greens = [m.moss, m.olive, m.sage];
    for (let branch = 0; branch < 7; branch += 1) {
      const angle = branch * TAU / 7;
      const spread = .17 + random() * .14;
      const center = vector(Math.cos(angle) * spread, .53 + random() * .38, Math.sin(angle) * spread);
      rod(m.moss, vector(0, .34, 0), center, .012, pot);
      const leaf = sphere(greens[branch % greens.length], center.x, center.y, center.z, .17 + random() * .05, .05, .10, pot);
      leaf.rotation.y = -angle;
      leaf.rotation.z = .2 + random() * .6;
    }
  }

  function rug(x, z, width, depth, rugMaterial = m.rug, stripeMaterial = m.sand) {
    rounded(rugMaterial, x, .017, z, width, .025, depth, .125);
    for (const xEdge of [-1, 1]) {
      const stripe = block(stripeMaterial, x + xEdge * (width / 2 - .11), .032, z, .029, .005, depth - .19);
      stripe.castShadow = false;
    }
    for (const zEdge of [-1, 1]) {
      const stripe = block(stripeMaterial, x, .032, z + zEdge * (depth / 2 - .11), width - .19, .005, .029);
      stripe.castShadow = false;
    }
  }

  function practical(room, x, y, z, intensity, color = '#ffba79') {
    const light = new THREE.PointLight(color, intensity, 4.8, 2);
    light.position.set(x, y, z);
    light.userData.room = room;
    light.userData.baseIntensity = intensity;
    group.add(light);
    lights.push(light);
  }

  function pillow(material, x, y, z, width, depth, angle, parent = group) {
    const cushion = rounded(material, x, y, z, width, .13, depth, .16, parent);
    cushion.rotation.y = angle;
    cushion.rotation.x = -.17;
    return cushion;
  }

  function chair(x, z, angle, fabric) {
    const chair = at(x, 0, z, angle);
    for (const x of [-.24, .24]) for (const z of [-.23, .22]) {
      rod(m.walnut, vector(x * 1.16, .025, z * 1.16), vector(x, .38, z), .034, chair);
    }
    rounded(fabric, 0, .42, 0, .73, .16, .72, .15, chair);
    const back = rounded(fabric, 0, .69, .294, .73, .43, .16, .12, chair);
    back.rotation.x = .17;
  }

  function lamp(room, x, z, top, material = m.brass, baseHeight = .02) {
    post(material, x, baseHeight + .04, z, .17, .07);
    post(material, x, (top + baseHeight) / 2, z, .023, top - baseHeight);
    mesh(new THREE.CylinderGeometry(.17, .27, .25, 20), m.linen, x, top, z);
    post(roomEmitter(room), x, top - .12, z, .245, .022);
    practical(room, x, top - .11, z, room === 'bedside' ? 5.1 : 1.25);
  }

  function wallArt(x, y, z, width, height, tones) {
    const outline = at(x, y, z);
    block(m.walnut, 0, 0, 0, width, height, .039, outline);
    block(m.cream, 0, 0, .021, width - .063, height - .063, .005, outline);
    for (const [index, tone] of tones.entries()) {
      const hue = paint(tone, 1);
      const blot = sphere(hue, (index - 1) * width * .112, (index - 1) * height * -.13, .028 + index * .002, width * .205, height * .17, .003, outline);
      blot.rotation.z = -.45 + index * .55;
      blot.castShadow = false;
    }
  }

  // Living and dining occupy the shared great room in the supplied plan.
  rug(8.86, 3.14, 4.03, 3.86);
  softContact(8.91, 4.29, 4.12, 1.8, .041);
  softContact(9.43, 2.8, 2.24, 1.7, .041);
  softContact(7.48, 2.12, 1.33, 1.23, .041);
  softContact(5.71, 2.88, 2.5, 2.5);
  const sofa = at(8.92, 0, 4.26);
  rounded(m.walnut, 0, .13, 0, 3.36, .15, 1.09, .25, sofa);
  rounded(m.ivory, 0, .36, 0, 3.52, .42, 1.25, .22, sofa);
  for (const x of [-1.07, 0, 1.07]) {
    rounded(m.linen, x, .62, -.08, .99, .18, .87, .14, sofa);
    const back = rounded(m.ivory, x, .84, .48, .99, .42, .25, .15, sofa);
    back.rotation.x = .17;
  }
  rounded(m.ivory, -1.61, .66, .02, .35, .4, 1.17, .16, sofa);
  rounded(m.ivory, 1.61, .66, .02, .35, .4, 1.17, .16, sofa);
  pillow(m.sageFabric, -1.06, .79, .25, .49, .43, .25, sofa).rotation.z = -.17;
  pillow(m.clay, .86, .8, .21, .48, .46, -.24, sofa).rotation.z = .22;
  drape(scarfMaterial, 1.609, .902, -.341, .321, 1.185, .55, .018, sofa, .81);
  chair(7.48, 2.12, -.52, m.sageFabric);
  post(m.walnut, 9.21, .23, 2.76, .25, .36);
  post(m.stone, 9.21, .44, 2.76, .65, .11);
  post(m.bronze, 9.98, .163, 2.99, .17, .29);
  post(m.walnut, 9.98, .325, 2.99, .364, .066);
  const coffeeBook = block(m.cream, 9.02, .506, 2.75, .34, .035, .23);
  coffeeBook.rotation.y = .24;
  block(m.sageFabric, 9.029, .528, 2.75, .347, .013, .235).rotation.y = .24;
  post(m.cognac, 9.43, .54, 2.66, .075, .081);
  post(m.ceramic, 10.04, .382, 3.03, .115, .035);
  post(m.stone, 10.72, .046, 3.43, .23, .075);
  curvedTube(m.brass, [[10.72, .09, 3.43], [10.72, 1.05, 3.43], [10.44, 1.73, 3.19], [9.84, 1.98, 2.93], [9.31, 1.86, 2.76]], .025);
  post(m.bronze, 9.31, 1.81, 2.76, .06, .1);
  ring(m.brass, 9.31, 1.74, 2.76, .27, .037);
  ring(roomEmitter('living', .88), 9.31, 1.716, 2.76, .255, .025);
  practical('living', 9.31, 1.69, 2.76, 1.25);
  plant(10.75, .61, 1.19);
  plant(7.23, .52, .72);

  block(m.walnut, 8.73, .93, .172, 2.44, 1.53, .046);
  for (let slat = 0; slat < 36; slat += 1) {
    block(slat % 3 ? m.oak : m.walnut, 7.55 + slat * .067, .94, .205, .041, 1.47, .032);
  }
  rounded(m.walnut, 8.72, .32, .48, 2.6, .32, .54, .07);
  for (const face of [-.83, 0, .83]) {
    block(m.oak, 8.72 + face, .33, .76, .75, .23, .035);
    block(m.bronze, 8.72 + face, .403, .787, .24, .025, .025);
  }
  block(roomEmitter('living'), 8.72, .14, .62, 2.38, .02, .045);
  rounded(m.dark, 8.72, 1.041, .299, 1.94, .96, .08, .07);
  rounded(m.monitor, 8.72, 1.041, .342, 1.79, .83, .02, .05);
  rounded(m.cream, 8.82, 1.53, .272, 1.66, .25, .2, .075);
  block(m.grout, 8.82, 1.475, .382, 1.29, .028, .012);
  wallArt(6.42, 1.08, .194, .79, .67, ['#ac754e', '#727c70', '#d6b691']);

  post(m.walnut, 5.71, .33, 2.88, .083, .61);
  post(m.walnut, 5.71, .065, 2.88, .48, .1);
  post(m.walnut, 5.71, .659, 2.88, .744, .09);
  post(m.oak, 5.71, .712, 2.88, .79, .081);
  for (const angle of [0, Math.PI / 2, Math.PI, 3 * Math.PI / 2]) {
    const x = 5.71 + Math.sin(angle) * 1.11;
    const z = 2.88 + Math.cos(angle) * 1.11;
    chair(x, z, angle, angle === Math.PI / 2 ? m.sageFabric : m.linen);
  }
  for (const z of [2.5, 3.28]) {
    post(m.cream, 5.72, .758, z, .196, .02);
    ring(m.ceramic, 5.72, .773, z, .166, .013);
    post(m.blueGlass, 5.99, .815, z, .053, .118);
  }
  const teaBowl = post(m.stone, 5.43, .798, 2.89, .145, .079);
  teaBowl.scale.x *= 1.26;
  post(m.cognac, 5.42, .848, 2.89, .08, .106);

  // Kitchen millwork follows the short leg of the shared room.
  softContact(3.7, 2.5, 1.49, 4.26);
  rounded(m.fridge, 3.73, .955, .53, .83, 1.87, .86, .08);
  block(m.fridge, 3.73, .59, 1.008, .76, .93, .048);
  block(m.dark, 3.73, 1.13, 1.0, .77, .028, .037);
  block(m.dark, 4.028, 1.38, 1.013, .035, .3, .048);
  block(m.dark, 4.028, .84, 1.043, .035, .25, .048);
  for (let index = 0; index < 5; index += 1) {
    const z = 1.31 + index * .685;
    block(m.moss, 3.66, .337, z, .76, .65, .65);
    block(m.olive, 4.048, .325, z, .056, .52, .592);
    block(m.brass, 4.078, .51, z + .15, .027, .029, .175);
  }
  rounded(m.stone, 3.69, .733, 2.67, .91, .085, 3.41, .08);
  block(m.stone, 3.249, .94, 2.84, .09, .36, 2.93);
  for (let tile = 0; tile < 8; tile += 1) block(m.grout, 3.298, .94, 1.43 + .368 * tile, .004, .34, .011);
  rounded(m.dark, 3.72, .77, 1.6, .48, .029, .5, .08);
  for (const x of [3.61, 3.84]) for (const z of [1.48, 1.71]) ring(m.steel, x, .792, z, .082, .009);
  rounded(m.steel, 3.72, .778, 2.46, .48, .028, .61, .1);
  rounded(m.dark, 3.72, .794, 2.46, .36, .009, .46, .09);
  const faucet = new THREE.CatmullRomCurve3([vector(3.435, .774, 2.45), vector(3.435, .98, 2.45), vector(3.52, 1.03, 2.45), vector(3.65, .928, 2.45)]);
  mesh(new THREE.TubeGeometry(faucet, 12, .019, 7), m.brass, 0, 0, 0);
  rounded(m.oak, 3.7, .781, 3.64, .33, .026, .47, .055);
  post(m.ceramic, 3.74, .811, 3.64, .084, .035);
  post(m.sage, 3.73, .877, 3.65, .062, .11);
  plant(3.7, 4.11, .48, .769);
  for (const z of [1.6, 2.36, 3.12]) {
    block(m.cream, 3.44, 1.46, z, .45, .49, .72);
    block(m.ivory, 3.68, 1.46, z, .045, .445, .659);
    block(m.brass, 3.715, 1.275, z + .16, .034, .019, .141);
  }
  block(roomEmitter('kitchen', .75), 3.66, 1.203, 2.36, .043, .026, 2.16);
  practical('kitchen', 4.3, 1.23, 2.5, 1.45);

  // Bedroom, bathroom and vestibule remain legible at the same camera angle.
  rug(8.32, 8.39, 4.09, 4.44, m.olive, m.sand);
  softContact(8.23, 9.06, 3.51, 3.73, .042);
  softContact(8.23, 7.04, 2.68, 1.05, .042);
  rounded(m.walnut, 8.23, .27, 8.98, 2.72, .34, 3.14, .16);
  rounded(m.ivory, 8.23, .508, 8.93, 2.65, .31, 3.08, .23);
  rounded(m.creamFabric, 8.23, .706, 8.97, 2.57, .15, 2.94, .24);
  rounded(m.sageFabric, 8.23, .787, 8.39, 2.62, .095, 1.66, .18);
  rounded(m.sageFabric, 8.23, .845, 8.76, 2.54, .058, .43, .107);
  drape(fabricDropMaterial, 8.27, .868, 8.37, 2.65, 1.24, .43, Math.PI);
  rounded(m.cognac, 8.23, .751, 10.51, 2.76, 1.045, .22, .13);
  for (let panel = 0; panel < 7; panel += 1) rounded(m.cognac, 7.097 + panel * .378, .736, 10.365, .337, .882, .159, .087);
  block(roomEmitter('bedroom', .61), 8.23, 1.21, 10.501, 2.33, .015, .029);
  for (const x of [7.62, 8.83]) {
    pillow(m.cream, x, .82, 9.97, 1.01, .68, .036);
    pillow(m.ivory, x, .89, 9.61, .79, .43, -.045);
  }
  for (const x of [6.45, 10.01]) {
    rounded(m.walnut, x, .377, 10.15, .78, .58, .64, .09);
    rounded(m.stone, x, .677, 10.15, .82, .057, .67, .08);
    for (const y of [.284, .461]) {
      block(m.oak, x, y, 9.822, .687, .146, .034);
      block(m.brass, x, y, 9.8, .24, .021, .022);
    }
    lamp(x === anchors.bedside.x ? 'bedside' : 'bedroom', x, 10.13, 1.014, m.brass, .683);
  }
  post(m.ceramic, 10.22, .734, 10.0, .083, .07);
  rounded(m.sageFabric, 8.23, .306, 7.02, 2.18, .44, .64, .2);
  rounded(m.olive, 8.23, .505, 7.02, 2.1, .095, .62, .16);
  for (const x of [7.39, 9.07]) post(m.walnut, x, .11, 7.02, .065, .21);
  rounded(m.oak, 6.12, .49, 6.25, 1.03, .82, .61, .08);
  block(m.walnut, 10.52, .689, 6.51, 1.43, .096, .64);
  for (const x of [9.91, 11.12]) for (const z of [6.25, 6.77]) post(m.bronze, x, .356, z, .026, .663);
  const deskBook = block(m.clay, 10.21, .762, 6.54, .291, .041, .23);
  deskBook.rotation.y = .18;
  block(m.cream, 10.2, .785, 6.54, .257, .012, .191).rotation.y = .18;
  post(m.brass, 10.92, .865, 6.4, .022, .26);
  post(m.brass, 10.92, .737, 6.4, .094, .025);
  sphere(roomEmitter('bedroom'), 10.91, .992, 6.4, .078, .047, .078);
  chair(10.53, 7.145, .03, m.creamFabric);

  softContact(1.75, 9.5, 2.08, 1.64);
  rounded(m.ceramic, 1.74, .193, 9.5, 1.62, .31, 1.18, .29);
  basin(m.ceramic, 1.74, .301, 9.5, 1.7, 1.24, .248, .31, .127);
  rounded(m.blueGlass, 1.74, .367, 9.5, 1.43, .024, .971, .28);
  ring(m.steel, 2.22, .387, 9.5, .059, .012);
  rod(m.steel, vector(1.11, .54, 9.38), vector(1.11, .75, 9.38), .025);
  rod(m.steel, vector(1.11, .75, 9.38), vector(1.31, .75, 9.38), .025);
  rounded(m.ceramic, 1.19, .36, 7.79, .47, .64, .51, .14);
  rounded(m.ceramic, 1.53, .27, 7.78, .62, .28, .53, .22);
  const seat = ring(m.cream, 1.65, .419, 7.78, .205, .054);
  seat.scale.x = 1.17;
  rounded(m.walnut, 3.87, .405, 8.29, .83, .66, .8, .09);
  rounded(m.stone, 3.87, .772, 8.29, .93, .09, .86, .12);
  basin(m.ceramic, 3.87, .805, 8.29, .68, .59, .091, .14, .081);
  rounded(m.blueGlass, 3.87, .82, 8.29, .49, .01, .4, .11);
  ring(m.steel, 3.87, .837, 8.29, .042, .01);
  rod(m.steel, vector(4.14, .886, 8.16), vector(4.14, 1.093, 8.16), .028);
  rounded(m.walnut, 4.382, 1.24, 8.29, .051, .59, .73, .09);
  rounded(m.mirror, 4.307, 1.24, 8.29, .029, .52, .66, .07);
  block(roomEmitter('bath', .55), 4.3, 1.551, 8.29, .067, .038, .56);
  for (const z of [9.1, 9.38]) {
    rod(m.brass, vector(4.34, .726, z - .105), vector(4.34, .726, z + .105), .016);
    rounded(m.wash, 4.305, .604, z, .081, .265, .14, .044);
  }
  const valve = anchors.valve;
  rod(m.brass, vector(valve.x, .11, valve.z), vector(valve.x, valve.y + .075, valve.z), .032);
  sphere(m.bronze, valve.x, valve.y, valve.z, .06, .07, .065);
  block(m.cognac, valve.x - .027, valve.y + .084, valve.z, .141, .052, .035);
  const bathMat = rounded(m.linen, 2.79, .024, 8.52, 1.45, .027, .8, .17);
  bathMat.castShadow = false;
  practical('bath', 2.45, 1.41, 8.87, .85);

  rug(2.35, 6.07, 2.65, 1.19, m.sand, m.linen);
  softContact(.62, 5.36, 1.16, 1.61);
  rounded(m.walnut, .62, .301, 5.36, .74, .58, 1.43, .07);
  rounded(m.linen, .62, .634, 5.36, .78, .126, 1.43, .15);
  rounded(m.bronze, .202, 1.07, 5.47, .056, .898, .763, .08);
  rounded(m.mirror, .237, 1.071, 5.47, .036, .826, .695, .078);
  block(roomEmitter('hall', .58), .256, 1.542, 5.47, .031, .028, .558);
  const cabinet = new THREE.Group();
  cabinet.position.copy(anchors.panel);
  cabinet.rotation.y = Math.PI / 2;
  const cabinetShell = paint('#d9dedf', .56, { metalness: .1 });
  const cabinetFrame = paint('#f5f5f2', .43, { metalness: .08 });
  const cabinetGreen = paint('#3a8654', .45);
  rounded(cabinetShell, 0, 0, .003, .72, 1.015, .216, .041, cabinet);
  rounded(cabinetFrame, 0, 0, .114, .665, .965, .065, .025, cabinet);
  block(cabinetGreen, 0, .422, .154, .595, .059, .015, cabinet);
  block(m.dark, 0, -.051, .147, .493, .653, .018, cabinet);
  block(m.slate, 0, .183, .161, .434, .102, .022, cabinet);
  for (const y of [-.321, -.183, -.045]) {
    block(cabinetShell, 0, y, .171, .452, .081, .023, cabinet);
    for (const x of [-.17, -.085, 0, .085, .17]) block(m.cream, x, y + .006, .188, .068, .061, .013, cabinet);
  }
  block(m.dark, -.281, -.063, .167, .027, .175, .023, cabinet);
  block(m.glow, .165, .188, .182, .047, .018, .011, cabinet);
  const cabinetLabel = document.createElement('canvas');
  cabinetLabel.width = 192;
  cabinetLabel.height = 38;
  const decal = cabinetLabel.getContext('2d');
  if (decal) {
    decal.textAlign = 'center';
    decal.textBaseline = 'middle';
    decal.fillStyle = '#f5982a';
    decal.font = '700 30px Arial, sans-serif';
    decal.fillText('Gravity.box', 96, 19);
    const print = new THREE.CanvasTexture(cabinetLabel);
    print.colorSpace = THREE.SRGBColorSpace;
    mesh(new THREE.PlaneGeometry(.337, .067), new THREE.MeshBasicMaterial({
      map: print, transparent: true, depthWrite: false, toneMapped: false,
    }), -.079, .337, .153, cabinet);
  }
  const entryDoor = new THREE.Group();
  entryDoor.position.set(.105, 0, 7.015);
  for (const z of [6.074, 7.017]) block(m.walnut, .09, .76, z, .16, 1.52, .063);
  block(m.walnut, .09, 1.502, 6.546, .16, .057, .998);
  block(m.stone, .133, .023, 6.546, .23, .04, .943);
  rounded(m.walnut, 0, .761, -.447, .109, 1.456, .894, .031, entryDoor);
  block(m.oak, .061, .761, -.453, .019, 1.193, .585, entryDoor);
  block(m.brass, .078, .815, -.777, .074, .035, .132, entryDoor);
  const entryContactMaterial = paint('#7d8e68', .34, { emissive: '#7d8e68', emissiveIntensity: .35 });
  const entryContact = block(entryContactMaterial, .192, 1.194, 6.086, .054, .071, .079);
  function setEntryDoor(progress) {
    entryDoor.rotation.y = -1.38 * progress;
    const contactColor = progress > .07 ? '#f5982a' : '#7d8e68';
    entryContact.material.color.set(contactColor);
    entryContact.material.emissive.set(contactColor);
  }
  practical('hall', 2.34, 1.34, 5.88, .55);

  block(m.walnut, .65, .65, 3.31, .83, 1.3, 2.26);
  block(m.cream, .71, 1.307, 3.31, .92, .059, 2.32);
  block(m.oak, 1.03, .72, 3.31, .12, 1.03, 2.18);
  block(m.walnut, .177, .685, 1.73, .087, 1.36, 1.02);
  for (const z of [2.32, 2.88, 3.44, 3.99, 4.27]) block(m.cream, .68, .79, z, 1.01, .07, .12);
  for (const [index, fabric] of [m.cognac, m.sage, m.linen, m.wash, m.olive].entries()) {
    const z = 2.42 + index * .44;
    rounded(fabric, 1.17, .905, z, .257, .265, .34, .06).rotation.y = (random() - .5) * .25;
  }
  post(m.brass, 1.92, .62, 2.9, .018, 1.19);

  const curtainMaterial = paint('#d8c4a9', .94, { map: curtainTexture, side: THREE.DoubleSide });
  function pleatedCurtain(room, openFrom, openTo, closedFrom, closedTo) {
    const length = openTo - openFrom;
    const openZ = (openFrom + openTo) / 2;
    const closedZ = (closedFrom + closedTo) / 2;
    const geometry = new THREE.PlaneGeometry(length, 1.26, 34, 7);
    const positions = geometry.getAttribute('position');
    for (let index = 0; index < positions.count; index += 1) {
      const across = positions.getX(index) / length + .5;
      const up = positions.getY(index) / 1.26 + .5;
      positions.setZ(index, Math.cos(across * TAU * 5.5 + up * .7) * (.031 + (1 - up) * .019));
    }
    geometry.computeVertexNormals();
    const fabric = mesh(geometry, curtainMaterial, 11.425, .758, openZ);
    fabric.rotation.y = -Math.PI / 2;
    fabric.castShadow = false;
    shades[room].push({ fabric, openZ, closedZ, closedScale: (closedTo - closedFrom) / length });
  }
  pleatedCurtain('living', 1.25, 1.97, 1.25, 2.89);
  pleatedCurtain('living', 3.94, 4.48, 2.87, 4.48);
  pleatedCurtain('bedroom', 6.26, 6.82, 6.26, 8.31);
  pleatedCurtain('bedroom', 9.61, 10.33, 8.29, 10.33);
  for (const [from, to] of [[1.24, 4.49], [6.25, 10.34]]) {
    rod(m.brass, vector(11.42, 1.408, from), vector(11.42, 1.408, to), .018);
  }

  function setShadeProgress(room, progress) {
    const t = THREE.MathUtils.clamp(progress, 0, 1);
    for (const shade of shades[room] ?? []) {
      shade.fabric.position.z = THREE.MathUtils.lerp(shade.openZ, shade.closedZ, t);
      shade.fabric.scale.x = THREE.MathUtils.lerp(1, shade.closedScale, t);
    }
  }
  const balconyChair = at(12.98, 0, 9.04, .51);
  for (const side of [-1, 1]) {
    const x = side * .34;
    curvedTube(m.bronze, [[x, .039, -.355], [x, .413, -.355], [x, .59, -.255], [x, .59, .325], [x, .057, .378]], .026, balconyChair);
  }
  rounded(m.stone, 0, .375, 0, .692, .107, .745, .103, balconyChair);
  rounded(m.sageFabric, 0, .464, 0, .653, .133, .668, .135, balconyChair);
  const balconyBack = rounded(m.sageFabric, 0, .727, .302, .638, .428, .151, .112, balconyChair);
  balconyBack.rotation.x = .24;
  softContact(12.98, 9.04, 1.33, 1.36);
  post(m.walnut, 13.07, .25, 7.94, .078, .45);
  post(m.stone, 13.07, .493, 7.94, .39, .09);
  post(m.blueGlass, 13.06, .599, 7.9, .062, .124);
  plant(13.43, 10.64, 1.1);
  plant(12.76, .71, .94);
  plant(13.28, 2.04, .68);

  instanceStaticMeshes(THREE, group);
  group.add(cabinet, entryDoor);
  return { group, anchors, windows, lights, fixtures, cabinet, entryDoor, floorZones, setEntryDoor, setShadeProgress };
}
