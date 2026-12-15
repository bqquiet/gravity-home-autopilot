import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const equipment = [
  { title: 'Слабкострумні системи', text: 'Об’єднують домофон, сигналізацію Ajax, Wi‑Fi та відеокамери.', color: '#62a8d6', y: 4.12, anchor: [-.57, .18, .60], slideDistance: .96 },
  { title: 'Преміум-електрика', text: 'Захист допомагає уберегти людей, проводку й техніку. У сценарії «Пішли» щит знеструмлює вибрані кола. Ними також можна керувати через застосунок.', color: '#7ebd79', y: 3.10, anchor: [.68, .15, .60], slideDistance: .76 },
  { title: 'Розумний дім PRO', text: 'Керує кліматом і світлом, реагує на протікання та задимлення. Керування голосом і з годинника доступне за відповідної комплектації.', color: '#d69157', y: 2.10, anchor: [-.48, .13, .60], slideDistance: .88 },
  { title: 'Блоки живлення', text: 'Живлять LED-стрічки. У цій компоновці блоки приховані всередині корпуса щита.', color: '#ad95c3', y: 1.08, anchor: [.62, .09, .56], slideDistance: .65 },
  { title: 'Інвертор і акумулятори', text: 'Забезпечують резервне живлення вибраних кіл. Підключення сонячних панелей передбачають за проєктом.', color: '#e59949', anchor: [-.21, 1.18, .58], slideDistance: .54 },
];

const doorPhaseEnd = .48;

function rowExtension(progress, index) {
  const delay = index * .034;
  return equipment[index].slideDistance * THREE.MathUtils.smoothstep(progress, doorPhaseEnd + delay, .864 + delay);
}

