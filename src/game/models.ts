import * as THREE from 'three';

export interface StudentRig {
  group: THREE.Group;
  bodyPivot: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  head: THREE.Group;
  shadow: THREE.Mesh;
}

export interface StudentStyle {
  jacketColor: number;
  pantsColor: number;
  hairColor: number;
  skinColor?: number;
  tieColor?: number;
  backpackColor?: number;
  isPatrolLeader?: boolean;
  scale?: number;
}

/**
 * Composite 14-part adorable Mini-Me ("미니미") articulated student character
 * pivoted at bottom-center (y = 0) with expressive head, cap, backpack, and patrol armband.
 */
export function createStudentCharacter(
  style: StudentStyle,
  contactShadowTex: THREE.Texture,
): StudentRig {
  const group = new THREE.Group();
  const bodyPivot = new THREE.Group();
  group.add(bodyPivot);

  const skinMat = new THREE.MeshStandardMaterial({
    color: style.skinColor ?? 0xf7d6bf,
    roughness: 0.68,
    metalness: 0.0,
  });
  const jacketMat = new THREE.MeshStandardMaterial({
    color: style.jacketColor,
    roughness: 0.72,
    metalness: 0.05,
  });
  const shirtMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.6,
    metalness: 0.0,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: style.pantsColor,
    roughness: 0.82,
    metalness: 0.02,
  });
  const shoeMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.32,
    metalness: 0.15,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: style.hairColor,
    roughness: 0.62,
    metalness: 0.08,
  });
  const tieMat = new THREE.MeshStandardMaterial({
    color: style.tieColor ?? 0xb91c1c,
    roughness: 0.5,
    metalness: 0.05,
  });

  // Compact Mini-Me Legs (hip pivot at y = 0.34)
  const makeLeg = (xOffset: number) => {
    const legGroup = new THREE.Group();
    legGroup.position.set(xOffset, 0.34, 0);

    const trouser = new THREE.Mesh(
      new THREE.CylinderGeometry(0.082, 0.072, 0.22, 10),
      pantsMat,
    );
    trouser.position.y = -0.11;
    trouser.castShadow = true;
    legGroup.add(trouser);

    const sock = new THREE.Mesh(
      new THREE.CylinderGeometry(0.068, 0.066, 0.07, 10),
      shirtMat,
    );
    sock.position.y = -0.24;
    legGroup.add(sock);

    const shoe = new THREE.Mesh(
      new THREE.BoxGeometry(0.145, 0.095, 0.21),
      shoeMat,
    );
    shoe.position.set(0, -0.295, 0.03);
    shoe.castShadow = true;
    legGroup.add(shoe);

    return legGroup;
  };

  const leftLeg = makeLeg(-0.11);
  const rightLeg = makeLeg(0.11);
  bodyPivot.add(leftLeg, rightLeg);

  // Compact Chibi Torso (school blazer + collar + tie)
  const torso = new THREE.Mesh(
    new THREE.BoxGeometry(0.38, 0.36, 0.24),
    jacketMat,
  );
  torso.position.y = 0.52;
  torso.castShadow = true;
  bodyPivot.add(torso);

  const collar = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.1, 0.25),
    shirtMat,
  );
  collar.position.set(0, 0.67, 0.006);
  bodyPivot.add(collar);

  const tie = new THREE.Mesh(
    new THREE.BoxGeometry(0.065, 0.19, 0.03),
    tieMat,
  );
  tie.position.set(0, 0.58, 0.13);
  bodyPivot.add(tie);

  // Cute Mini Backpack
  const packMat = new THREE.MeshStandardMaterial({
    color: style.backpackColor ?? 0x334155,
    roughness: 0.65,
    metalness: 0.1,
  });
  const backpack = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.32, 0.15),
    packMat,
  );
  backpack.position.set(0, 0.53, -0.18);
  backpack.castShadow = true;
  bodyPivot.add(backpack);

  const packPocket = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.14, 0.05),
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      roughness: 0.4,
      metalness: 0.1,
    }),
  );
  packPocket.position.set(0, 0.45, -0.26);
  bodyPivot.add(packPocket);

  // Short Expressive Arms (shoulder pivot at y = 0.66)
  const makeArm = (xOffset: number, withArmband: boolean) => {
    const armGroup = new THREE.Group();
    armGroup.position.set(xOffset, 0.66, 0);

    const sleeve = new THREE.Mesh(
      new THREE.CylinderGeometry(0.068, 0.058, 0.24, 8),
      jacketMat,
    );
    sleeve.position.y = -0.12;
    sleeve.castShadow = true;
    armGroup.add(sleeve);

    if (withArmband) {
      const armband = new THREE.Mesh(
        new THREE.CylinderGeometry(0.076, 0.074, 0.09, 10),
        new THREE.MeshStandardMaterial({
          color: 0xfacc15,
          roughness: 0.28,
          metalness: 0.15,
          emissive: 0x713f12,
          emissiveIntensity: 0.35,
        }),
      );
      armband.position.y = -0.09;
      armGroup.add(armband);
    }

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 10), skinMat);
    hand.position.y = -0.26;
    armGroup.add(hand);

    return armGroup;
  };

  const leftArm = makeArm(-0.25, Boolean(style.isPatrolLeader));
  const rightArm = makeArm(0.25, false);
  bodyPivot.add(leftArm, rightArm);

  // Oversized Expressive Mini-Me Head
  const head = new THREE.Group();
  head.position.set(0, 0.72, 0);

  const cranium = new THREE.Mesh(
    new THREE.SphereGeometry(0.265, 16, 16),
    skinMat,
  );
  cranium.position.y = 0.25;
  cranium.scale.set(1.04, 0.98, 1.0);
  cranium.castShadow = true;
  head.add(cranium);

  const hairTop = new THREE.Mesh(
    new THREE.SphereGeometry(0.282, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.6),
    hairMat,
  );
  hairTop.position.set(0, 0.27, -0.015);
  hairTop.rotation.x = -0.16;
  head.add(hairTop);

  // Glossy Eyes + Cute White Eye Highlights + Rosy Cheeks
  const eyeMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.12,
    metalness: 0.25,
  });
  const shineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const cheekMat = new THREE.MeshBasicMaterial({
    color: 0xfca5a5,
    transparent: true,
    opacity: 0.55,
  });

  [-0.088, 0.088].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.034, 10, 10), eyeMat);
    eye.position.set(ex, 0.24, 0.235);
    head.add(eye);

    const shine = new THREE.Mesh(new THREE.SphereGeometry(0.012, 6, 6), shineMat);
    shine.position.set(ex + 0.01, 0.253, 0.262);
    head.add(shine);

    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), cheekMat);
    cheek.scale.set(1.2, 0.7, 0.4);
    cheek.position.set(ex * 1.65, 0.185, 0.22);
    head.add(cheek);
  });

  // High-visibility Patrol Cap for Player Mini-Me (easy to spot from diorama view!)
  if (style.isPatrolLeader) {
    const capMat = new THREE.MeshStandardMaterial({
      color: 0x2563eb,
      roughness: 0.4,
      metalness: 0.1,
    });
    const capCrown = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.275, 0.14, 16),
      capMat,
    );
    capCrown.position.set(0, 0.46, 0);
    capCrown.castShadow = true;
    head.add(capCrown);

    const capButton = new THREE.Mesh(
      new THREE.SphereGeometry(0.045, 8, 8),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.3 }),
    );
    capButton.position.set(0, 0.535, 0);
    head.add(capButton);

    const visor = new THREE.Mesh(
      new THREE.BoxGeometry(0.35, 0.04, 0.22),
      new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        roughness: 0.32,
        metalness: 0.15,
      }),
    );
    visor.position.set(0, 0.405, 0.24);
    visor.rotation.x = 0.16;
    head.add(visor);
  }

  bodyPivot.add(head);

  // Soft Grounded Contact Shadow
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(0.95, 0.95),
    new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.55,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  group.add(shadow);

  if (style.scale && style.scale !== 1) {
    group.scale.setScalar(style.scale);
  }

  return { group, bodyPivot, leftLeg, rightLeg, leftArm, rightArm, head, shadow };
}

