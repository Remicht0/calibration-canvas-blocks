/**
 * LE DEPLIANT — le monde 3D du portfolio (prototype, route /monde).
 *
 * Direction artistique : un depliant imprime en risographie, pose sur un tapis
 * de coupe. La feuille est pliee en accordeon : un volet par projet. Chaque
 * oeuvre est une carte pop-up qui se deplie quand on s'en approche ; de loin
 * elle est tiree en trame de points dans son encre riso, de pres elle revele
 * ses vraies couleurs (l'heritier du bouton NET de MIRE). Le visiteur est un
 * petit bonhomme de papier rouge : le repere rouge de la mire, c'est lui.
 *
 * Tout est imperatif (three.js pur) : la page React ne fait que monter le
 * canvas, ecouter `onNear` et appeler `goTo`.
 */
import * as THREE from "three";

/** Les encres riso du depliant (approchees des teintes Riso officielles). */
export const ENCRES = {
  papier: "#F3EEE3",
  papierOmbre: "#EAE3D4",
  noir: "#1D1C1A",
  rouge: "#F15060",
  bleu: "#0078BF",
  jaune: "#FFD400",
  vert: "#00A95C",
  rose: "#FF48B0",
  orange: "#FF6C2F",
  tapis: "#24473D",
} as const;

export type Station = {
  /** Cle stable (slug du projet ou nom de page). */
  id: string;
  num: string;
  titre: string;
  sousTitre: string;
  encre: string;
  /** Image de la carte ; sinon `texte`, imprime sur la carte. */
  image?: string;
  texte?: string[];
  /** Lien ouvert depuis la station. */
  href: string;
};

export type MondeEvents = {
  /** Station devant laquelle se tient le bonhomme (ou null). */
  onNear: (index: number | null) => void;
  /** Ouvrir la station courante (Entree, Espace, clic sur la carte proche). */
  onOpen: (index: number) => void;
};

/* ---- Geometrie du depliant ---------------------------------------------- */

const VOLET = 12; // profondeur d'un volet de l'accordeon
const LARGEUR = 36; // largeur de la feuille
const Z0 = 14; // bord avant de la feuille (le volet de couverture commence ici)
const CARTE_MAX = 5.2; // plus grand cote d'une carte
const VITESSE = 6.5;
const RAYON_PROCHE = 3.4;
const IDLE = 0.32; // une carte lointaine est entrouverte

/** Centre (en z) du volet k : 0 = couverture, 1..7 = projets, 8 = dos. */
const zVolet = (k: number) => Z0 - VOLET * k - VOLET / 2;

const LIMITES = {
  xMin: -LARGEUR / 2 + 0.8,
  xMax: LARGEUR / 2 - 0.8,
  zMin: Z0 - VOLET * 9 + 0.8,
  zMax: Z0 - 0.8,
};

/* ---- Trame riso : la carte imprimee en points, puis nette --------------- */

const vert = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const frag = /* glsl */ `
  uniform sampler2D map;
  uniform vec3 encre;
  uniform vec3 papier;
  uniform float revele;
  uniform float aspect;
  uniform float charge;
  varying vec2 vUv;
  void main() {
    vec3 src = texture2D(map, vUv).rgb;
    // luminance percue (la texture est lineaire : on revient en gamma)
    float l = pow(dot(src, vec3(0.2126, 0.7152, 0.0722)), 1.0 / 2.2);
    float sombre = 1.0 - l;
    vec2 g = vec2(vUv.x * aspect, vUv.y) * 64.0;
    mat2 r = mat2(0.9659, -0.2588, 0.2588, 0.9659); // trame a 15 degres
    vec2 f = fract(r * g) - 0.5;
    float d = length(f);
    float rayon = sqrt(sombre) * 0.64;
    float aa = fwidth(d);
    float point = 1.0 - smoothstep(rayon - aa, rayon + aa, d);
    vec3 riso = mix(papier, encre, point);
    vec3 couleur = mix(riso, src, revele);
    // avant chargement : un aplat de papier
    gl_FragColor = vec4(mix(papier, couleur, charge), 1.0);
    #include <colorspace_fragment>
  }
`;

/* ---- Petites fabriques --------------------------------------------------- */

const col = (c: string) => new THREE.Color(c);

function toile(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  return { c, ctx };
}