function buildCabinet(onTextureReady) {
  const assembly = new THREE.Group();
  const cabinet = new THREE.Group();
  cabinet.scale.set(.79, 1.08, .95);
  assembly.add(cabinet);
  const paint = (color, roughness = .58, metalness = .16, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });

  function canvasTexture(width, height, paintTexture) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    paintTexture(canvas.getContext('2d'), width, height);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }

  const powder = canvasTexture(128, 128, (context, size) => {
    const bitmap = context.createImageData(size, size);
    let grain = 1729;
    for (let pixel = 0; pixel < bitmap.data.length; pixel += 4) {
      grain = (Math.imul(grain, 1664525) + 1013904223) >>> 0;
      const value = 208 + (grain >>> 27);
      bitmap.data[pixel] = bitmap.data[pixel + 1] = bitmap.data[pixel + 2] = value;
      bitmap.data[pixel + 3] = 255;
    }
    context.putImageData(bitmap, 0, 0);
  });
  powder.colorSpace = THREE.NoColorSpace;
  powder.wrapS = powder.wrapT = THREE.RepeatWrapping;
  const brand = canvasTexture(512, 112, (context, width, height) => {
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillStyle = '#fff5e9';
    context.font = '750 88px Arial, sans-serif';
    context.fillText('G.box', width * .5, height * .55);
  });
  const badge = new THREE.TextureLoader().load(new URL('./assets/gravity-mark.png', import.meta.url).href, onTextureReady);
  badge.colorSpace = THREE.SRGBColorSpace;
  const reflection = canvasTexture(192, 256, (context, width, height) => {
    const light = context.createLinearGradient(0, height * .67, width, .04 * height);
    light.addColorStop(0, '#f6fbff00');
    light.addColorStop(.42, '#f6fbff00');
    light.addColorStop(.47, '#f6fbff18');
    light.addColorStop(.49, '#f6fbff30');
    light.addColorStop(.55, '#f6fbff12');
    light.addColorStop(.76, '#f6fbff00');
    light.addColorStop(1, '#e0f1fc17');
    context.fillStyle = light;
    context.fillRect(0, 0, width, height);
  });

  const surfaces = {
    enclosure: paint('#bd4b23', .59, .25, { roughnessMap: powder }),
    enclosureFrame: paint('#e4652f', .51, .19, { roughnessMap: powder }),
    enclosureRim: paint('#f08b51', .46, .19, { roughnessMap: powder }),
    enclosureBand: paint('#a44020', .62, .12),
    folded: paint('#d1d3d1', .64, .22, { roughnessMap: powder }),
    frame: paint('#f1f2ef', .53, .18, { roughnessMap: powder }),
    rim: paint('#fbfbf8', .49, .15, { roughnessMap: powder }),
    backing: paint('#afb2ad', .77, .19),
    plate: paint('#c4c5c0', .71, .26),
    rubber: paint('#242725', .91, .03),
    recess: paint('#15191b', .77, .12),
    graphite: paint('#27292a', .67, .13),
    neutral: paint('#737876', .60, .23),
    bright: paint('#e7e5dc', .57, .13),
    ivory: paint('#f0efea', .51, .12),
    stripe: paint('#5d615b', .62, .18),
    screen: paint('#192a2d', .23, .15, { emissive: '#153337', emissiveIntensity: .21 }),
    red: paint('#902e26', .42, .1, { emissive: '#ff4a33', emissiveIntensity: .28 }),
    copper: paint('#a96737', .43, .45),
    lead: paint('#b8bbb1', .75, .04),
    steel: paint('#a7a9a7', .37, .64),
    steelShadow: paint('#6f716d', .57, .48),
    brushed: paint('#c4bcb1', .44, .43),
    pane: paint('#ced5d5', .29, .15, { transparent: true, opacity: .13, depthWrite: false, side: THREE.DoubleSide }),
    decal: new THREE.MeshBasicMaterial({ map: brand, transparent: true, depthWrite: false, toneMapped: false }),
    badge: new THREE.MeshBasicMaterial({ map: badge, transparent: true, depthWrite: false, toneMapped: false, opacity: .90 }),
    gloss: new THREE.MeshBasicMaterial({ map: reflection, transparent: true, depthWrite: false, toneMapped: false, opacity: .76 }),
  };

  const unit = new THREE.BoxGeometry(1, 1, 1);
  const circular = new THREE.CylinderGeometry(1, 1, 1, 12);
  const sheet = new THREE.PlaneGeometry(1, 1);
  const bevelGeometries = new Map();

  function place(parent, geometry, material, x, y, z) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }

  function box(parent, material, x, y, z, width, height, depth) {
    const piece = place(parent, unit, material, x, y, z);
    piece.scale.set(width, height, depth);
    return piece;
  }

  function easedBox(parent, material, x, y, z, width, height, depth, wanted = .025) {
    const bevel = Math.min(wanted, width * .10, height * .10, depth * .24);
    const id = `${width}/${height}/${depth}/${bevel}`;
    if (!bevelGeometries.has(id)) {
      const w = width * .5 - bevel;
      const h = height * .5 - bevel;
      const profile = new THREE.Shape();
      profile.moveTo(-w, -h);
      profile.lineTo(w, -h);
      profile.lineTo(w, h);
      profile.lineTo(-w, h);
      profile.closePath();
      const geometry = new THREE.ExtrudeGeometry(profile, { depth: depth - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, steps: 1 });
      geometry.translate(0, 0, -depth * .5 + bevel);
      bevelGeometries.set(id, geometry);
    }
    return place(parent, bevelGeometries.get(id), material, x, y, z);
  }

  function cylinder(parent, material, x, y, z, radius, length, front = true) {
    const mesh = place(parent, circular, material, x, y, z);
    mesh.scale.set(radius, length, radius);
    if (front) mesh.rotation.x = Math.PI / 2;
    return mesh;
  }

  function screw(parent, x, y, z, size) {
    cylinder(parent, surfaces.brushed, x, y, z, size, .013);
    const slot = box(parent, surfaces.steelShadow, x, y, z + .008, size * 1.46, size * .28, .005);
    slot.rotation.z = Math.PI / 5.5;
  }

  function vents(parent, x, y, z, count, separation, width = .036) {
    for (let index = 0; index < count; index += 1) {
      box(parent, surfaces.recess, x + (index - (count - 1) * .5) * separation, y, z, width, .026, .007);
    }
  }

  function relayStrip(parent, x, y, z, width) {
    box(parent, surfaces.graphite, x, y, z, width, .057, .013);
    box(parent, surfaces.steelShadow, x, y - .024, z + .006, width * .91, .007, .007);
  }

  // Batch repeated details within each moving part, so picking follows the row's group.
  function compact(parent, keep) {
    const groups = new Map();
    for (const part of parent.children) {
      if (!part.isMesh || part === keep || part.material.transparent) continue;
      const key = `${part.geometry.id}/${part.material.id}`;
      const parts = groups.get(key) ?? [];
      parts.push(part);
      groups.set(key, parts);
    }
    for (const parts of groups.values()) {
      if (parts.length < 2) continue;
      const first = parts[0];
      const instanced = new THREE.InstancedMesh(first.geometry, first.material, parts.length);
      for (const [index, part] of parts.entries()) {
        part.updateMatrix();
        instanced.setMatrixAt(index, part.matrix);
        part.removeFromParent();
      }
      instanced.computeBoundingSphere();
      parent.add(instanced);
    }
  }

  const width = 3.64;
  const height = 5.18;
  const frontClearance = .29;
  easedBox(cabinet, surfaces.enclosure, 0, height / 2, -.326, width, height, .24, .067);
  easedBox(cabinet, surfaces.backing, 0, height / 2, -.170, width - .27, height - .20, .13, .055);
  box(cabinet, surfaces.plate, 0, height / 2, -.084, 2.90, 4.71, .045);
  for (const side of [-1, 1]) {
    easedBox(cabinet, surfaces.enclosure, side * 1.75, height / 2, .024 + frontClearance / 2, .145, height - .02, .71 + frontClearance, .054);
    easedBox(cabinet, surfaces.enclosureFrame, side * 1.722, height / 2, .381 + frontClearance, .148, height - .07, .107, .035);
    box(cabinet, surfaces.enclosureRim, side * 1.697, height / 2, .438 + frontClearance, .029, height - .13, .012);
    box(cabinet, surfaces.rubber, side * 1.613, height / 2, .29 + frontClearance, .032, height - .265, .062);
    box(cabinet, surfaces.plate, side * 1.459, height / 2, .06, .164, height - .63, .171);
    box(cabinet, surfaces.steelShadow, side * 1.458, height / 2, .151, .114, height - .74, .031);
    for (let y = .54; y < 4.74; y += .174) {
      box(cabinet, surfaces.recess, side * 1.457, y, .168, .080, .027, .012);
    }
    for (const y of [.267, height - .267]) screw(cabinet, side * 1.592, y, .118, .038);
    for (const y of [.848, 2.59, 4.33]) screw(cabinet, side * 1.674, y, .465 + frontClearance, .027);
  }
  for (const y of [.079, height - .079]) {
    easedBox(cabinet, surfaces.enclosureFrame, 0, y, .029 + frontClearance / 2, width - .029, .156, .71 + frontClearance, .048);
    box(cabinet, surfaces.rubber, 0, y < 1 ? .171 : height - .171, .311 + frontClearance, 3.19, .024, .047);
  }
  const bottomFoot = easedBox(cabinet, surfaces.rubber, 0, -.056, -.038 + frontClearance / 2, 3.46, .21, .79 + frontClearance, .039);
  bottomFoot.scale.x = .993;
  for (const y of [.24, height - .26]) {
    box(cabinet, surfaces.graphite, 0, y, .054, 2.61, .152, .12);
    vents(cabinet, 0, y + .026, .118, 19, .119, .066);
  }

  const door = new THREE.Group();
  door.position.set(1.77, 0, .43 + frontClearance);
  cabinet.add(door);
  const doorFace = new THREE.Group();
  doorFace.position.x = -3.54;
  door.add(doorFace);
  const doorCenter = 1.77;
  for (const x of [.116, 3.429]) {
    easedBox(doorFace, surfaces.enclosureFrame, x, height / 2, .006, .218, height - .045, .119, .032);
    box(doorFace, surfaces.enclosureRim, x + (x > 2 ? .073 : -.073), height / 2, .068, .025, height - .095, .009);
    box(doorFace, surfaces.rubber, x + (x > 2 ? -.128 : .128), height / 2, .026, .055, 4.56, .068);
  }
  easedBox(doorFace, surfaces.enclosureFrame, doorCenter, 4.857, .006, 3.52, .628, .123, .035);
  easedBox(doorFace, surfaces.enclosureFrame, doorCenter, .553, .006, 3.52, 1.10, .123, .04);
  for (const y of [1.106, 4.527]) box(doorFace, surfaces.rubber, doorCenter, y, .022, 3.11, .048, .079);
  easedBox(doorFace, surfaces.enclosureBand, doorCenter, 5.025, .077, 3.14, .153, .019, .007);
  box(doorFace, surfaces.enclosureRim, doorCenter, 5.118, .078, 3.14, .014, .013);
  place(doorFace, sheet, surfaces.decal, doorCenter - .40, 4.753, .080).scale.set(1.94, .33, 1);
  easedBox(doorFace, surfaces.pane, doorCenter, 2.82, .016, 3.07, 3.42, .029, .007);
  const mark = place(doorFace, sheet, surfaces.badge, doorCenter + .05, 2.50, .043);
  mark.scale.set(1.25, .96, 1);
  mark.renderOrder = 3;
  const sheen = place(doorFace, sheet, surfaces.gloss, doorCenter, 2.82, .037);
  sheen.scale.set(3.06, 3.41, 1);
  sheen.renderOrder = 2;
  const handleX = .148;
  easedBox(doorFace, surfaces.rubber, handleX, 2.534, .072, .152, .652, .117, .033);
  easedBox(doorFace, surfaces.graphite, handleX, 2.457, .137, .100, .365, .047, .021);
  cylinder(doorFace, surfaces.steel, handleX, 2.765, .142, .038, .017);
  box(doorFace, surfaces.recess, handleX, 2.765, .152, .015, .033, .006);
  for (const y of [1.084, 4.108]) {
    easedBox(doorFace, surfaces.steelShadow, 3.479, y, -.053, .17, .444, .105, .029);
    cylinder(doorFace, surfaces.steel, 3.523, y, -.096, .053, .346, false);
    cylinder(doorFace, surfaces.rubber, 3.523, y, -.096, .057, .141, false);
    screw(doorFace, 3.447, y - .152, .01, .028);
    screw(doorFace, 3.447, y + .152, .01, .028);
  }
  const openingPoint = new THREE.Object3D();
  openingPoint.position.set(handleX, 2.534, .18);
  doorFace.add(openingPoint);
  compact(doorFace);

  const rows = equipment.slice(0, 4).map((definition, index) => {
    const group = new THREE.Group();
    group.position.y = definition.y;
    group.userData.cabinetRow = index;
    cabinet.add(group);

    box(group, surfaces.steelShadow, 0, -.02, .060, 2.94, .170, .134);
    box(group, surfaces.steel, 0, .061, .099, 2.91, .029, .139);
    box(group, surfaces.brushed, 0, -.087, .121, 2.91, .025, .084);
    easedBox(group, surfaces.graphite, 0, -.363, .040, 2.83, .112, .154, .019);
    vents(group, 0, -.361, .122, 19, .129, .064);
    for (const x of [-1.392, 1.392]) screw(group, x, .01, .146, .027);

    const accent = paint(definition.color, .41, .08, { emissive: definition.color, emissiveIntensity: .35 });
    box(group, surfaces.recess, -1.39, .392, .127, .137, .081, .049);
    const indicator = easedBox(group, accent.clone(), -1.39, .394, .161, .095, .039, .023, .008);

    if (index === 0) {
      for (const y of [.256, -.024]) {
        easedBox(group, surfaces.graphite, 0, y, .21, 2.56, .226, .34, .023);
        box(group, surfaces.recess, 0, y, .392, 2.37, .159, .030);
        screw(group, -1.185, y, .411, .022);
        screw(group, 1.185, y, .411, .022);
      }
      box(group, surfaces.screen, -.66, .258, .413, .71, .082, .015);
      for (let led = 0; led < 7; led++) {
        box(group, accent, -.92 + led * .082, .263, .425, .031, .013, .007);
      }
      cylinder(group, accent, .83, .254, .411, .047, .014);
      cylinder(group, surfaces.recess, .83, .254, .424, .033, .015);
      for (let index = 0; index < 10; index++) {
        const x = -.995 + index * .218;
        box(group, surfaces.steelShadow, x, -.029, .414, .155, .101, .024);
        box(group, surfaces.recess, x, -.029, .429, .119, .074, .016);
        box(group, accent, x + .034, .038, .427, .028, .011, .006);
        const drop = new THREE.CubicBezierCurve3(
          new THREE.Vector3(x, -.029, .440),
          new THREE.Vector3(x - .035, -.11, .57),
          new THREE.Vector3(x - .14, -.29, .52),
          new THREE.Vector3(x - .21, -.30, .212),
        );
        place(group, new THREE.TubeGeometry(drop, 8, .018, 5), surfaces.lead, 0, 0, 0);
      }
    } else if (index === 1) {
      for (let i = 0; i < 7; i += 1) {
        const x = -1.211 + i * .395;
        easedBox(group, surfaces.bright, x, .034, .238, .365, .632, .375, .029);
        box(group, surfaces.ivory, x, .027, .437, .283, .385, .033);
        box(group, surfaces.recess, x, -.021, .461, .177, .158, .023);
        const handle = easedBox(group, surfaces.graphite, x, .001, .493, .155, .105, .048, .011);
        handle.rotation.x = -.22;
        box(group, i < 2 ? accent : surfaces.neutral, x, .057, .489, .115, .018, .015);
        relayStrip(group, x, -.208, .440, .252);
        for (const y of [-.23, .247]) screw(group, x, y, .420, .026);
        for (const y of [-.169, .185]) box(group, surfaces.neutral, x, y, .457, .177, .015, .006);
      }
      for (const x of [.77, 1.166]) {
        box(group, surfaces.recess, x, .165, .479, .152, .095, .012);
        for (const dy of [-.021, .016]) {
          for (const dx of [-.025, .021]) box(group, surfaces.red, x + dx, .166 + dy, .489, .028, .013, .009);
        }
      }
    } else if (index === 2) {
      for (const x of [-.905, -.302, .301, .903]) {
        easedBox(group, surfaces.graphite, x, .058, .238, .539, .614, .394, .031);
        box(group, surfaces.neutral, x, -.151, .442, .486, .094, .030);
        easedBox(group, surfaces.recess, x, .109, .453, .430, .209, .029, .012);
        for (const z of [.162, .205, .248, .291]) box(group, surfaces.rubber, x, .373, z, .289, .013, .019);
        box(group, accent, x - .13, .137, .475, .047, .026, .012);
        for (const offset of [-.146, 0, .146]) screw(group, x + offset, -.197, .466, .023);
        if (x < .4) {
          for (const terminal of [-.12, 0, .12]) easedBox(group, surfaces.copper, x + terminal, -.005, .490, .087, .119, .038, .009);
        } else {
          relayStrip(group, x + .060, .011, .477, .172);
          box(group, surfaces.bright, x, .104, .469, .30, .055, .015);
        }
      }
    } else {
      for (const x of [-.84, 0, .84]) {
        easedBox(group, surfaces.steel, x, .058, .240, .762, .516, .404, .030);
        box(group, surfaces.brushed, x, .078, .448, .675, .375, .024);
        for (const y of [-.099, -.035, .201]) vents(group, x, y, .467, 7, .089, .046);
        box(group, surfaces.bright, x - .075, .101, .464, .262, .068, .010);
        box(group, surfaces.graphite, x + .210, .103, .470, .135, .109, .034);
        for (const pin of [-.045, .04]) screw(group, x + .210 + pin, .103, .489, .014);
      }
    }

    const edgeMaterial = new THREE.LineBasicMaterial({ color: definition.color, transparent: true, opacity: 0, depthWrite: false });
    const outline = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(2.98, .89, .51)), edgeMaterial);
    outline.position.set(0, .045, .287);
    group.add(outline);
    compact(group, indicator);
    return { group, outline, indicator, seatedDepth: group.position.z };
  });
  compact(cabinet);

  // The external inverter has its own hotspot, outside the four internal rows.
  const inverter = new THREE.Group();
  inverter.position.set(-2.13, 0, .66);
  inverter.userData.cabinetRow = 4;
  assembly.add(inverter);
  easedBox(inverter, surfaces.steelShadow, 0, 1.005, -.075, 1.255, 1.936, .47, .069);
  easedBox(inverter, surfaces.frame, 0, 1.020, .203, 1.36, 1.949, .242, .095);
  easedBox(inverter, surfaces.rim, 0, 1.061, .331, 1.256, 1.817, .055, .030);
  for (const x of [-.44, -.22, 0, .22, .44]) {
    box(inverter, surfaces.steelShadow, x, 1.961, .112, .035, .079, .302);
    cylinder(inverter, surfaces.rubber, x, .038, .145, .073, .145, false);
  }
  easedBox(inverter, surfaces.backing, 0, 1.266, .366, .757, .791, .018, .007);
  easedBox(inverter, surfaces.screen, 0, 1.345, .382, .451, .286, .014, .005);
  const displayLight = paint('#68a5ad', .36, .08, { emissive: '#69bad1', emissiveIntensity: .3 });
  for (const x of [-.139, 0, .139]) {
    box(inverter, displayLight, x, 1.406, .396, .095, .035, .009);
    cylinder(inverter, surfaces.steelShadow, x, 1.044, .388, .039, .02);
  }
  for (const y of [1.295, 1.337]) box(inverter, displayLight, 0, y, .396, .317, .013, .009);
  easedBox(inverter, surfaces.folded, 0, .496, .368, 1.108, .441, .018, .007);
  for (const y of [.327, .666]) for (const x of [-.466, .466]) screw(inverter, x, y, .386, .025);
  const indicator = easedBox(inverter, displayLight.clone(), .02, 1.549, .387, .081, .020, .01, .003);
  const inverterOutline = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(1.42, 2.02, .80)),
    new THREE.LineBasicMaterial({ color: equipment[4].color, transparent: true, opacity: 0, depthWrite: false }),
  );
  inverterOutline.position.set(0, .993, .085);
  inverter.add(inverterOutline);
  compact(inverter, indicator);
  rows.push({ group: inverter, outline: inverterOutline, indicator, seatedDepth: inverter.position.z });
  return { cabinet: assembly, rows, door, openingPoint };
}