/** Update bouncy Mini-Me walk / sprint / idle / tumble animation */
export function animateStudentRig(
  rig: StudentRig,
  time: number,
  speedRatio: number,
  isAirborne: boolean,
  tumbleAmount = 0,
) {
  if (tumbleAmount > 0.01) {
    rig.bodyPivot.rotation.x = -Math.min(tumbleAmount, 1) * 1.42;
    rig.bodyPivot.position.y = (1 - Math.min(tumbleAmount, 1)) * 0.18;
    rig.leftArm.rotation.x = -2.2;
    rig.rightArm.rotation.x = -1.9;
    rig.leftLeg.rotation.x = 0.5;
    rig.rightLeg.rotation.x = -0.35;
    return;
  }

  rig.bodyPivot.rotation.x = THREE.MathUtils.lerp(
    rig.bodyPivot.rotation.x,
    speedRatio > 0.65 ? 0.14 : 0,
    0.2,
  );

  if (isAirborne) {
    rig.leftLeg.rotation.x = 0.55;
    rig.rightLeg.rotation.x = -0.4;
    rig.leftArm.rotation.x = -1.0;
    rig.rightArm.rotation.x = -1.0;
    return;
  }

  if (speedRatio > 0.05) {
    const freq = speedRatio > 0.72 ? 16.0 : 11.2;
    const amp = speedRatio > 0.72 ? 0.95 : 0.65;
    const phase = Math.sin(time * freq);
    rig.leftLeg.rotation.x = phase * amp;
    rig.rightLeg.rotation.x = -phase * amp;
    rig.leftArm.rotation.x = -phase * amp * 0.95;
    rig.rightArm.rotation.x = phase * amp * 0.95;
    rig.bodyPivot.position.y =
      Math.abs(Math.cos(time * freq)) * (speedRatio > 0.72 ? 0.11 : 0.06);
    rig.head.rotation.z = phase * 0.07;
  } else {
    rig.leftLeg.rotation.x = THREE.MathUtils.lerp(rig.leftLeg.rotation.x, 0, 0.2);
    rig.rightLeg.rotation.x = THREE.MathUtils.lerp(rig.rightLeg.rotation.x, 0, 0.2);
    rig.leftArm.rotation.x = THREE.MathUtils.lerp(rig.leftArm.rotation.x, 0, 0.2);
    rig.rightArm.rotation.x = THREE.MathUtils.lerp(rig.rightArm.rotation.x, 0, 0.2);
    rig.head.rotation.z = THREE.MathUtils.lerp(rig.head.rotation.z, 0, 0.15);
    rig.bodyPivot.position.y = Math.sin(time * 2.6) * 0.015;
  }
}