function textureDe(c: HTMLCanvasElement) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Un texte imprime a plat sur la feuille (un plan juste au-dessus du sol). */
function impression(
  dessin: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  largeur: number,
  hauteur: number,
  px = 1024,
) {
  const h = Math.round((px * hauteur) / largeur);
  const { c, ctx } = toile(px, h);
  dessin(ctx, px, h);
  const mat = new THREE.MeshLambertMaterial({
    map: textureDe(c),
    transparent: true,
    depthWrite: false,
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(largeur, hauteur), mat);
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.012;
  m.receiveShadow = true;
  return m;
}

/** Une carte de texte (pages A propos / Contact) dessinee en canvas. */
function carteTexte(s: Station) {
  const { c, ctx } = toile(1024, 1280);
  ctx.fillStyle = ENCRES.papier;
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.fillStyle = s.encre;
  ctx.fillRect(0, 0, c.width, 360);
  ctx.fillStyle = ENCRES.papier;
  ctx.font = "220px Anton";
  ctx.textBaseline = "alphabetic";
  ctx.fillText(s.titre.toUpperCase(), 64, 300);
  ctx.fillStyle = ENCRES.noir;
  ctx.font = "44px 'JetBrains Mono'";
  let y = 480;
  for (const ligne of s.texte ?? []) {
    ctx.fillText(ligne, 64, y);
    y += 72;
  }
  return c;
}

/* ---- Le monde ------------------------------------------------------------ */

type CarteVive = {
  station: Station;
  pivot: THREE.Group;
  carton: THREE.Mesh;
  face: THREE.Mesh;
  uniforms: {
    revele: { value: number };
    charge: { value: number };
    aspect: { value: number };
  };
  /** Point d'approche (devant la carte) et demi-largeur de la carte. */
  approche: THREE.Vector3;
  demiLargeur: number;
  ouverture: number;
  delai: number;
};

export class Monde {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera: THREE.PerspectiveCamera;
  private soleil: THREE.DirectionalLight;
  private cartes: CarteVive[] = [];
  private lettres: { pivot: THREE.Group; delai: number; ouverture: number }[] = [];
  private bonhomme!: {
    racine: THREE.Group;
    corps: THREE.Group;
    jambes: [THREE.Group, THREE.Group];
    bras: [THREE.Group, THREE.Group];
  };
  private sol!: THREE.Mesh;
  private zLettres = 3;
  private ray = new THREE.Raycaster();
  private touches = new Set<string>();
  private cible: THREE.Vector3 | null = null;
  private cibleStation: number | null = null;
  private pointeurActif = false;
  private vitesse = new THREE.Vector3();
  private cap = 0;
  private pas = 0;
  private proche: number | null = null;
  private horloge = new THREE.Clock();
  private debut = 0;
  private raf = 0;
  private arrete = false;
  private nettoyages: (() => void)[] = [];

  constructor(
    private canvas: HTMLCanvasElement,
    private stations: Station[],
    private events: MondeEvents,
    private calme = false,
  ) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.scene.background = col(ENCRES.tapis);
    this.scene.fog = new THREE.Fog(ENCRES.tapis, 34, 70);

    this.camera = new THREE.PerspectiveCamera(45, 1, 0.1, 200);

    const ciel = new THREE.HemisphereLight("#FFFDF7", "#B9B2A2", 2.2);
    this.scene.add(ciel);
    this.soleil = new THREE.DirectionalLight("#FFF6E8", 2.0);
    this.soleil.castShadow = true;
    this.soleil.shadow.mapSize.set(2048, 2048);
    const sc = this.soleil.shadow.camera;
    sc.left = -22;
    sc.right = 22;
    sc.top = 22;
    sc.bottom = -22;
    sc.near = 1;
    sc.far = 80;
    this.soleil.shadow.bias = -0.0006;
    this.soleil.shadow.normalBias = 0.03;
    this.scene.add(this.soleil, this.soleil.target);

    this.construireTapis();
    this.construireFeuille();
    this.construireCouverture();
    this.construireStations();
    this.construireBonhomme();

    this.ecouter();
    this.redimensionner();
    this.debut = performance.now();
    this.boucle();
  }

  /* ---- Decor ---- */

  private construireTapis() {
    const tapis = new THREE.Mesh(
      new THREE.PlaneGeometry(400, 400),
      new THREE.MeshLambertMaterial({ color: ENCRES.tapis }),
    );
    tapis.rotation.x = -Math.PI / 2;
    tapis.position.y = -0.06;
    tapis.receiveShadow = true;
    this.scene.add(tapis);
    // le quadrillage du tapis de coupe
    const grille = new THREE.GridHelper(400, 200, "#3F6B5E", "#33594D");
    grille.position.y = -0.05;
    this.scene.add(grille);
  }

  private construireFeuille() {
    const feuille = new THREE.Group();
    // un volet = un plan, teintes alternees comme la lumiere sur un accordeon
    for (let k = 0; k < 9; k++) {
      const v = new THREE.Mesh(
        new THREE.PlaneGeometry(LARGEUR, VOLET),
        new THREE.MeshLambertMaterial({
          color: k % 2 ? ENCRES.papierOmbre : ENCRES.papier,
        }),
      );
      v.rotation.x = -Math.PI / 2;
      v.position.set(0, 0, zVolet(k));
      v.receiveShadow = true;
      feuille.add(v);
      if (k === 0) this.sol = v;
    }
    // epaisseur du papier
    const tranche = new THREE.Mesh(
      new THREE.BoxGeometry(LARGEUR, 0.05, VOLET * 9),
      new THREE.MeshLambertMaterial({ color: "#D8CFBC" }),
    );
    tranche.position.set(0, -0.03, Z0 - (VOLET * 9) / 2);
    feuille.add(tranche);

    // plis : pointilles sur toute la largeur
    const pli = new THREE.LineDashedMaterial({
      color: ENCRES.noir,
      dashSize: 0.5,
      gapSize: 0.35,
      transparent: true,
      opacity: 0.45,
    });
    for (let k = 1; k < 9; k++) {
      const z = Z0 - VOLET * k;
      const g = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(-LARGEUR / 2, 0.015, z),
        new THREE.Vector3(LARGEUR / 2, 0.015, z),
      ]);
      const l = new THREE.Line(g, pli);
      l.computeLineDistances();
      feuille.add(l);
    }

    // traits de coupe et reperes de reperage, dans les marges
    const encre = new THREE.LineBasicMaterial({ color: ENCRES.noir });
    const trait = (a: [number, number], b: [number, number]) => {
      const g = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(a[0], 0.016, a[1]),
        new THREE.Vector3(b[0], 0.016, b[1]),
      ]);
      feuille.add(new THREE.Line(g, encre));
    };
    const zFond = Z0 - VOLET * 9;
    for (const [x, z, sx, sz] of [
      [-LARGEUR / 2, Z0, 1, -1],
      [LARGEUR / 2, Z0, -1, -1],
      [-LARGEUR / 2, zFond, 1, 1],
      [LARGEUR / 2, zFond, -1, 1],
    ] as const) {
      trait([x + sx * 0.6, z + sz * 0.6], [x + sx * 2.2, z + sz * 0.6]);
      trait([x + sx * 0.6, z + sz * 0.6], [x + sx * 0.6, z + sz * 2.2]);
    }
    const repere = (x: number, z: number) => {
      const anneau = new THREE.Mesh(
        new THREE.RingGeometry(0.32, 0.4, 40),
        new THREE.MeshBasicMaterial({ color: ENCRES.noir }),
      );
      anneau.rotation.x = -Math.PI / 2;
      anneau.position.set(x, 0.016, z);
      feuille.add(anneau);
      trait([x - 0.65, z], [x + 0.65, z]);
      trait([x, z - 0.65], [x, z + 0.65]);
    };
    for (let k = 1; k < 9; k++) {
      const z = Z0 - VOLET * k;
      repere(-LARGEUR / 2 + 1.2, z);
      repere(LARGEUR / 2 - 1.2, z);
    }

    // barre de controle des encres, dans la marge droite de chaque volet
    const encres = [
      ENCRES.noir,
      ENCRES.rouge,
      ENCRES.bleu,
      ENCRES.jaune,
      ENCRES.vert,
      ENCRES.rose,
      ENCRES.orange,
    ];
    for (let k = 0; k < 9; k++) {
      encres.forEach((e, i) => {
        const p = new THREE.Mesh(
          new THREE.PlaneGeometry(0.55, 0.55),
          new THREE.MeshLambertMaterial({ color: e }),
        );
        p.rotation.x = -Math.PI / 2;
        p.position.set(LARGEUR / 2 - 1.2, 0.014, zVolet(k) - 2.2 + i * 0.62);
        p.receiveShadow = true;
        feuille.add(p);
      });
    }

    // le chemin : une ligne de decoupe en zigzag d'un volet a l'autre
    const points: THREE.Vector3[] = [new THREE.Vector3(0, 0.017, Z0 - 2)];
    for (let k = 1; k <= 8; k++) {
      const cote = k === 8 ? 0 : k % 2 ? 1 : -1;
      points.push(new THREE.Vector3(cote * 2.2, 0.017, zVolet(k) + 4));
      points.push(new THREE.Vector3(-cote * 1.4, 0.017, zVolet(k) - 2));
    }
    const courbe = new THREE.CatmullRomCurve3(points);
    const chemin = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(courbe.getPoints(400)),
      new THREE.LineDashedMaterial({
        color: ENCRES.rouge,
        dashSize: 0.28,
        gapSize: 0.22,
      }),
    );
    chemin.computeLineDistances();
    feuille.add(chemin);

    this.scene.add(feuille);
  }

  private construireCouverture() {
    // MIRE en cartes pop-up, une encre par lettre
    const lettres = ["M", "I", "R", "E"];
    const teintes: string[] = [ENCRES.bleu, ENCRES.jaune, ENCRES.rouge, ENCRES.vert];
    const pasX = 2.6;
    lettres.forEach((l, i) => {
      const { c, ctx } = toile(512, 640);
      const teinte = teintes[i] ?? ENCRES.noir;
      ctx.fillStyle = teinte;
      ctx.fillRect(0, 0, 512, 640);
      ctx.fillStyle = i === 1 ? ENCRES.noir : ENCRES.papier;
      ctx.font = "560px Anton";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(l, 256, 350);
      const face = new THREE.MeshLambertMaterial({ map: textureDe(c) });
      const dos = new THREE.MeshLambertMaterial({ color: teinte });
      const carte = new THREE.Mesh(new THREE.BoxGeometry(2.3, 2.9, 0.06), [
        dos,
        dos,
        dos,
        dos,
        face,
        dos,
      ]);
      carte.position.y = 1.45;
      carte.castShadow = true;
      carte.receiveShadow = true;
      const pivot = new THREE.Group();
      pivot.add(carte);
      pivot.position.set((i - 1.5) * pasX, 0, this.zLettres);
      pivot.rotation.y = (i - 1.5) * -0.08;
      this.scene.add(pivot);
      this.lettres.push({ pivot, delai: 0.15 + i * 0.12, ouverture: 0 });
    });

    // ce qui est imprime sur la couverture
    const titre = impression(
      (ctx, w, h) => {
        ctx.fillStyle = ENCRES.noir;
        ctx.textAlign = "center";
        ctx.font = "48px 'JetBrains Mono'";
        ctx.fillText("LE DÉPLIANT — PORTFOLIO DE RÉMI · MIRE", w / 2, h * 0.32);
        ctx.font = "34px 'JetBrains Mono'";
        ctx.fillStyle = ENCRES.rouge;
        ctx.fillText("MARCHE AVEC ZQSD / FLÈCHES — OU CLIQUE OÙ ALLER", w / 2, h * 0.62);
        ctx.fillText("APPROCHE UNE ŒUVRE : ELLE SE DÉPLIE", w / 2, h * 0.86);
      },
      16,
      3.2,
      1600,
    );
    titre.position.z = 7.4;
    this.scene.add(titre);
  }

  private construireStations() {
    const loader = new THREE.TextureLoader();
    this.stations.forEach((s, i) => {
      const estPage = !s.image;
      // projets : volets 1..7, en alternance gauche / droite ; pages : volet 8
      const k = estPage ? 8 : i + 1;
      const pagesAvant = this.stations.slice(0, i).filter((x) => !x.image).length;
      const cote = estPage ? (pagesAvant % 2 ? 1 : -1) : i % 2 ? 1 : -1;
      const x = cote * (estPage ? 5.5 : 5);
      const z = zVolet(k) - 1.5;

      const uniforms = {
        map: { value: null as THREE.Texture | null },
        encre: { value: col(s.encre) },
        papier: { value: col(ENCRES.papier) },
        revele: { value: 0 },
        aspect: { value: 1 },
        charge: { value: 0 },
      };
      const face = new THREE.Mesh(
        new THREE.PlaneGeometry(1, 1),
        new THREE.ShaderMaterial({ uniforms, vertexShader: vert, fragmentShader: frag }),
      );
      const carton = new THREE.Mesh(
        new THREE.BoxGeometry(1, 1, 1),
        new THREE.MeshLambertMaterial({ color: ENCRES.papier }),
      );
      carton.castShadow = true;
      carton.receiveShadow = true;
      // une bande d'encre au dos, comme un recto-verso
      const dos = new THREE.Mesh(
        new THREE.PlaneGeometry(1, 1),
        new THREE.MeshLambertMaterial({ color: s.encre }),
      );
      dos.rotation.y = Math.PI;
      const pivot = new THREE.Group();
      pivot.add(carton, face, dos);
      pivot.position.set(x, 0, z);
      this.scene.add(pivot);

      const vive: CarteVive = {
        station: s,
        pivot,
        carton,
        face,
        uniforms,
        approche: new THREE.Vector3(x, 0, z + 3),
        demiLargeur: 2,
        ouverture: 0,
        delai: 0.6 + i * 0.08,
      };
      face.userData["station"] = i;
      carton.userData["station"] = i;
      this.cartes.push(vive);

      const dimensionner = (w: number, h: number) => {
        const a = w / h;
        const cw = a >= 1 ? CARTE_MAX : CARTE_MAX * a;
        const ch = a >= 1 ? CARTE_MAX / a : CARTE_MAX;
        const bord = 0.22;
        face.scale.set(cw, ch, 1);
        face.position.set(0, ch / 2 + bord, 0.036);
        dos.scale.set(cw + bord * 2 - 0.2, ch + bord * 2 - 0.2, 1);
        dos.position.set(0, ch / 2 + bord, -0.036);
        carton.scale.set(cw + bord * 2, ch + bord * 2, 0.06);
        carton.position.set(0, ch / 2 + bord, 0);
        uniforms.aspect.value = a;
        vive.demiLargeur = cw / 2 + bord;
      };
      dimensionner(4, 3);

      const appliquer = (t: THREE.Texture, w: number, h: number) => {
        t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = 8;
        uniforms.map.value = t;
        dimensionner(w, h);
        uniforms.charge.value = 1;
      };
      if (s.image) {
        loader.load(s.image, (t) => {
          const img = t.image as HTMLImageElement;
          appliquer(t, img.width, img.height);
        });
      } else {
        const c = carteTexte(s);
        appliquer(textureDe(c), c.width, c.height);
      }

      // le cartel imprime au sol, devant la carte
      const cartel = impression(
        (ctx, w, h) => {
          ctx.fillStyle = s.encre;
          ctx.fillRect(0, 0, 14, h);
          ctx.fillStyle = ENCRES.noir;
          ctx.font = "40px 'JetBrains Mono'";
          ctx.fillText(`${s.num} — ${s.sousTitre}`, 40, 56);
          // le titre tient dans le cartel : le corps baisse jusqu'a ce qu'il entre
          const titre = s.titre.toUpperCase();
          let corps = 120;
          ctx.font = `${corps}px Anton`;
          while (corps > 48 && ctx.measureText(titre).width > w - 60) {
            corps -= 4;
            ctx.font = `${corps}px Anton`;
          }
          ctx.fillText(titre, 36, 190);
        },
        7,
        1.6,
      );
      cartel.position.set(x - cote * 0.2, 0.012, z + 1.6);
      this.scene.add(cartel);
    });
  }

  private construireBonhomme() {
    const papier = new THREE.MeshLambertMaterial({ color: ENCRES.rouge });
    const noir = new THREE.MeshBasicMaterial({ color: ENCRES.noir });
    const E = 0.07; // epaisseur du papier
    const piece = (w: number, h: number) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, E), papier);
      m.castShadow = true;
      return m;
    };
    const racine = new THREE.Group();
    const corps = new THREE.Group();
    racine.add(corps);

    const tronc = piece(0.72, 0.86);
    tronc.position.y = 1.16;
    corps.add(tronc);
    const tete = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, E, 40), papier);
    tete.rotation.x = Math.PI / 2;
    tete.position.y = 1.98;
    tete.castShadow = true;
    corps.add(tete);
    for (const sx of [-1, 1]) {
      const oeil = new THREE.Mesh(new THREE.CircleGeometry(0.055, 20), noir);
      oeil.position.set(sx * 0.12, 2.02, E / 2 + 0.002);
      corps.add(oeil);
    }
    // une ligne de reperage horizontale sur le ventre : la ligne rouge de MIRE
    const ligne = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.05), noir);
    ligne.position.set(0, 1.18, E / 2 + 0.002);
    corps.add(ligne);

    const membre = (x: number, y: number, w: number, h: number) => {
      const g = new THREE.Group();
      g.position.set(x, y, 0);
      const m = piece(w, h);
      m.position.y = -h / 2;
      g.add(m);
      corps.add(g);
      return g;
    };
    const jambes: [THREE.Group, THREE.Group] = [
      membre(-0.19, 0.74, 0.2, 0.74),
      membre(0.19, 0.74, 0.2, 0.74),
    ];
    const bras: [THREE.Group, THREE.Group] = [
      membre(-0.47, 1.54, 0.16, 0.66),
      membre(0.47, 1.54, 0.16, 0.66),
    ];

    racine.position.set(0, 0, 11.2);
    racine.rotation.y = 0; // face a la camera au depart
    this.cap = 0;
    this.scene.add(racine);
    this.bonhomme = { racine, corps, jambes, bras };
    this.camera.position.set(0, 8, 21);
  }

  /* ---- Entrees ---- */

  private ecouter() {
    const bas = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const mvt = /^(Arrow(Up|Down|Left|Right)|Key[WASD])$/.test(e.code);
      if (mvt) {
        this.touches.add(e.code);
        this.cible = null;
        this.cibleStation = null;
        e.preventDefault();
        return;
      }
      if ((e.code === "Enter" || e.code === "Space") && this.proche !== null) {
        // un bouton focalise garde son propre Entree
        if (t && /^(BUTTON|A)$/.test(t.tagName)) return;
        e.preventDefault();
        this.events.onOpen(this.proche);
        return;
      }
      const n = /^(Digit|Numpad)(\d)$/.exec(e.code);
      if (n) {
        const i = Number(n[2]) - 1;
        if (i >= 0 && i < this.cartes.length) this.goTo(i);
      }
    };
    const haut = (e: KeyboardEvent) => this.touches.delete(e.code);
    const flou = () => this.touches.clear();
    window.addEventListener("keydown", bas);
    window.addEventListener("keyup", haut);
    window.addEventListener("blur", flou);

    const viser = (e: PointerEvent, clic: boolean) => {
      const r = this.canvas.getBoundingClientRect();
      const p = new THREE.Vector2(
        ((e.clientX - r.left) / r.width) * 2 - 1,
        -((e.clientY - r.top) / r.height) * 2 + 1,
      );
      this.ray.setFromCamera(p, this.camera);
      const faces = this.cartes.flatMap((c) => [c.face, c.carton]);
      const touche = this.ray.intersectObjects(faces, false)[0];
      if (touche && clic) {
        const i = touche.object.userData["station"] as number;
        if (this.proche === i) this.events.onOpen(i);
        else this.goTo(i);
        return;
      }
      if (touche) return;
      const plan = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
      const point = new THREE.Vector3();
      if (this.ray.ray.intersectPlane(plan, point)) {
        this.cible = point;
        this.cibleStation = null;
      }
    };
    const pBas = (e: PointerEvent) => {
      if (e.button !== 0) return;
      this.pointeurActif = true;
      this.canvas.setPointerCapture(e.pointerId);
      viser(e, true);
    };
    const pBouge = (e: PointerEvent) => {
      if (this.pointeurActif && this.cibleStation === null) viser(e, false);
      else {
        // la main au survol d'une carte
        const r = this.canvas.getBoundingClientRect();
        this.ray.setFromCamera(
          new THREE.Vector2(
            ((e.clientX - r.left) / r.width) * 2 - 1,
            -((e.clientY - r.top) / r.height) * 2 + 1,
          ),
          this.camera,
        );
        const sur = this.ray.intersectObjects(
          this.cartes.flatMap((c) => [c.face, c.carton]),
          false,
        ).length;
        this.canvas.style.cursor = sur ? "pointer" : "crosshair";
      }
    };
    const pHaut = () => {
      this.pointeurActif = false;
    };
    this.canvas.addEventListener("pointerdown", pBas);
    this.canvas.addEventListener("pointermove", pBouge);
    this.canvas.addEventListener("pointerup", pHaut);
    this.canvas.addEventListener("pointercancel", pHaut);

    const taille = () => this.redimensionner();
    window.addEventListener("resize", taille);
    const visible = () => {
      if (document.hidden) cancelAnimationFrame(this.raf);
      else {
        this.horloge.getDelta();
        this.boucle();
      }
    };
    document.addEventListener("visibilitychange", visible);

    this.nettoyages.push(() => {
      window.removeEventListener("keydown", bas);
      window.removeEventListener("keyup", haut);
      window.removeEventListener("blur", flou);
      window.removeEventListener("resize", taille);
      document.removeEventListener("visibilitychange", visible);
      this.canvas.removeEventListener("pointerdown", pBas);
      this.canvas.removeEventListener("pointermove", pBouge);
      this.canvas.removeEventListener("pointerup", pHaut);
      this.canvas.removeEventListener("pointercancel", pHaut);
    });
  }

  /** Marcher jusqu'a une station (sommaire, touches 1-9, clic sur une carte). */
  goTo(i: number) {
    const c = this.cartes[i];
    if (!c) return;
    this.cible = c.approche.clone();
    this.cibleStation = i;
  }

  private redimensionner() {
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    // en portrait, on recule : la feuille doit rester lisible en largeur
    this.camera.fov = w / h < 1 ? 62 : 45;
    this.camera.updateProjectionMatrix();
  }

  /* ---- Boucle ---- */

  private boucle = () => {
    if (this.arrete) return;
    this.raf = requestAnimationFrame(this.boucle);
    const dt = Math.min(this.horloge.getDelta(), 0.05);
    const t = (performance.now() - this.debut) / 1000;
    this.deplacer(dt);
    this.deplier(dt, t);
    this.suivre(dt);
    this.renderer.render(this.scene, this.camera);
  };

  private deplacer(dt: number) {
    const b = this.bonhomme;
    const pos = b.racine.position;
    const dir = new THREE.Vector3();
    const k = this.touches;
    if (k.has("ArrowUp") || k.has("KeyW")) dir.z -= 1;
    if (k.has("ArrowDown") || k.has("KeyS")) dir.z += 1;
    if (k.has("ArrowLeft") || k.has("KeyA")) dir.x -= 1;
    if (k.has("ArrowRight") || k.has("KeyD")) dir.x += 1;

    if (dir.lengthSq() === 0 && this.cible) {
      const d = new THREE.Vector3(this.cible.x - pos.x, 0, this.cible.z - pos.z);
      if (d.length() < 0.15) {
        if (this.cibleStation !== null) this.cap = Math.PI; // face a la carte
        this.cible = null;
        this.cibleStation = null;
      } else dir.copy(d);
    }

    const veut = dir.lengthSq() > 0;
    // en marche guidee vers une oeuvre lointaine, il court
    const loin = this.cible && !this.touches.size ? dir.length() > 7 : false;
    if (veut) dir.normalize().multiplyScalar(VITESSE * (loin ? 2.2 : 1));
    this.vitesse.lerp(dir, 1 - Math.exp(-dt * 12));
    const v = this.vitesse.length();

    const suivant = pos.clone().addScaledVector(this.vitesse, dt);
    suivant.x = THREE.MathUtils.clamp(suivant.x, LIMITES.xMin, LIMITES.xMax);
    suivant.z = THREE.MathUtils.clamp(suivant.z, LIMITES.zMin, LIMITES.zMax);
    // les cartes dressees (et les lettres MIRE) sont des murs de carton ; en
    // marche guidee, le bonhomme les contourne par le bord le plus proche
    const murs: { x: number; z: number; demi: number }[] = [{ x: 0, z: this.zLettres, demi: 5.3 }];
    for (const c of this.cartes)
      if (c.ouverture >= 0.7)
        murs.push({ x: c.pivot.position.x, z: c.pivot.position.z, demi: c.demiLargeur });
    for (const m of murs) {
      if (Math.abs(suivant.x - m.x) >= m.demi + 0.35 || Math.abs(suivant.z - m.z) >= 0.45) continue;
      suivant.z = m.z + (pos.z >= m.z ? 0.45 : -0.45);
      if (this.cible) {
        const versBord = this.cible.x >= m.x ? 1 : -1;
        const bord = Math.abs(this.cible.x - m.x) > m.demi ? versBord : suivant.x >= m.x ? 1 : -1;
        suivant.x = pos.x + bord * VITESSE * dt;
      }
    }
    pos.copy(suivant);

    if (v > 0.3) this.cap = Math.atan2(this.vitesse.x, this.vitesse.z);
    let ecart = this.cap - b.racine.rotation.y;
    ecart = Math.atan2(Math.sin(ecart), Math.cos(ecart));
    b.racine.rotation.y += ecart * (1 - Math.exp(-dt * 14));

    // marche : jambes et bras en balancier, petit rebond du papier
    const allure = Math.min(v / VITESSE, 1.4);
    this.pas += dt * (4 + v * 1.6);
    const s = Math.sin(this.pas * 2) * 0.7 * allure;
    b.jambes[0].rotation.x = s;
    b.jambes[1].rotation.x = -s;
    b.bras[0].rotation.x = -s * 0.8;
    b.bras[1].rotation.x = s * 0.8;
    b.corps.position.y = Math.abs(Math.sin(this.pas * 2)) * 0.12 * allure;
    // au repos, il respire
    b.corps.scale.y = 1 + (1 - allure) * Math.sin(this.pas * 0.6) * 0.015;

    // station la plus proche
    let proche: number | null = null;
    let meilleur = RAYON_PROCHE;
    for (let i = 0; i < this.cartes.length; i++) {
      const a = this.cartes[i]!.approche;
      const d = Math.hypot(a.x - pos.x, a.z - pos.z);
      if (d < meilleur) {
        meilleur = d;
        proche = i;
      }
    }
    if (proche !== this.proche) {
      this.proche = proche;
      this.events.onNear(proche);
    }
  }

  private deplier(dt: number, t: number) {
    const pos = this.bonhomme.racine.position;
    const lisse = (x: number) => x * x * (3 - 2 * x);
    const ressort = 1 - Math.exp(-dt * 6);

    for (const l of this.lettres) {
      const but = t > l.delai ? 1 : 0;
      l.ouverture = this.calme ? but : l.ouverture + (but - l.ouverture) * ressort;
      l.pivot.rotation.x = -(Math.PI / 2) * (1 - lisse(Math.min(1, Math.max(0, l.ouverture))));
    }

    for (const c of this.cartes) {
      const d = Math.hypot(c.approche.x - pos.x, c.approche.z - pos.z);
      // de plus en plus ouverte a mesure qu'on s'approche
      const pres = THREE.MathUtils.clamp(1 - (d - 2.4) / 9, 0, 1);
      const but = t > c.delai ? IDLE + (1 - IDLE) * lisse(pres) : 0;
      c.ouverture = this.calme ? but : c.ouverture + (but - c.ouverture) * ressort;
      c.pivot.rotation.x = -(Math.PI / 2) * (1 - c.ouverture);
      // de la trame riso a l'image nette dans le dernier quart du depli
      c.uniforms.revele.value = THREE.MathUtils.smoothstep(c.ouverture, 0.8, 0.98);
    }
  }

  private suivre(dt: number) {
    const pos = this.bonhomme.racine.position;
    const portrait = this.camera.aspect < 1;
    const voulu = new THREE.Vector3(
      pos.x * 0.55,
      portrait ? 10.5 : 8,
      pos.z + (portrait ? 13 : 11),
    );
    this.camera.position.lerp(voulu, 1 - Math.exp(-dt * 4));
    const regard = new THREE.Vector3(pos.x * 0.8, 1.2, pos.z - 3.5);
    this.camera.lookAt(regard);
    // le soleil suit : l'ombre reste nette autour du bonhomme
    this.soleil.position.set(pos.x - 10, 22, pos.z + 8);
    this.soleil.target.position.set(pos.x, 0, pos.z - 6);
  }

  dispose() {
    this.arrete = true;
    cancelAnimationFrame(this.raf);
    this.nettoyages.forEach((f) => f());
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      m.geometry?.dispose();
      const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
      for (const mat of mats) {
        for (const v of Object.values(mat)) if (v instanceof THREE.Texture) v.dispose();
        const u = (mat as THREE.ShaderMaterial).uniforms;
        if (u?.["map"]?.value instanceof THREE.Texture) u["map"].value.dispose();
        mat.dispose();
      }
    });
    this.renderer.dispose();
  }
}