function createMarkup() {
  const viewer = document.createElement('div');
  viewer.className = 'cabinet-viewer';
  viewer.innerHTML = `
    <div class="cabinet-workbench">
      <div class="cabinet-stage">
        <button class="cabinet-door-point" type="button" data-cabinet-open aria-controls="cabinet-markers" aria-expanded="false" hidden>
          <span class="cabinet-door-dot" aria-hidden="true"></span>
          <span class="cabinet-door-label">Відкрити щит</span>
        </button>
        <div class="cabinet-markers" id="cabinet-markers" role="group" aria-label="Групи обладнання" hidden>
          ${equipment.map((item, index) => `<button type="button" data-cabinet-row="${index}" aria-label="${index + 1}. ${item.title}" aria-controls="cabinet-equipment" aria-pressed="false"><span class="cabinet-marker-number" aria-hidden="true">${index + 1}</span><span class="cabinet-marker-label" aria-hidden="true">${item.title}</span></button>`).join('')}
        </div>
        <button class="cabinet-close" type="button" data-cabinet-close aria-controls="cabinet-markers" hidden>
          <span aria-hidden="true"></span>Закрити щит
        </button>
        <p class="cabinet-context-note" hidden>3D-перегляд тимчасово недоступний. <a href="#estimate-numbers" data-quote-jump="electric" data-quote-section="5">Переглянути склад і ціну</a></p>
      </div>
      <div class="cabinet-controls">
        <div class="cabinet-details" id="cabinet-equipment" aria-live="polite" aria-atomic="true"><h3></h3><p></p></div>
      </div>
    </div>`;
  return viewer;
}