/** Grounded golden compass pointer around mini-me player's feet pointing to active mission */
export function createWaypointArrow(): THREE.Group {
  const g = new THREE.Group();

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.58, 0.68, 24),
    new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  ring.rotation.x = -Math.PI / 2;
  g.add(ring);

  const arrow = new THREE.Mesh(
    new THREE.ConeGeometry(0.22, 0.44, 3),
    new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      transparent: true,
      opacity: 0.95,
    }),
  );
  // Point along +Z in local space
  arrow.rotation.x = Math.PI / 2;
  arrow.position.set(0, 0.04, 0.92);
  g.add(arrow);

  return g;
}

/** Composite 5-part Korean campus tree (tapered trunk + branches + 3 layered canopies) */
export function createCampusTree(seed = 1): THREE.Group {
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({
    color: 0x6b4f3a,
    roughness: 0.92,
    metalness: 0.0,
  });
  const leafPalette = [0x3f7d3a, 0x4b8f44, 0x2f6c31];
  const leafMat1 = new THREE.MeshStandardMaterial({
    color: leafPalette[seed % 3],
    roughness: 0.82,
    metalness: 0.0,
    flatShading: true,
  });
  const leafMat2 = new THREE.MeshStandardMaterial({
    color: leafPalette[(seed + 1) % 3],
    roughness: 0.78,
    metalness: 0.0,
    flatShading: true,
  });

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.32, 2.6, 8),
    trunkMat,
  );
  trunk.position.y = 1.3;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  g.add(trunk);

  const rootFlare = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.48, 0.35, 8),
    trunkMat,
  );
  rootFlare.position.y = 0.175;
  g.add(rootFlare);

  const c1 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.55, 1), leafMat1);
  c1.position.set(0, 3.3, 0);
  c1.scale.set(1.1, 0.85, 1.1);
  c1.castShadow = true;
  g.add(c1);

  const c2 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.15, 1), leafMat2);
  c2.position.set(0.65, 3.85, 0.4);
  c2.castShadow = true;
  g.add(c2);

  const c3 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.05, 1), leafMat2);
  c3.position.set(-0.6, 3.95, -0.35);
  c3.castShadow = true;
  g.add(c3);

  return g;
}

