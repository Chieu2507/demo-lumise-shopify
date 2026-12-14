const TAU = 2 * Math.PI;
const profile = [
  [.00, -.79], [.68, -.79], [.75, -.77], [.79, -.72],
  [.81, -.59], [.82, .59], [.83, .72], [.82, .77],
  [.79, .79], [.76, .77], [.75, .72], [.72, -.51],
  [.69, -.58], [.64, -.61], [.00, -.61],
];

function ringPoint([radius, height], angle) {
  return [radius * Math.cos(angle), height, radius * Math.sin(angle)];
}

function buildBody() {
  const faces = [];
  const sectors = 72;
  for (let band = 0; band < profile.length - 1; band += 1) {
    const lower = profile[band];
    const upper = profile[band + 1];
    const rise = upper[1] - lower[1];
    const run = upper[0] - lower[0];
    const length = Math.hypot(rise, run);
    for (let sector = 0; sector < sectors; sector += 1) {
      const start = sector / sectors * TAU;
      const end = (sector + 1) / sectors * TAU;
      const middle = (start + end) / 2;
      faces.push({
        points: [ringPoint(lower, start), ringPoint(lower, end), ringPoint(upper, end), ringPoint(upper, start)],
        normal: [rise / length * Math.cos(middle), -run / length, rise / length * Math.sin(middle)],
      });
    }
  }
  return faces;
}

function handlePoint(arc, twist) {
  const tube = .116;
  return [
    .77 + (.59 + tube * Math.cos(twist)) * Math.cos(arc),
    (.52 + tube * Math.cos(twist)) * Math.sin(arc),
    tube * Math.sin(twist),
  ];
}

function buildHandle() {
  const faces = [];
  const divisions = 25;
  const sides = 16;
  for (let step = 0; step < divisions; step += 1) {
    const start = -Math.PI / 2 + Math.PI * step / divisions;
    const end = -Math.PI / 2 + Math.PI * (step + 1) / divisions;
    const arc = (start + end) / 2;
    for (let side = 0; side < sides; side += 1) {
      const a = TAU * side / sides;
      const b = TAU * (side + 1) / sides;
      const twist = (a + b) / 2;
      faces.push({
        points: [handlePoint(start, a), handlePoint(start, b), handlePoint(end, b), handlePoint(end, a)],
        normal: [Math.cos(arc) * Math.cos(twist), Math.sin(arc) * Math.cos(twist), Math.sin(twist)],
      });
    }
  }
  return faces;
}

const ceramic = [...buildBody(), ...buildHandle()];
const artwork = Array.from({ length: 16 }, (_, index) => {
  const turn = index * TAU / 16 - Math.PI / 2;
  const radius = index % 2 ? .10 : .28;
  return [radius * Math.cos(turn) * 1.2, .025 + radius * Math.sin(turn)];
});

function clipArtwork(points, boundary, direction) {
  const output = [];
  for (let index = 0; index < points.length; index += 1) {
    const current = points[index];
    const previous = points[(index + points.length - 1) % points.length];
    const inside = (current[0] - boundary) * direction >= 0;
    const wasInside = (previous[0] - boundary) * direction >= 0;

    if (inside !== wasInside) {
      const ratio = (boundary - previous[0]) / (current[0] - previous[0]);
      output.push([boundary, previous[1] + (current[1] - previous[1]) * ratio]);
    }
    if (inside) output.push(current);
  }
  return output;
}

export function renderMug(context, degrees) {
  const { width, height } = context.canvas;
  const angle = degrees * Math.PI / 180;
  const cosine = Math.cos(angle);
  const sine = Math.sin(angle);
  const pitch = .27;
  const scale = Math.min(width, height) * .35;

  function project([x, y, z]) {
    const rotatedX = x * cosine - z * sine;
    const rotatedZ = x * sine + z * cosine;
    return [
      width * .48 + rotatedX * scale,
      height * .50 + (-y * Math.cos(pitch) + rotatedZ * Math.sin(pitch)) * scale,
      y * Math.sin(pitch) + rotatedZ * Math.cos(pitch),
    ];
  }

  function trace(points) {
    context.beginPath();
    context.moveTo(points[0][0], points[0][1]);
    for (const [x, y] of points.slice(1)) context.lineTo(x, y);
    context.closePath();
  }

  context.clearRect(0, 0, width, height);
  context.save();
  context.translate(width * .48, height * .80);
  context.scale(1, .27);
  const shadow = context.createRadialGradient(0, 0, 12, 0, 0, scale * 1.26);
  shadow.addColorStop(0, 'rgba(5, 13, 14, .68)');
  shadow.addColorStop(1, 'rgba(5, 13, 14, 0)');
  context.fillStyle = shadow;
  context.fillRect(-scale * 1.3, -scale * 1.3, scale * 2.6, scale * 2.6);
  context.restore();

  const faces = ceramic.map(({ points, normal }) => {
    const projected = points.map(project);
    const [nx, ny, nz] = normal;
    const light = Math.max(0, -.48 * (nx * cosine - nz * sine) + .64 * ny + .55 * (nx * sine + nz * cosine));
    const tone = .64 + .36 * light;
    return {
      points: projected,
      depth: projected.reduce((sum, point) => sum + point[2], 0) / projected.length,
      color: `rgb(${Math.round(255 * tone)}, ${Math.round(249 * tone)}, ${Math.round(229 * tone)})`,
    };
  }).sort((a, b) => a.depth - b.depth);

  context.lineWidth = .85;
  for (const { points, color } of faces) {
    trace(points);
    context.fillStyle = color;
    context.strokeStyle = color;
    context.fill();
    context.stroke();
  }

  const visibleAngle = degrees > 180 ? angle - TAU : angle;
  const afterLeftEdge = clipArtwork(artwork, -Math.PI / 2 - visibleAngle, 1);
  const visibleArtwork = clipArtwork(afterLeftEdge, Math.PI / 2 - visibleAngle, -1);
  if (visibleArtwork.length) {
    trace(visibleArtwork.map(([offset, y]) => project(ringPoint([.825, y], Math.PI / 2 + offset))));
    context.fillStyle = '#214dc7';
    context.fill();
  }
}
