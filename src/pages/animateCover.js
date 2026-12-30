export function animateCover(root, narrow, reducedMotion) {
  const byId = (id) => root.querySelector("#" + id);
  let introTimer;
  const svg = byId("plate");
  function add(parent, tag, attributes) {
    const item = document.createElementNS(svg.namespaceURI, tag);
    for (const [key, value] of Object.entries(attributes)) item.setAttribute(key, value);
    (typeof parent === "string" ? byId(parent) : parent).append(item);
    return item;
  }
  const group = (count, create) => Array.from({ length: count }, (_, index) => create(index));
  const clamp = (value) => Math.max(0, Math.min(1, value));
  const out = (value) => 1 - (1 - clamp(value)) ** 3;
  const smooth = (value) => clamp(value) ** 2 * (3 - 2 * clamp(value));
  const turn = Math.PI * 2;
  const blue = "#1031ee";
  const cover = byId("cover");
  const query = (selector) => cover.querySelector(selector);
  function set(node, attrs) {
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  }

  if (narrow) {
    const curve = "M390 641 Q288 612 203 642 T0 629";
    const shape = "M390 641 Q288 612 203 642 T0 629V-600H390Z";
    set(byId("paper"), { d: shape });
    set(byId("baseSheet"), { height: 698 });
    set(query("#cut path"), { d: shape });
    set(byId("edge"), { d: curve });
    set(query("#photo g"), { transform: "translate(-117 202) scale(.422)" });
    set(query("#window use"), { transform: "translate(173 432) rotate(-16) scale(.49 .477)" });
    set(query("#eye>use"), { transform: "translate(173 432) rotate(-16) scale(.51)" });
    set(byId("back"), { d: "M-35 565 C-26 260 236 138 410 244" });
    set(byId("trace"), { d: "M0 317 Q180 381 314 360 C450 340 261 645 359 756" });
    set(byId("dream"), { transform: "translate(58 222) rotate(-6)", "font-size": 72 });
    set(query("#lettering text:first-child"), { x: 13, y: 329, "font-size": 112, textLength: 258 });
    set(query("#lettering text:last-child"), { x: 111, y: 664, "font-size": 107, textLength: 259 });
    set(query(".mono"), { transform: "translate(-40 -28)" });
    set(query(".blue"), { x: 20, y: 725, "font-size": 17, "letter-spacing": -0.7 });
    set(byId("role"), { d: "M75 757 Q169 782 263 741" });
    set(byId("amp"), { "font-size": 33, "letter-spacing": -1.35 });
    set(query(".target"), { d: "M8 246H311V362H8ZM75 574H385V698H75Z" });

    const white = add("arrival", "g", { "clip-path": "url(#cut)" });
    const silhouette = add(white, "g", {
      transform: "translate(-117 202) scale(.422)",
      "clip-path": "url(#person)",
    });
    add(silhouette, "use", {
      href: "#lettering",
      transform: "scale(2.36967) translate(117 -202)",
      opacity: 0.81,
    });
    const windows = [
      [18, 228, 73, 12],
      [106, 261, 63, 10],
      [185, 238, 85, 14],
      [236, 257, 35, 7],
      [115, 542, 99, 16],
      [243, 570, 68, 9],
      [286, 551, 75, 14],
      [68, 595, 55, 6],
    ];
    windows.forEach(([x, y, width, height], index) =>
      set(query("#bar" + index + " rect"), { x, y: y + (index < 4 ? 45 : 54), width, height }),
    );
  }

  function sizeCover() {
    const width = narrow ? 390 : 1440;
    const height = (width * cover.clientHeight) / cover.clientWidth;
    const base = narrow ? 795 : 806;
    const offset = height - base;
    set(cover, { viewBox: "0 " + -offset + " " + width + " " + height });
    if (!narrow) {
      set(byId("paper"), { d: "M0 -1000H1440V680Q1120 601 891 715T350 720Q150 638 0 655Z" });
      set(byId("back"), { d: "M116 506 C314 90 773 63 1221 339 Q1463 503 1370 605" });
    }
  }
  sizeCover();
  const titleButton = query(".target");
  const flash = () => {
    if (reducedMotion) return;
    const blocks = byId("blocks");
    blocks.getAnimations({ subtree: true }).forEach((animation) => animation.cancel());
    query("#blocks").animate([{ opacity: 1 }, { opacity: 1 }, { opacity: 0 }], { duration: 410 });
    cover.querySelectorAll(".cut").forEach((piece, index) => {
      piece.animate(
        [
          { transform: "translateX(var(--dx))" },
          { opacity: 0.08 },
          { transform: "translateX(-5px)", opacity: 0.88 },
          { opacity: 0 },
        ],
        { duration: 320, delay: (index % 3) * 33, easing: "steps(2,end)" },
      );
    });
  };
  titleButton.addEventListener("pointerenter", (event) => {
    if (event.pointerType === "mouse") flash();
  });
  titleButton.addEventListener("click", flash);
  titleButton.addEventListener("focus", flash);
  titleButton.addEventListener("keydown", (event) => {
    if (["Enter", " "].includes(event.key)) {
      event.preventDefault();
      flash();
    }
  });
  if (!reducedMotion) {
    byId("arrival").animate([{ opacity: 0 }, { opacity: 0.82 }, { opacity: 0.4 }, { opacity: 1 }], {
      duration: 395,
      easing: "steps(3,end)",
    });
    introTimer = setTimeout(flash, 115);
  }
  const lettering = byId("dream");
  const letters = Array.from(lettering.textContent, (letter, index) => [
    letter,
    lettering.getStartPositionOfChar(index).x,
  ]);
  lettering.replaceChildren();
  letters.forEach(([letter, x], index) => {
    const glyph = add(lettering, "tspan", { x, y: 0 });
    glyph.textContent = letter;
    if (!reducedMotion) {
      add(glyph, "animate", {
        attributeName: "dy",
        values: narrow ? "0;4;0;-4;0" : "0;9;0;-9;0",
        dur: "11s",
        begin: -(index * 0.98) + "s",
        repeatCount: "indefinite",
        calcMode: "spline",
        keySplines: ".3 .5 .6 1;.4 0 .6 .5;.3 .5 .6 1;.4 0 .6 .5",
      });
    }
  });
  let seed = 42;
  function sample() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  const edge = byId("edge");
  const lengthEdge = edge.getTotalLength();
  group(narrow ? 120 : 270, () => {
    const point = edge.getPointAtLength(lengthEdge * (0.28 + 0.67 * sample()));
    const size = (0.6 + sample() * 2.6) * (narrow ? 0.61 : 1);
    const speck = add("transfer", "rect", {
      x: point.x,
      y: point.y,
      width: size,
      height: size,
      fill: sample() > 0.84 ? blue : "#16182b",
      opacity: 0.24,
    });
    const drop = (7 + sample() ** 2 * 38) * (narrow ? 0.65 : 1);
    if (!reducedMotion)
      speck.animate(
        [
          { transform: "translateY(-3px)", opacity: 0.8 },
          { transform: "translate(" + -drop * 0.24 + "px," + drop + "px)", opacity: 0 },
        ],
        { duration: 2850 + sample() * 4200, delay: -sample() * 7100, iterations: Infinity },
      );
  });
  const destinations = [
    "/projects/echo",
    "/projects/differ",
    "/projects/nommi",
    "https://restie.vercel.app",
    "/projects/rooted",
  ];
  const mobileWeb = [
    ["M213 199L289 128", "M390 121L493 160", "M572 175L602 244"],
    ["M153 642L108 552", "M161 536L264 548", "M387 551L543 573"],
    ["M156 1015L322 1053", "M335 1056L458 1095"],
    ["M308 1274L215 1358", "M230 1248L130 1236"],
    ["M197 1574L274 1625", "M361 1644L411 1652", "M505 1666L584 1736"],
  ];
  let skyPath = byId("skyEdge").getAttribute("d");
  if (narrow) {
    const transform = (id, value) => set(byId(id), { transform: value });
    transform("print", "translate(-12 -38) scale(.685)");
    set(byId("joinPrint"), { height: 3020 });
    set(byId("joinPrint").firstElementChild, { height: 2960 });
    const stops = byId("dissolve").children;
    set(stops[1], { offset: ".075" });
    set(stops[2], { offset: ".913" });
    set(byId("starMask").lastElementChild, { x: 398, y: 1630 });
    skyPath =
      "M520 0H704L724 292L837 742L637 533H207V513H107V484H34V452H0V215H55V158H130V132H220V96H305V75H363V50H436V24H520Z";
    for (const layer of Array.from(byId("print").children).slice(3))
      set(layer, { transform: "translate(0 1706)" });
    transform("echo", "translate(-20 134) scale(.68)");
    transform("differ", "translate(-475 488) scale(.7)");
    transform("nommi", "translate(521 1140) rotate(-14) scale(.98)");
    transform("steam", "translate(-106 458)");
    transform("restie", "translate(153 1464) scale(.75)");
    transform("tree", "translate(-48 940) scale(.792)");
    for (const id of ["fan", "strands", "centerLine", "sparks"])
      transform(id, "translate(557 577) scale(.71) translate(-848 -651)");
    byId("route").replaceChildren();
    add("route", "use", { href: "#guide", fill: "none", stroke: blue, "stroke-width": 2 });
    add("route", "path", {
      fill: "url(#sweep)",
    });
    byId("connections").replaceChildren();
    mobileWeb.flat().forEach((path) => add("connections", "path", { d: path }));
    const names = [
      [54, 294, 172, 343],
      [84, 817, 124, 252],
      [42, 1167, 115, 301],
      [314, 1468, 114, 259],
      [42, 1808, 108, 304],
    ];
    const captions = [
      [30, 47],
      [83, 339],
      [74, 873],
      [42, 1210],
      [302, 1516],
      [45, 1854],
    ];
    Array.from(byId("names").children).forEach((name, index) => {
      const [x, y, size, textLength] = names[index];
      set(name, { x, y, "font-size": size, textLength });
    });
    Array.from(byId("captions").children).forEach((caption, index) => {
      const [x, y] = captions[index];
      set(caption, { x, y });
    });
  }
  function externalAttrs(index) {
    return destinations[index].startsWith("https:") ? { target: "_blank", rel: "noopener" } : {};
  }
  Array.from(byId("captions").children)
    .slice(1)
    .forEach((caption, index) => {
      const link = add("captions", "a", { href: destinations[index], ...externalAttrs(index) });
      link.append(caption);
    });
  const rays = [
    [636, 533, 685, 536, -6, "#0d0d12"],
    [579, 470, 700, 544, 12, "url(#shade)"],
    [723, 311, 779, 465, -17, "url(#blue)"],
    [902, 354, 837, 461, -26, "url(#blue)"],
    [910, 425, 926, 401, -9, "#bad6ff"],
    [1274, 294, 1260, 381, -10, "#e7f1ff"],
    [1199, 514, 1041, 592, -20, "#0b0c12"],
    [1082, 555, 1049, 603, -8, "url(#shade)"],
    [1264, 540, 1259, 668, -9, "#e1ecff"],
    [1265, 623, 1182, 697, -6, "url(#shade)"],
    [1194, 615, 1143, 657, -10, "url(#ray)"],
    [1177, 675, 1190, 687, -14, "#8aaaff"],
    [1181, 744, 1092, 733, 7, "#1237dd"],
    [1215, 758, 1219, 821, -16, "url(#shade)"],
    [1294, 842, 1286, 922, 12, "#080910"],
    [1046, 801, 996, 778, 6, "#95befb"],
    [721, 956, 769, 827, 7, "#bfd7ff"],
    [531, 866, 657, 810, -6, "#101017"],
    [611, 838, 773, 804, -12, "url(#shade)"],
    [684, 768, 785, 736, -5, "#2346ee"],
    [709, 702, 765, 673, 5, "#bad4ff"],
  ];
  // How far the artwork continues past each side of its original canvas, in canvas
  // units. Type grows only slightly (see extend); shapes reach out to the screen edges.
  const canvas = narrow ? 680 : 1254;
  let side = 0;
  const rayReach = () => Math.max(1, narrow ? (173 + side / 0.71) / 406 : (406 + side) / 406);
  const waveX = (x) => {
    const extra = narrow ? side / 0.68 : side;
    return 356 - ((356 - x) * (370 + extra)) / 370;
  };
  const waveBend = () => 356 - Math.sqrt((356 - waveX(144)) * 212);
  const streams = rays.map(([endX, endY, cutX, cutY, bend, fill], index) => {
    const path = add("fan", "path", { fill });
    const stroke = add("strands", "path", {
      stroke: index % 4 ? "#1b43db" : "#10132b",
      "stroke-width": index % 3 ? 1.15 : 1.8,
      opacity: index % 3 ? 0.4 : 0.72,
    });
    const pulse = add("sparks", "path", {
      fill: "none",
      stroke: index % 3 ? "#1746f9" : "white",
      "stroke-width": 2.2,
      pathLength: 1,
    });
    if ([3, 8, 13, 18].includes(index))
      add("fan", "use", { href: "#plane" + index, opacity: 0.32, style: "filter:url(#texture)" });
    set(path, { id: "plane" + index });
    const pixels =
      index === 7 || index === 11 || index === 13
        ? group(5, (slot) =>
            add("sparks", "rect", {
              width: slot % 2 ? 3 : 5,
              height: slot % 2 ? 3 : 5,
              fill: blue,
            }),
          )
        : [];
    return { path, stroke, pulse, endX, endY, cutX, cutY, bend, pixels };
  });
  function propagate(stream, index, fire, force) {
    const { path, stroke, pulse, pixels } = stream;
    let { endX, endY, cutX, cutY, bend } = stream;
    if (endX > 1000) {
      const wide = rayReach();
      const tall = 1 + (wide - 1) * 0.3;
      endX = 848 + (endX - 848) * wide;
      cutX = 848 + (cutX - 848) * wide;
      endY = 651 + (endY - 651) * tall;
      cutY = 651 + (cutY - 651) * tall;
      bend *= Math.sqrt(wide);
    }
    const delay = (index % 5) * 0.036;
    const reach = out((time - delay) / 1.04);
    const front = clamp((fire - delay) / 1.25);
    const swell = Math.sin(Math.PI * front) * force;
    const distance = Math.hypot(endX - 848, endY - 651);
    const horizontal = (651 - endY) / distance,
      vertical = (endX - 848) / distance;
    function point(x, y, ratio, offset) {
      return [
        848 + (x - 848) * ratio * reach + horizontal * offset * reach,
        651 + (y - 651) * ratio * reach + vertical * offset * reach,
      ];
    }
    function control(x, y, ratio, depth) {
      const drift =
        Math.sin(4 * ratio - 1.4 * time + index) * 2.8 +
        swell * 10 * Math.exp(-((ratio - front) ** 2) / 0.08);
      return point(x, y, ratio, bend * depth + drift);
    }
    const endpoint = point(endX, endY, 1, 0);
    const cut = point(cutX, cutY, 1, 0);
    const first = control(endX, endY, 0.33, 1),
      last = control(endX, endY, 0.67, 0.84);
    path.setAttribute(
      "d",
      "M848 651C" +
        [first, last, endpoint] +
        "L" +
        cut +
        "C" +
        [control(cutX, cutY, 0.68, 0.48), control(cutX, cutY, 0.36, 0.85), 848, 651] +
        "Z",
    );
    const trace = "M848 651C" + [first, last, point(endX, endY, 1.08, index % 2 ? -7 : 5)];
    stroke.setAttribute("d", trace);
    pulse.setAttribute("d", trace);
    beam(pulse, front, 0.16, force);
    pixels.forEach((pixel, slot) => {
      const position = point(
        endX,
        endY,
        0.98 + 0.018 * slot + swell * 0.07,
        [0, 8, -6, 14, -12][slot],
      );
      set(pixel, {
        x: position[0],
        y: position[1],
        opacity: reach * (0.46 + 0.32 * Math.sin(time * 2 + slot) + 0.18 * swell),
      });
    });
  }
  const curls = group(11, (index) =>
    add("centerLine", "path", {
      stroke: index % 3 ? "#3469f5" : "#1227da",
      "stroke-width": index % 3 ? 1.1 : 1.55,
      opacity: 0.63,
    }),
  );
  const echo = group(16, (index) =>
    add("echo", "path", { "stroke-width": index === 0 ? 2 : 1.35 }),
  );
  const crest = add("echo", "path", { fill: "url(#fade)", stroke: "none" });
  const rings = group(14, (index) =>
    add("loops", "ellipse", { rx: 76 - index * 0.98, ry: 142 - index * 2.1 }),
  );
  const bowl = group(13, (index) => add("bowl", "ellipse", { "stroke-width": 1.55 }));
  const steam = group(3, (column) =>
    group(9, (index) => add("steam", "rect", { width: 6, height: 6 })),
  );
  const petals = group(16, (index) =>
    add("petals", "ellipse", {
      rx: 48,
      ry: 92,
      cy: -76,
      fill: [1, 5, 9, 12].includes(index) ? (index === 12 ? blue : "url(#blue)") : "none",
    }),
  );
  const branches = [
    "M798 1005V1036H721V1085H660V1109H614V1148",
    "M798 1005V1036H721V1085H660V1109H722V1186",
    "M798 1005V1036H863V1080H814V1127H786V1194",
    "M798 1005V1036H863V1080H814V1127H846V1162",
    "M798 1005V1036H863V1080H891",
  ];
  branches.forEach((path, index) =>
    add("tree", "path", {
      d: path,
      fill: "none",
      stroke: blue,
      "stroke-width": index === 2 ? 4.6 : 1.45,
    }),
  );
  const tips = [
    [614, 1148],
    [722, 1186],
    [786, 1194],
    [846, 1162],
    [798, 1005],
  ].map(([x, y], index) =>
    add("tree", "rect", {
      x: x - 7,
      y: y - 7,
      width: 14,
      height: 14,
      fill: blue,
      opacity: [1, 0.72, 1, 0.79, 1][index],
    }),
  );
  const traced = add("tree", "path", {
    fill: "none",
    stroke: "#001abe",
    "stroke-width": 5.8,
    pathLength: 1,
  });
  const cursor = add("tree", "rect", { width: 14, height: 14, fill: blue });
  const legend = narrow
    ? [
        ["language", 332, 114],
        ["patterns", 552, 165, 1],
        ["context", 97, 536],
        ["meaning", 325, 548],
        ["taste", 139, 998],
        ["habit", 312, 1256, 1],
        ["feedback", 290, 1644],
        ["choice", 467, 1652, 1],
      ]
    : [
        ["language", 414, 109],
        ["patterns", 651, 152, 1],
        ["context", 1023, 115],
        ["meaning", 744, 261],
        ["taste", 264, 774],
        ["habit", 465, 808, 1],
        ["feedback", 640, 894],
        ["choice", 922, 920, 1],
      ];
  const terms = legend.map(([name, x, y, hot], index) => {
    const parent = add("labels", "g", { transform: "translate(" + x + " " + y + ")" });
    const width = name.length * 12.4 + 22;
    const label = add(parent, "g", { id: "word" + index });
    const tile = add(label, "rect", {
      x: -width / 2,
      y: -16,
      width,
      height: 32,
      fill: blue,
      opacity: hot ? 1 : 0,
    });
    const text = add(label, "text", {
      "text-anchor": "middle",
      y: 7,
      style: "fill:" + (hot ? "white" : "#080b12") + ";font-size:" + (index === 3 ? 17 : 21) + "px",
    });
    text.textContent = name;
    const clip = add(parent, "clipPath", { id: "cut" + index });
    const slice = add(clip, "rect", { x: -110, y: -4, width: 220, height: 9 });
    const cut = add(parent, "g", { "clip-path": "url(#cut" + index + ")" });
    const duplicate = add(cut, "use", { href: "#word" + index });
    const pieces = group(3, (part) =>
      add(parent, "rect", {
        x: width / 2 - 5,
        y: -12 + part * 10,
        width: [21, 9, 15][part],
        height: 6,
        fill: blue,
        opacity: hot ? 1 : 0,
      }),
    );
    return { tile, text, slice, duplicate, pieces, hot };
  });
  const network = (
    narrow
      ? mobileWeb
      : [
          ["M318 195Q335 149 377 127", "M474 117L579 148", "M665 175L709 247"],
          ["M1106 194L1070 129", "M970 116L778 176 757 173", "M665 175L709 247"],
          ["M673 776L541 800", "M406 810L300 775"],
          ["M301 848L406 810", "M486 830Q510 874 580 892"],
          ["M797 1000V964Q797 957 804 957H901Q910 957 910 950V941", "M864 919Q774 927 701 901"],
        ]
  ).map((paths) => paths.map((path) => add("signals", "path", { d: path, pathLength: 1 })));
  add(svg, "g", { id: "lights" });
  const paths = (
    narrow
      ? [
          "M557 577Q455 343 322 437 T0 366",
          "M557 577 C396 663 169 441 77 633",
          "M557 577Q648 736 543 1138",
          "M557 577 C132 547 42 823 275 961 S285 1139 153 1464",
          "M557 577 Q690 967 482 1236 T615 1739",
        ]
      : [
          "M848 651 C732 401 685 428 548 450 S240 501 -5 352",
          "M848 651 Q744 365 920 251 Q1042 153 1171 257",
          "M848 651 Q758 683 663 704 T515 687",
          "M848 651 C706 793 355 796 209 1006",
          "M848 651 Q782 788 798 1005",
        ]
  ).map((path) =>
    add("lights", "path", {
      d: path,
      fill: "none",
      pathLength: 1,
      stroke: blue,
      "stroke-width": 2.3,
      "stroke-linecap": "round",
    }),
  );
  const trail = byId("guide");
  let distance;
  const hits = narrow
    ? [
        ["Echo", "M10 163H422V322H516L562 458H10Z"],
        ["Differ", "M26 620H443V845H26Z"],
        ["Nommi", "M22 1077H384V1026H658V1220H366V1180H22Z"],
        ["Restie", "M17 1328H284V1362H646V1493H320V1600H17Z"],
        ["Rooted", "M13 1710H679V1952H349V1824H13Z"],
      ]
    : [
        ["Echo", "M0 176H565V348H695L774 484 697 530H0Z"],
        ["Differ", "M770 139H1220V338H1254V507H899V384H770Z"],
        ["Nommi", "M133 590H495V549H758V769H133Z"],
        ["Restie", "M26 841H365V931H658V1084H345V1177H26Z"],
        ["Rooted", "M585 1090H701V991H896V1038H1249V1217H585Z"],
      ];
  const associations = [
    [0, 1, 3],
    [2, 1, 3],
    [4, 5],
    [5, 6],
    [7, 6],
  ];
  const states = hits.map(() => ({ energy: 0, start: -10 }));
  let time = 0,
    previous = 0,
    hover = -1,
    active = -1,
    latest = -12,
    progress = 0,
    frame;

  const walk = narrow
    ? [
        [0.15, 0],
        [0.38, 1],
        [0.54, 2],
        [0.7, 3],
        [0.879, 4],
      ]
    : [
        [0.18, 0],
        [0.31, 1],
        [0.53, 2],
        [0.736, 3],
        [0.86, 4],
      ];
  const walkStops = walk.map(([stop]) => stop);
  const titleLayer = add(svg, "g", {
    class: "names",
    "aria-hidden": "true",
    "pointer-events": "none",
  });
  const titles = Array.from(svg.querySelectorAll("#names text"), (text, index) => {
    const bounds = text.getBBox();
    const clip = add(svg.querySelector("defs"), "clipPath", { id: "letters" + index });
    const bands = group(3, () => add(clip, "rect", { x: 0, width: 1254 }));
    const slices = group(2, (slot) => {
      const key = "fragment" + index + "-" + slot;
      const fragment = add(svg.querySelector("defs"), "clipPath", { id: key });
      const band = add(fragment, "rect", { x: 0, width: 1254 });
      const copy = text.cloneNode(true);
      copy.setAttribute("clip-path", "url(#" + key + ")");
      copy.style.fill = slot ? "#0a0b16" : blue;
      titleLayer.append(copy);
      return { band, copy };
    });
    return { text, index, bounds, bands, slices };
  });
  let titleIndex = -1,
    titleStarted = -20,
    autoTitle = false;
  function chooseTitle(index, temporary = false) {
    if (index === titleIndex) return;
    if (titleIndex >= 0) {
      const { text, slices } = titles[titleIndex];
      text.style.fill = "";
      text.removeAttribute("clip-path");
      slices.forEach(({ band }) => band.setAttribute("height", 0));
    }
    titleIndex = index;
    titleStarted = time;
    autoTitle = temporary;
    if (index >= 0) titleMotion();
  }
  function titleMotion() {
    if (titleIndex < 0) return;
    const age = time - titleStarted;
    if (autoTitle && age > 1.14) {
      chooseTitle(-1);
      return;
    }
    const { index, text, bounds, bands, slices } = titles[titleIndex];
    const beat = reducedMotion ? 6 : Math.floor(age * 16);
    if (beat >= 6) {
      text.style.fill = blue;
      text.removeAttribute("clip-path");
      slices.forEach(({ band }) => band.setAttribute("height", 0));
      return;
    }
    const [upper, lower, shift] = [
      [0.22, 0.56, 10],
      [0.33, 0.67, -14],
      [0.15, 0.52, 9],
      [0.38, 0.72, -7],
      [0.27, 0.6, 5],
      [0.21, 0.51, -3],
    ][beat];
    const top = Number(text.getAttribute("y")) - bounds.height * 0.64;
    const unit = bounds.height * 0.68;
    const edges = [top + unit * upper, top + unit * lower];
    const widths = [unit * 0.18, unit * 0.115];
    text.style.fill = beat < 2 ? "#0b0b11" : blue;
    text.setAttribute("clip-path", "url(#letters" + index + ")");
    bands.forEach((band, slot) => {
      const start = slot ? edges[slot - 1] + widths[slot - 1] : 0;
      band.setAttribute("y", start);
      band.setAttribute("height", (slot === 2 ? 2020 : edges[slot]) - start);
    });
    slices.forEach(({ band, copy }, slot) => {
      band.setAttribute("y", edges[slot]);
      band.setAttribute("height", widths[slot]);
      copy.setAttribute("transform", "translate(" + (slot ? -0.74 * shift : shift) + " 0)");
    });
  }
  function pointTitle(index, event) {
    if (index < 0 || event.pointerType === "touch") return;
    const { bounds } = titles[index];
    const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(
      svg.getScreenCTM().inverse(),
    );
    const inside =
      point.x >= bounds.x &&
      point.x <= bounds.x + bounds.width &&
      point.y >= bounds.y + bounds.height * 0.16 &&
      point.y <= bounds.y + bounds.height * 0.94;
    chooseTitle(inside ? index : -1);
  }
  function light(index) {
    if (reducedMotion) return;
    active = index;
    latest = time;
    if (index >= 0) states[index].start = time;
  }
  function enter(index) {
    hover = index;
    light(index);
  }
  function leave(index) {
    if (hover === index) hover = -1;
    if (titleIndex === index) chooseTitle(-1);
  }
  function target(name, path, index) {
    const target =
      index < 0
        ? "targets"
        : add("targets", "a", {
            href: destinations[index],
            "aria-label": name,
            ...externalAttrs(index),
          });
    const area = add(target, "path", {
      d: path,
      class: "area",
      ...(index < 0 ? { tabindex: 0, role: "button", "aria-label": "Animate " + name } : {}),
    });
    const focusTarget = index < 0 ? area : target;
    area.onpointerenter = (event) => {
      if (event.pointerType !== "touch") {
        enter(index);
        pointTitle(index, event);
      }
    };
    area.onpointermove = (event) => pointTitle(index, event);
    area.onpointerleave = () => leave(index);
    focusTarget.onfocus = () => {
      enter(index);
      if (index >= 0 && focusTarget.matches(":focus-visible")) chooseTitle(index);
    };
    focusTarget.onblur = () => leave(index);
    area.onclick = (event) => {
      enter(index);
      if (index >= 0) {
        chooseTitle(-1);
        chooseTitle(index, true);
      }
      if (event.pointerType === "touch" || matchMedia("(hover:none)").matches) hover = -1;
    };
    if (index < 0)
      area.onkeydown = (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          enter(index);
        }
      };
  }
  hits.forEach(([name, path], index) => target(name, path, index));
  target(
    "outward rays",
    narrow ? "M441 532H678V742H441Z" : "M768 550L1225 522V807L941 768 835 735 752 780Z",
    -2,
  );

  svg.append(byId("captions"));
  function routePaths(s) {
    if (narrow) {
      const loop = `C421 681 ${8 - s} 480 ${14 - s} 741 C${18 - s} 1054 ${600 + s} 852 ${646 + s} 1097`;
      return {
        guide: `M${659 + s} 35 C${629 + s} 139 482 112 530 249 S674 494 557 577 ${loop} S334 1271 107 1359 C${-148 - 2.2 * s} ${1514 + 0.3 * s} 245 1640 400 1622 C${702 + s} 1566 ${659 + s} 1767 ${667 + s} 1974`,
        fills: [
          `M557 577 ${loop} C${596 + s} 856 ${34 - s} 1049 ${30 - s} 741 C${22 - s} 492 421 681 557 577`,
        ],
      };
    }
    // Where the left loop turns back; its two tangents stay in line at any width.
    const turnX = 155 - 0.55 * s;
    const outX = 331 - 0.2 * s;
    const inY = 794 - ((turnX - 27 + s) * 59) / (outX - turnX);
    return {
      guide: `M${1218 + 0.3 * s} 28 C${1175 + 0.3 * s} 161 985 169 798 264 C745 290 712 296 722 328 Q738 385 848 651 C786 566 717 531 626 534 C${381 - 0.3 * s} 534 ${30 - s} 575 ${28 - s} 688 Q${27 - s} ${inY} ${turnX} 794 C${outX} 853 613 935 753 922 C940 906 ${1198 + s} 932 ${1247 + s} 1114`,
      fills: [
        `M${1218 + 0.3 * s} 28C${1175 + 0.3 * s} 161 980 168 798 264 C985 171 ${1188 + 0.3 * s} 161 ${1218 + 0.3 * s} 28Z`,
        `M641 534 C${395 - 0.3 * s} 529 ${17 - s} 572 ${14 - s} 688Q${14 - s} ${inY + 4} ${turnX} 794Q${37 - s} ${inY} ${41 - s} 688C${51 - s} 582 ${395 - 0.3 * s} 533 641 536Z`,
        `M${turnX} 794 C${outX} 857 610 937 753 922 C618 930 ${outX - 9} 849 ${turnX} 794 M753 922C940 906 ${1198 + s} 932 ${1247 + s} 1114C${1193 + s} 926 936 903 753 922`,
      ],
    };
  }
  const edgeProgress = narrow ? 0.91 : 0.84;
  const along = (amount) => 0.025 + 0.975 * clamp(amount / edgeProgress);
  set(trail, { d: routePaths(0).guide });
  const walkPoints = walk.map(([stop]) =>
    trail.getPointAtLength(trail.getTotalLength() * along(stop)),
  );
  function extend(width) {
    // Past 1120px the projects grow at a quarter of the screen's pace, up to 20%.
    const size = narrow
      ? Math.min(width, 580)
      : Math.min(width, 1120 + Math.max(0, width - 1120) * 0.25, 1344);
    const unit = size / canvas;
    side = Math.max(0, (width / unit - canvas) / 2);
    set(svg, { viewBox: [-side, 0, canvas + 2 * side, narrow ? 1990 : 1254].join(" ") });

    const print = narrow ? side / 0.685 : side;
    // Widen the steps nearest the edge and leave the rest where they are.
    const pull = (x, until) => (x < until ? x - print * (1 - x / until) : x);
    const steps = (path, until) =>
      path.replace(/([MH])(-?\d+)/g, (_, command, x) => command + pull(Number(x), until));
    set(byId("skyEdge"), { d: steps(skyPath, 260) });
    set(byId("floor"), { d: steps("M0 1006L1015 1254H0Z", 500) });
    set(byId("print").lastElementChild, {
      d: steps("M0 1006H7V1080H94V1119H276V1151H375V1208H489V1232H657V1254H0Z", 500),
    });
    byId("print")
      .querySelectorAll("rect")
      .forEach((rect) =>
        set(rect, {
          x: -print,
          width:
            (rect.closest("#print > g") === byId("print").firstElementChild ? 850 : 1100) + print,
        }),
      );
    for (const [id, base, extra] of [
      ["joinPrint", 0, print],
      ["starMask", -80, side],
    ]) {
      const box = { x: base - extra, width: 1450 + 2 * extra };
      set(byId(id), box);
      set(byId(id).firstElementChild, box);
    }

    const { guide, fills } = routePaths(side);
    set(trail, { d: guide });
    distance = trail.getTotalLength();
    fills.forEach((d, index) => set(byId("route").children[index + 1], { d }));
    // The star now travels further, so find where it passes each project again.
    if (side) {
      let from = 0;
      walkPoints.forEach((point, index) => {
        let best = Infinity;
        for (let slot = from; slot <= 300; slot++) {
          const spot = trail.getPointAtLength((distance * slot) / 300);
          const gap = Math.hypot(spot.x - point.x, spot.y - point.y);
          if (gap < best) {
            best = gap;
            from = slot;
          }
        }
        walk[index][0] = clamp((from / 300 - 0.025) / 0.975) * edgeProgress;
      });
    } else walk.forEach((stop, index) => (stop[0] = walkStops[index]));

    if (!narrow)
      set(paths[0], {
        d: `M848 651 C732 401 685 428 548 450 S${waveX(240)} 501 ${waveX(-5)} 352`,
      });
    const margin = (width * (narrow ? 0.05 : 0.041)) / unit - side;
    set(byId("captions").querySelector("text"), { x: Math.min(narrow ? 30 : 36, margin) });
    return unit;
  }
  let mapTop, mapHeight, tailDistance;
  function layout() {
    sizeCover();
    const width = cover.clientWidth;
    const scale = width / (narrow ? 390 : 1440);
    const unit = extend(width);
    const area = svg.getBoundingClientRect();
    const originX = area.left + side * unit;
    const offset = -cover.viewBox.baseVal.y;
    const top = narrow ? 784 : Math.max(728, 768 - (45 * unit) / scale);
    const overlap = cover.getBoundingClientRect().height - scale * (top + offset);
    byId("projects").style.marginTop = -overlap + "px";
    mapTop = svg.getBoundingClientRect().top + scrollY;
    mapHeight = area.height;
    const guideStart = trail.getPointAtLength(0);
    const end = originX + guideStart.x * unit;
    const start = narrow ? width * 0.835 : Math.min(width * 0.94, end + width * 0.12);
    const from = narrow ? 749 : 689;
    const joinY = scale * (from + offset);
    const span = mapTop - joinY + guideStart.y * unit;
    const x = start / scale;
    set(byId("trace"), {
      d: narrow
        ? "M235 720C274 720 303 726 " + x + " " + from
        : "M353 498 C478 636 630 425 1014 403 C1264 389 " + (x + 43) + " 580 " + x + " " + from,
    });
    set(byId("join"), {
      d:
        "M" +
        start +
        " 0 C" +
        (start + span * (narrow ? 0.35 : -0.158)) +
        " " +
        span * 0.4 +
        " " +
        (end + span * 0.15) +
        " " +
        span * 0.55 +
        " " +
        end +
        " " +
        span,
      "stroke-width": Math.max(1.25, scale * 1.6),
    });
    const last = trail.getPointAtLength(distance);
    const foot = root.parentElement.querySelector("footer h2").getBoundingClientRect();
    const left = foot.left - Math.min(42, width * (narrow ? 0.043 : 0.035));
    const base = foot.top + scrollY - joinY + foot.height * 0.52;
    const lastX = originX + last.x * unit;
    const lastY = mapTop - joinY + last.y * unit;
    const fall = base - lastY;
    set(byId("bridge"), { width, height: base + 22, style: "top:" + joinY + "px" });
    const turnY = lastY + Math.min(fall * 0.52, 114 * unit);
    const exitPath = narrow
      ? "M" +
        lastX +
        " " +
        lastY +
        " C" +
        [lastX + 3, lastY + fall * 0.52, left + width * 0.09, base - fall * 0.81, left, base]
      : "M" +
        lastX +
        " " +
        lastY +
        " C" +
        [
          lastX + 6 * unit,
          lastY + 24 * unit,
          lastX + 14 * unit,
          turnY - 40 * unit,
          lastX - 44 * unit,
          turnY,
        ] +
        " S" +
        [left + width * 0.12, base - fall * 0.46, left, base];
    set(byId("exit"), { d: exitPath, "stroke-width": Math.max(1.25, unit * 2.25) });
    tailDistance = byId("exit").getTotalLength();
  }
  layout();
  function resize() {
    layout();
    if (reducedMotion) begin();
  }
  window.addEventListener("resize", resize);
  function route() {
    const prior = progress;
    const remaining = root.parentElement.offsetHeight - innerHeight;
    const start = Math.max(0, mapTop - innerHeight * 0.52);
    const goal = clamp((scrollY - start) / Math.max(1, remaining - start));
    progress += (goal - progress) * 0.16;
    if (Math.abs(goal - progress) < 0.00005) progress = goal;
    if (hover === -1) {
      for (const [stop, index] of walk) {
        if ((prior < stop && progress >= stop) || (prior > stop && progress <= stop)) light(index);
      }
      if (time - latest > 1.45) active = -1;
    }
    const position = trail.getPointAtLength(distance * along(progress));
    const exit = byId("exit").getPointAtLength(
      tailDistance * clamp((progress - edgeProgress) / (1 - edgeProgress)),
    );
    byId("star").style.display = progress > edgeProgress ? "none" : "";
    set(byId("lastStar"), {
      transform: "translate(" + exit.x + " " + exit.y + ") scale(" + (narrow ? 0.29 : 0.52) + ")",
      opacity: progress > edgeProgress ? 1 : 0,
    });
    byId("lastStar").firstElementChild.setAttribute(
      "fill",
      progress > (narrow ? 0.954 : 0.92) ? "white" : blue,
    );
    const scale =
      (narrow ? 0.73 : 0.8) *
      (0.95 + 0.26 * Math.sin(Math.PI * clamp((time - latest) / 0.68))) *
      out((time - 0.75) / 0.55);
    byId("star").setAttribute(
      "transform",
      "translate(" + position.x + " " + position.y + ") scale(" + scale + ")",
    );
  }
  function beam(node, amount, span, visible = 1) {
    const leading = clamp(amount) * (1 + span);
    node.style.strokeDasharray = span + " 2";
    node.style.strokeDashoffset = span - leading;
    node.style.opacity = amount <= 0 || amount >= 1 ? 0 : visible;
  }
  function emit() {
    const elapsed = time - latest;
    const hit = active !== -1 && elapsed < 1.2;
    const fire = time < 2 ? time : hit ? elapsed : (time - 2) % 6.4;
    const force = time < 2 || active === -2 ? 1 : hit ? 0.67 : 0.21;
    const expand = out((time - 0.025) / 0.77);
    streams.forEach((stream, index) => propagate(stream, index, fire, force));
    curls.forEach((node, index) => {
      const theta =
        (turn * index) / curls.length +
        0.22 * Math.sin(index * 1.7) +
        0.085 * Math.sin(time * 0.71 + index);
      const radius =
        (52 + (index % 4) * 30) *
        expand *
        (0.87 +
          0.15 * Math.sin(time * 1.2 + index) +
          force * 0.58 * Math.sin(Math.PI * clamp(fire / 0.9)));
      const x = Math.cos(theta) * radius,
        y = Math.sin(theta) * radius;
      node.setAttribute(
        "d",
        "M848 651C" +
          [
            848 + x - y * 0.54,
            651 + y + x * 0.54,
            848 + x + y * 0.8,
            651 + y - x * 0.8,
            848,
            651,
          ].join(" "),
      );
    });
  }
  function projectMotion() {
    const elapsed = time - latest;
    states.forEach((state, index) => {
      const age = time - state.start;
      const engaged = index === active && age > 0.18;
      state.energy += ((engaged ? 1 : 0) - state.energy) * (engaged ? 0.18 : 0.105);
      if (state.energy < 0.0002) state.energy = 0;
      const reveal = clamp((time - 0.14 - [0.04, 0, 0.15, 0.3, 0.34][index]) / 0.92);
      byId(["echo", "differ", "nommi", "restie", "tree"][index]).style.opacity = out(reveal);
      beam(paths[index], age / 0.85, 0.125, 0.84);
      network[index].forEach((line, slot) => beam(line, (age - 0.36 - slot * 0.22) / 0.73, 0.33));
    });
    const [wave, spin, dish, flower, tree] = states;
    let first, last;
    echo.forEach((node, index) => {
      const depth = index / 15;
      const phase = (time - wave.start) * 4.55 + depth * 2.3;
      const amp = wave.energy;
      const low = depth * 67 + amp * 39 * Math.sin(phase);
      const high = depth * 114 + amp * 43 * Math.sin(phase - 2.4);
      const left = 325 + depth * 144 + amp * 21 * Math.sin(phase + 0.3);
      const d =
        "M" +
        [waveX(-14), left + 33 - depth * 12] +
        " C" +
        [waveX(116), left - 87, waveBend(), 468 + low, 356, 468 + low] +
        " C" +
        [438, 468 + low, 510, 376 + high, 609, 376 + high] +
        " C" +
        [735, 376 + high, 768, 494 + depth * 30, 848, 651];
      node.setAttribute("d", d);
      node.setAttribute("pathLength", 1);
      node.style.strokeDasharray = out((time - 0.1 - index * 0.018) / 1.08) + " 1";
      node.style.strokeDashoffset = out((time - 0.1 - index * 0.018) / 1.08) - 1;
      if (index === 0) first = left;
      last = left;
    });
    crest.setAttribute(
      "d",
      "M" +
        [waveX(-14), first + 33] +
        " Q" +
        [waveX(74), first - 49, waveX(213), 433] +
        " Q" +
        [waveX(71), last - 49, waveX(-14), last + 21] +
        "Z",
    );
    crest.style.opacity = smooth((time - 0.78) / 0.44);
    const spinTime = (time - spin.start) * 3.1;
    byId("discClip").setAttribute("cx", 1109 + spin.energy * 24 * Math.sin(spinTime));
    byId("disc").setAttribute("cx", 1109 + spin.energy * 24 * Math.sin(spinTime));
    rings.forEach((ring, index) => {
      const depth = index / 13;
      const split = Math.tanh((depth - 0.5) * 6) * spin.energy * (1 - Math.cos(spinTime)) * 0.5;
      const x = 888 + depth * 167 + split * 32;
      const y = 249 + depth * 6 - 9 * Math.sin(depth * 3.14) - split * 24;
      const angle =
        53 - 58 * depth + 14 * split + spin.energy * 11 * Math.sin(spinTime + depth * 3);
      ring.setAttribute(
        "transform",
        "translate(" +
          x +
          " " +
          y +
          ") rotate(" +
          angle +
          ") scale(" +
          (0.64 + 0.36 * out((time - 0.14 - index * 0.023) / 0.72)) +
          ")",
      );
      ring.setAttribute(
        "ry",
        137 - 48 * depth + spin.energy * 12 * Math.sin(spinTime - index * 0.2),
      );
    });
    const current = (time - dish.start) * 4;
    bowl.forEach((ring, index) => {
      const depth = index / 12;
      const phase = current - depth * 4;
      const lift = dish.energy * Math.sin(phase);
      const opening = out((time - 0.27 - depth * 0.28) / 0.61);
      ring.setAttribute("rx", (114 - 66 * depth) * (1 + 0.095 * lift) * opening);
      ring.setAttribute("ry", (40 - 21 * depth) * (1 + lift * 0.22) * opening);
      ring.setAttribute("cy", -6 + depth * 61 + 6 * lift);
      ring.setAttribute("transform", "rotate(" + dish.energy * 5 * Math.cos(phase) + ")");
    });
    steam.forEach((column, slot) =>
      column.forEach((square, index) => {
        const step = (index / column.length + time * 0.075 + steamDrift + slot * 0.16) % 1;
        square.setAttribute(
          "x",
          562 +
            slot * 32 +
            Math.round(1.42 * Math.sin(step * 6.9 + slot + current * dish.energy)) * 6,
        );
        square.setAttribute("y", 627 - slot * 5 - Math.floor(step * 11) * 6);
        square.style.opacity =
          Math.min(1, Math.sin(Math.PI * step) * 2) * smooth((time - 0.4) / 0.65);
      }),
    );
    const blossom = (time - flower.start) * 3.1;
    petals.forEach((petal, index) => {
      const phase = blossom - index * 0.42;
      const grow = flower.energy * Math.sin(phase);
      const open = out((time - 0.43 - index * 0.013) / 0.79);
      const angle = 22.5 * index + flower.energy * (12 * Math.sin(blossom) + 5 * Math.cos(phase));
      petal.setAttribute(
        "transform",
        "rotate(" +
          angle +
          ") scale(" +
          open * (1 + 0.08 * grow) +
          " " +
          open * (1 + 0.13 * grow) +
          ")",
      );
      petal.setAttribute("rx", 45 + 9 * grow);
    });
    const blink = flower.energy * Math.pow(Math.max(0, Math.sin(blossom + 0.1)), 16);
    byId("eyes").setAttribute(
      "transform",
      "translate(0 -9) scale(1 " + (1 - 0.94 * blink) + ") translate(0 9)",
    );
    const cycle = Math.max(0, time - tree.start - 0.14);
    const path = branches[[2, 0, 3, 1][Math.floor(cycle / 1.06) % 4]];
    traced.setAttribute("d", path);
    const tick = clamp((cycle % 1.06) / 0.89);
    traced.style.strokeDasharray = tick + " 2";
    traced.style.opacity = tree.energy;
    const location = traced.getPointAtLength(tick * traced.getTotalLength());
    cursor.setAttribute("x", location.x - 7);
    cursor.setAttribute("y", location.y - 7);
    cursor.style.opacity = tree.energy;
    tips.forEach((tip, index) =>
      tip.setAttribute(
        "transform",
        "translate(0 " + (1 - out((time - 0.68 - index * 0.08) / 0.6)) * -32 + ")",
      ),
    );
    const words = active >= 0 ? associations[active] : [1, 3, 5, 6, 7, 0, 2, 4];
    const beat = active >= 0 ? (elapsed - 0.36) / 0.64 : (time - 1.75) / 1.92;
    terms.forEach(({ tile, text, slice, duplicate, pieces, hot }, index) => {
      const on = beat > 0 && words[Math.floor(beat) % words.length] === index;
      const cut = on && beat % 1 < (active >= 0 ? 0.4 : 0.15);
      const flip = Math.floor(time * 15) % 3;
      tile.style.opacity = hot || cut ? 1 : 0;
      text.style.fill = hot || cut ? "white" : "#090a0f";
      duplicate.style.opacity = cut ? 1 : 0;
      duplicate.setAttribute("x", [-12, 8, -5][flip]);
      slice.setAttribute("y", [-9, 0, -3][flip]);
      pieces.forEach((part, slot) => {
        part.style.opacity = hot || cut ? 1 : 0;
        part.setAttribute(
          "transform",
          "translate(" + (cut ? [8, 0, -10][(slot + flip) % 3] : 0) + " 0)",
        );
      });
    });
  }
  let steamDrift = 0;
  function paint() {
    route();
    emit();
    projectMotion();
    titleMotion();
  }
  function step(now) {
    const delta = previous ? Math.min(0.075, (now - previous) / 1000) : 0;
    previous = now;
    if (
      !document.hidden &&
      scrollY + innerHeight > mapTop + mapHeight * 0.1 &&
      scrollY < mapTop + mapHeight
    ) {
      time += delta;
      steamDrift += states[2].energy * delta * 0.92;
      paint();
    }
    if (!reducedMotion) frame = requestAnimationFrame(step);
  }
  function begin() {
    cancelAnimationFrame(frame);
    if (reducedMotion) {
      time = 3;
      paint();
      byId("star").setAttribute(
        "transform",
        "translate(" + (narrow ? 155 : 155 - 0.55 * side) + " 794)",
      );
    } else {
      time = 2.7;
      paint();
      time = 0;
      frame = requestAnimationFrame(step);
    }
  }
  begin();
  return () => {
    window.removeEventListener("resize", resize);
    clearTimeout(introTimer);
    cancelAnimationFrame(frame);
    root.getAnimations({ subtree: true }).forEach((animation) => animation.cancel());
  };
}