/** Composite 6-part classroom student desk & chair */
export function createClassroomDeskSet(): THREE.Group {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0xd9a86c,
    roughness: 0.6,
    metalness: 0.02,
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    roughness: 0.32,
    metalness: 0.75,
  });

  // Desk top
  const top = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.06, 0.72), woodMat);
  top.position.set(0, 0.74, 0);
  top.castShadow = true;
  top.receiveShadow = true;
  g.add(top);

  // Under-desk cubby tray
  const tray = new THREE.Mesh(
    new THREE.BoxGeometry(0.92, 0.1, 0.56),
    new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.45, metalness: 0.5 }),
  );
  tray.position.set(0, 0.62, 0);
  g.add(tray);

  // 4 steel legs
  const legGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.72, 6);
  const legOffsets = [
    [-0.48, -0.3],
    [0.48, -0.3],
    [-0.48, 0.3],
    [0.48, 0.3],
  ];
  legOffsets.forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(legGeo, steelMat);
    leg.position.set(lx, 0.36, lz);
    g.add(leg);
  });

  // Chair
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.05, 0.48), woodMat);
  seat.position.set(0, 0.44, 0.58);
  seat.castShadow = true;
  g.add(seat);

  const backrest = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.34, 0.045), woodMat);
  backrest.position.set(0, 0.68, 0.8);
  g.add(backrest);

  const cLegGeo = new THREE.CylinderGeometry(0.018, 0.018, 0.44, 6);
  [
    [-0.22, 0.38],
    [0.22, 0.38],
    [-0.22, 0.78],
    [0.22, 0.78],
  ].forEach(([lx, lz]) => {
    const cLeg = new THREE.Mesh(cLegGeo, steelMat);
    cLeg.position.set(lx, 0.22, lz);
    g.add(cLeg);
  });

  return g;
}

/** Composite 6-part restroom vanity sink with chrome faucet & mirror */
export function createRestroomSink(isLeaking: boolean): THREE.Group {
  const g = new THREE.Group();
  const ceramicMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.18,
    metalness: 0.05,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.14,
    metalness: 0.92,
  });
  const mirrorMat = new THREE.MeshStandardMaterial({
    color: 0xdbeafe,
    roughness: 0.06,
    metalness: 0.95,
  });

  // Pedestal
  const ped = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.18, 0.72, 10),
    ceramicMat,
  );
  ped.position.y = 0.36;
  g.add(ped);

  // Basin outer
  const basin = new THREE.Mesh(
    new THREE.BoxGeometry(0.76, 0.22, 0.58),
    ceramicMat,
  );
  basin.position.set(0, 0.82, 0);
  basin.castShadow = true;
  g.add(basin);

  // Inner bowl tint
  const bowl = new THREE.Mesh(
    new THREE.BoxGeometry(0.58, 0.05, 0.4),
    new THREE.MeshStandardMaterial({
      color: isLeaking ? 0x38bdf8 : 0xe2e8f0,
      roughness: 0.12,
      metalness: 0.1,
    }),
  );
  bowl.position.set(0, 0.92, 0.02);
  g.add(bowl);

  // Chrome faucet neck + spout
  const faucetBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.032, 0.04, 0.22, 8),
    chromeMat,
  );
  faucetBase.position.set(0, 1.03, -0.2);
  g.add(faucetBase);

  const spout = new THREE.Mesh(
    new THREE.CylinderGeometry(0.022, 0.022, 0.22, 8),
    chromeMat,
  );
  spout.rotation.x = Math.PI / 2;
  spout.position.set(0, 1.12, -0.1);
  g.add(spout);

  // Mirror panel on wall behind sink
  const frame = new THREE.Mesh(
    new THREE.BoxGeometry(0.84, 1.02, 0.05),
    new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.4, metalness: 0.6 }),
  );
  frame.position.set(0, 1.72, -0.27);
  g.add(frame);

  const glass = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.94, 0.06), mirrorMat);
  glass.position.set(0, 1.72, -0.265);
  g.add(glass);

  return g;
}

/** Composite 6-part basketball hoop */
export function createBasketballHoop(): THREE.Group {
  const g = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.42,
    metalness: 0.72,
  });
  const baseMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.65,
    metalness: 0.25,
  });
  const boardMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.25,
    metalness: 0.1,
  });
  const rimMat = new THREE.MeshStandardMaterial({
    color: 0xea580c,
    roughness: 0.3,
    metalness: 0.6,
  });

  const base = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.45, 1.4), baseMat);
  base.position.y = 0.225;
  base.castShadow = true;
  g.add(base);

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 3.6, 10), poleMat);
  pole.position.set(0, 2.0, -0.2);
  pole.castShadow = true;
  g.add(pole);

  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 1.15), poleMat);
  arm.position.set(0, 3.55, 0.35);
  g.add(arm);

  const backboard = new THREE.Mesh(new THREE.BoxGeometry(1.85, 1.15, 0.08), boardMat);
  backboard.position.set(0, 3.6, 0.95);
  backboard.castShadow = true;
  g.add(backboard);

  // Red shooter's square
  const targetBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.65, 0.48, 0.095),
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45 }),
  );
  targetBox.position.set(0, 3.42, 0.95);
  g.add(targetBox);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.032, 8, 18), rimMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.set(0, 3.22, 1.3);
  g.add(rim);

  return g;
}