function floorShadow() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const brush = canvas.getContext('2d');
  const fill = brush.createRadialGradient(64, 64, 0, 64, 64, 64);
  fill.addColorStop(0, '#5736195c');
  fill.addColorStop(.65, '#57361927');
  fill.addColorStop(1, '#57361900');
  brush.fillStyle = fill;
  brush.fillRect(0, 0, 128, 128);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 4.1), new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(-.73, -.181, .36);
  return floor;
}

export function mountCabinet(host) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.65));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.17;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const viewer = createMarkup();
  const stage = viewer.querySelector('.cabinet-stage');
  const detail = viewer.querySelector('.cabinet-details');
  const noContext = viewer.querySelector('.cabinet-context-note');
  const doorPoint = viewer.querySelector('[data-cabinet-open]');
  const closeButton = viewer.querySelector('[data-cabinet-close]');
  const markers = viewer.querySelector('.cabinet-markers');
  const buttons = viewer.querySelectorAll('[data-cabinet-row]');
  const canvas = renderer.domElement;
  canvas.tabIndex = 0;
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', 'Демонстраційна 3D-модель електрощита з п’ятьма групами обладнання');
  stage.append(canvas);
  host.append(viewer);

  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight('#f8fbff', '#b5a395', 1.84));
  const key = new THREE.DirectionalLight('#fffcf5', 2.6);
  key.position.set(-4, 8, 6);
  scene.add(key);
  const rim = new THREE.DirectionalLight('#f9d9af', 1.32);
  rim.position.set(4, 5, -3);
  scene.add(rim);
  scene.add(floorShadow());
  const { cabinet, rows, door, openingPoint } = buildCabinet(requestRender);
  scene.add(cabinet);

  const camera = new THREE.PerspectiveCamera(39, 1, .1, 45);
  const home = new THREE.Vector3(-4.4, 4.35, 10.6);
  const resetTarget = new THREE.Vector3(-.48, 2.72, .35);
  camera.position.copy(home);
  const controls = new OrbitControls(camera, canvas);
  canvas.style.removeProperty('touch-action');
  controls.target.copy(resetTarget);
  controls.enablePan = false;
  controls.minDistance = 6.5;
  controls.maxDistance = 17;
  controls.minPolarAngle = .72;
  controls.maxPolarAngle = Math.PI / 1.94;
  controls.enableZoom = false;
  const media = matchMedia('(prefers-reduced-motion: reduce)');
  controls.enableDamping = !media.matches;
  controls.update();

  const pointer = new THREE.Vector2();
  const projected = new THREE.Vector3();
  const rays = new THREE.Raycaster();
  let pointerStart;
  let target = 0;
  let spread = 0;
  let selected = -1;
  let restoring = false;
  let zoomTarget;
  let renderId = 0;
  let last = 0;
  let visible = false;
  let active = true;
  let detailMotion;
  let focusDoor = false;
  let pendingEquipmentFocus = false;
  let framingScale = 1;
  let framingOffset = 0;

  function requestRender() {
    if (!renderId && visible && active && !document.hidden) renderId = requestAnimationFrame(render);
  }

  function render(now) {
    renderId = 0;
    if (!visible || !active || document.hidden) { last = 0; return; }
    const dt = last ? Math.min(.12, (now - last) / 1000) : 1 / 60;
    last = now;
    const ease = media.matches ? 1 : 1 - Math.exp(-dt * 8.3);
    const step = dt / (target ? .96 : .82);
    if (media.matches) spread = target;
    else spread += THREE.MathUtils.clamp(target - spread, -step, step);
    // Reversing this sequence seats the rows before the door leaves its open position.
    const opening = THREE.MathUtils.smoothstep(spread, 0, doorPhaseEnd);
    door.rotation.y = opening * THREE.MathUtils.degToRad(132);
    const { clientWidth: width, clientHeight: height } = stage;
    const swingClearance = Math.sin(opening * Math.PI) * .16;
    const newScale = 1 + opening * (width < 490 ? .19 : .097) + swingClearance;
    const newOffset = opening * .71;
    if (newScale !== framingScale || newOffset !== framingOffset) {
      camera.position.sub(controls.target).multiplyScalar(newScale / framingScale);
      const shift = newOffset - framingOffset;
      controls.target.x += shift;
      controls.target.z += shift * .29;
      camera.position.add(controls.target);
      framingScale = newScale;
      framingOffset = newOffset;
    }
    let highlighting = false;
    for (const [index, row] of rows.entries()) {
      row.group.position.z = row.seatedDepth + rowExtension(spread, index);
      const focused = selected === index;
      const end = focused ? .87 : 0;
      const highlight = row.outline.material;
      highlight.opacity = Math.abs(end - highlight.opacity) < .006 ? end : THREE.MathUtils.lerp(highlight.opacity, end, ease);
      row.indicator.material.emissiveIntensity = .15 + highlight.opacity * 1.4;
      if (highlight.opacity !== end) highlighting = true;
    }
    if (restoring) {
      camera.position.lerp(home, ease);
      controls.target.lerp(resetTarget, ease);
      if (camera.position.distanceTo(home) < .009 && controls.target.distanceTo(resetTarget) < .005) restoring = false;
    }
    if (zoomTarget) {
      camera.position.lerp(zoomTarget, ease);
      if (camera.position.distanceTo(zoomTarget) < .009) zoomTarget = undefined;
    }
    const moving = controls.update();
    renderer.render(scene, camera);
    if (!target) {
      openingPoint.getWorldPosition(projected).project(camera);
      const left = THREE.MathUtils.clamp((projected.x + 1) * .5 * width, 26, width - 26);
      const top = THREE.MathUtils.clamp((1 - projected.y) * .5 * height, 26, height - 26);
      doorPoint.style.transform = `translate(${left}px, ${top}px)`;
      doorPoint.dataset.labelSide = width - left < 155 && left > width / 2 ? 'left' : 'right';
      if (spread < .18) doorPoint.hidden = false;
      if (focusDoor && !doorPoint.hidden) {
        focusDoor = false;
        doorPoint.focus({ preventScroll: true });
      }
    } else if (spread >= doorPhaseEnd) {
      const avoidCloseAfter = closeButton.offsetLeft - 24;
      const closeClearance = closeButton.offsetTop + closeButton.offsetHeight + 25;
      for (const [index, row] of rows.entries()) {
        projected.fromArray(equipment[index].anchor);
        row.group.localToWorld(projected).project(camera);
        const left = THREE.MathUtils.clamp((projected.x + 1) * .5 * width, 23, width - 23);
        const top = THREE.MathUtils.clamp((1 - projected.y) * .5 * height, left > avoidCloseAfter ? closeClearance : 23, height - 23);
        buttons[index].style.transform = `translate(${left}px, ${top}px)`;
        buttons[index].dataset.labelSide = left > width * .52 ? 'left' : 'right';
      }
      markers.hidden = false;
      if (pendingEquipmentFocus) {
        pendingEquipmentFocus = false;
        if (document.activeElement === closeButton) buttons[0].focus({ preventScroll: true });
      }
    }
    if (spread !== target || highlighting || restoring || zoomTarget || moving) requestRender();
    else last = 0;
  }

  function fit() {
    const { clientWidth: width, clientHeight: height } = stage;
    if (!width || !height) return;
    camera.aspect = width / height;
    camera.fov = width / height < 1.1 ? 46 : 39.5;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    requestRender();
  }

  function setOpen(opened) {
    target = Number(opened);
    zoomTarget = undefined;
    doorPoint.setAttribute('aria-expanded', String(opened));
    if (opened) doorPoint.hidden = true;
    closeButton.hidden = !opened;
    if (!opened) {
      markers.hidden = true;
      pendingEquipmentFocus = false;
    }
    if (!opened && selected !== -1) showEquipment(-1);
    requestRender();
  }

  function showEquipment(index) {
    selected = index;
    const item = equipment[index];
    detail.querySelector('h3').textContent = item?.title ?? 'П’ять груп обладнання';
    detail.querySelector('p').textContent = item?.text ?? (target ? 'Натисніть номер на моделі, щоб дізнатися, за що відповідає модуль.' : 'Поверніть модель, щоб оглянути корпус з різних боків.');
    detail.toggleAttribute('data-selected', Boolean(item));
    buttons.forEach((button, position) => button.setAttribute('aria-pressed', String(position === selected)));
    detailMotion?.cancel();
    if (item && !media.matches && detail.animate) {
      detailMotion = detail.animate(
        [{ transform: 'translateX(-7px)' }, { transform: 'translateX(0)' }],
        { duration: 220, easing: 'ease-out' },
      );
    }
    requestRender();
  }

  function resetView() {
    zoomTarget = undefined;
    restoring = true;
    setOpen(false);
    showEquipment(-1);
  }

  function zoom(factor) {
    restoring = false;
    const direction = (zoomTarget ?? camera.position).clone().sub(controls.target);
    const distance = THREE.MathUtils.clamp(direction.length() * factor, controls.minDistance, controls.maxDistance);
    zoomTarget = direction.setLength(distance).add(controls.target);
    requestRender();
  }

  buttons.forEach((button, index) => button.addEventListener('click', () => showEquipment(index)));
  doorPoint.addEventListener('click', event => {
    setOpen(true);
    showEquipment(-1);
    if (event.detail === 0) {
      pendingEquipmentFocus = true;
      closeButton.focus({ preventScroll: true });
    }
  });
  function closeCabinet(restoreFocus) {
    focusDoor = restoreFocus;
    setOpen(false);
    showEquipment(-1);
  }
  closeButton.addEventListener('click', event => { closeCabinet(event.detail === 0); });
  viewer.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !target) return;
    event.preventDefault();
    closeCabinet(true);
  });
  controls.addEventListener('change', requestRender);
  controls.addEventListener('start', () => { restoring = false; zoomTarget = undefined; });
  canvas.addEventListener('pointerdown', event => { pointerStart = { x: event.clientX, y: event.clientY }; });
  canvas.addEventListener('pointerup', event => {
    const start = pointerStart;
    pointerStart = undefined;
    if (!start || !target || markers.hidden || Math.hypot(event.clientX - start.x, event.clientY - start.y) > 6) return;
    const bounds = canvas.getBoundingClientRect();
    pointer.set((event.clientX - bounds.left) / bounds.width * 2 - 1, 1 - (event.clientY - bounds.top) / bounds.height * 2);
    rays.setFromCamera(pointer, camera);
    const hit = rays.intersectObjects(rows.map(row => row.group), true).find(entry => entry.object.isMesh);
    let part = hit?.object;
    while (part && part.userData.cabinetRow === undefined) part = part.parent;
    if (part) showEquipment(part.userData.cabinetRow);
  });
  canvas.addEventListener('pointercancel', () => { pointerStart = undefined; });
  canvas.addEventListener('keydown', event => {
    if (event.key === 'Home') { event.preventDefault(); resetView(); return; }
    if (event.key === '+' || event.key === '=' || event.key === '-') {
      event.preventDefault();
      zoom(event.key === '-' ? 1.2 : .83);
      return;
    }
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    const orbit = new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
    orbit.theta += event.key === 'ArrowRight' ? .17 : -.17;
    camera.position.setFromSpherical(orbit).add(controls.target);
    controls.update();
    requestRender();
  });
  document.addEventListener('visibilitychange', () => { last = 0; requestRender(); });
  media.addEventListener('change', () => { controls.enableDamping = !media.matches; requestRender(); });
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    active = false;
    canvas.hidden = true;
    markers.hidden = true;
    doorPoint.hidden = true;
    closeButton.hidden = true;
    noContext.hidden = false;
  });
  canvas.addEventListener('webglcontextrestored', () => {
    active = true;
    noContext.hidden = true;
    canvas.hidden = false;
    markers.hidden = true;
    closeButton.hidden = !target;
    requestRender();
  });
  const inView = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    last = 0;
    requestRender();
  });
  inView.observe(stage);
  new ResizeObserver(fit).observe(stage);
  showEquipment(-1);
  setOpen(false);
  fit();
}