/** Composite 5-part soccer goal */
export function createSoccerGoal(): THREE.Group {
  const g = new THREE.Group();
  const postMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.35,
    metalness: 0.4,
  });
  const netMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.9,
    transparent: true,
    opacity: 0.45,
    wireframe: true,
  });

  const w = 5.4;
  const h = 2.4;
  const d = 1.6;

  const leftPost = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, h, 8), postMat);
  leftPost.position.set(-w / 2, h / 2, 0);
  leftPost.castShadow = true;

  const rightPost = leftPost.clone();
  rightPost.position.set(w / 2, h / 2, 0);

  const crossbar = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, w + 0.15, 8), postMat);
  crossbar.rotation.z = Math.PI / 2;
  crossbar.position.set(0, h, 0);
  crossbar.castShadow = true;

  const backBar = new THREE.Mesh(new THREE.BoxGeometry(w, 0.09, 0.09), postMat);
  backBar.position.set(0, 0.05, -d);

  const net = new THREE.Mesh(new THREE.BoxGeometry(w - 0.1, h - 0.1, d), netMat);
  net.position.set(0, h / 2, -d / 2);

  g.add(leftPost, rightPost, crossbar, backBar, net);
  return g;
}

/** Yellow A-frame "미끄럼 주의" Wet Floor Warning Cone */
export function createWetFloorSign(): THREE.Group {
  const g = new THREE.Group();
  const yellowMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    roughness: 0.38,
    metalness: 0.08,
  });
  const darkMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.6,
  });

  const front = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.72, 0.04), yellowMat);
  front.position.set(0, 0.34, 0.12);
  front.rotation.x = -0.22;
  front.castShadow = true;

  const back = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.72, 0.04), yellowMat);
  back.position.set(0, 0.34, -0.12);
  back.rotation.x = 0.22;
  back.castShadow = true;

  const triangle = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.2, 3), darkMat);
  triangle.position.set(0, 0.42, 0.16);
  triangle.rotation.x = -0.22;

  g.add(front, back, triangle);
  return g;
}

/** GTA-style glowing mission beacon cylinder + bobbing chevron arrow */
export function createMissionBeacon(colorHex: string): {
  group: THREE.Group;
  ring: THREE.Mesh;
  chevron: THREE.Mesh;
} {
  const group = new THREE.Group();
  const col = new THREE.Color(colorHex);

  // Soft translucent vertical light cylinder
  const cyl = new THREE.Mesh(
    new THREE.CylinderGeometry(0.95, 1.15, 2.3, 24, 1, true),
    new THREE.MeshBasicMaterial({
      color: col,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  cyl.position.y = 1.15;
  group.add(cyl);

  // Bright ground ring
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.85, 1.18, 28),
    new THREE.MeshBasicMaterial({
      color: col,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.05;
  group.add(ring);

  // Floating golden/colored inverted diamond marker above
  const chevron = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.38, 0),
    new THREE.MeshStandardMaterial({
      color: col,
      emissive: col,
      emissiveIntensity: 0.65,
      roughness: 0.2,
      metalness: 0.3,
    }),
  );
  chevron.position.y = 2.75;
  group.add(chevron);

  return { group, ring, chevron };
}

/** Friendly sky-blue ground interaction ring for Story/Roleplay NPCs */
export function createTalkRing(colorHex: string): {
  group: THREE.Group;
  ring: THREE.Mesh;
} {
  const group = new THREE.Group();
  const col = new THREE.Color(colorHex);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.68, 0.92, 24),
    new THREE.MeshBasicMaterial({
      color: col,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.055;
  group.add(ring);

  return { group, ring };
}

/** Floating 3D billboard speech bubble sprite over an NPC's head */
export function createSpeechBubbleSprite(tex: THREE.Texture): THREE.Sprite {
  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthTest: true,
    depthWrite: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(4.1, 1.18, 1);
  sprite.position.set(0, 2.18, 0);
  return sprite;
}

