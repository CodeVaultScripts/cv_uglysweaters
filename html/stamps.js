// stamps draw in a 100x100 box
// bands: '#' = current colour, '.' = gap

window.STAMPS = (() => {
  const star = (ctx, cx, cy, outer, inner, points) => {
    ctx.beginPath();
    for (let i = 0; i < points * 2; i++) {
      const r = i % 2 ? inner : outer;
      const a = (Math.PI / points) * i - Math.PI / 2;
      const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
      i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
  };

  return [
    { id: 'snowflake', draw(ctx) {
      ctx.lineWidth = 7; ctx.lineCap = 'round';
      for (let i = 0; i < 6; i++) {
        ctx.save(); ctx.translate(50, 50); ctx.rotate((Math.PI / 3) * i);
        ctx.beginPath();
        ctx.moveTo(0, 0); ctx.lineTo(0, -42);
        ctx.moveTo(0, -24); ctx.lineTo(-11, -34);
        ctx.moveTo(0, -24); ctx.lineTo(11, -34);
        ctx.moveTo(0, -12); ctx.lineTo(-8, -19);
        ctx.moveTo(0, -12); ctx.lineTo(8, -19);
        ctx.stroke(); ctx.restore();
      }
    } },
    { id: 'tree', draw(ctx) {
      ctx.beginPath();
      ctx.moveTo(50, 4); ctx.lineTo(72, 34); ctx.lineTo(62, 34);
      ctx.lineTo(80, 58); ctx.lineTo(66, 58); ctx.lineTo(88, 84);
      ctx.lineTo(12, 84); ctx.lineTo(34, 58); ctx.lineTo(20, 58);
      ctx.lineTo(38, 34); ctx.lineTo(28, 34); ctx.closePath();
      ctx.fill();
      ctx.fillRect(43, 84, 14, 13);
    } },
    { id: 'star', draw(ctx) { star(ctx, 50, 53, 46, 19, 5); } },
    { id: 'gift', draw(ctx) {
      ctx.beginPath();
      ctx.rect(14, 42, 72, 52);
      ctx.rect(9, 28, 82, 14);
      ctx.rect(45, 28, 10, 66);
      ctx.fill('evenodd');
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.ellipse(38, 18, 12, 8, -0.4, 0, Math.PI * 2);
      ctx.ellipse(62, 18, 12, 8, 0.4, 0, Math.PI * 2);
      ctx.stroke();
    } },
    { id: 'cane', draw(ctx) {
      ctx.lineWidth = 13; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(62, 94); ctx.lineTo(62, 34);
      ctx.arc(45, 34, 17, 0, Math.PI, true);
      ctx.lineTo(28, 44);
      ctx.stroke();
    } },
    { id: 'heart', draw(ctx) {
      ctx.beginPath();
      ctx.moveTo(50, 90);
      ctx.bezierCurveTo(10, 62, 4, 38, 18, 22);
      ctx.bezierCurveTo(30, 9, 46, 14, 50, 30);
      ctx.bezierCurveTo(54, 14, 70, 9, 82, 22);
      ctx.bezierCurveTo(96, 38, 90, 62, 50, 90);
      ctx.fill();
    } },
    { id: 'snowman', draw(ctx) {
      ctx.beginPath();
      ctx.arc(50, 73, 23, 0, Math.PI * 2);
      ctx.moveTo(66, 39); ctx.arc(50, 39, 16, 0, Math.PI * 2);
      ctx.moveTo(47, 35); ctx.arc(44, 35, 3, 0, Math.PI * 2);
      ctx.moveTo(59, 35); ctx.arc(56, 35, 3, 0, Math.PI * 2);
      ctx.moveTo(53, 66); ctx.arc(50, 66, 3, 0, Math.PI * 2);
      ctx.moveTo(53, 78); ctx.arc(50, 78, 3, 0, Math.PI * 2);
      ctx.fill('evenodd');
      ctx.fillRect(30, 20, 40, 5);
      ctx.fillRect(37, 2, 26, 19);
    } },
    { id: 'reindeer', draw(ctx) {
      ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      const antler = (d) => {
        ctx.beginPath();
        ctx.moveTo(50 + d * 7, 38);
        ctx.quadraticCurveTo(50 + d * 20, 30, 50 + d * 24, 6);
        ctx.moveTo(50 + d * 15, 31); ctx.lineTo(50 + d * 32, 24);
        ctx.moveTo(50 + d * 21, 19); ctx.lineTo(50 + d * 34, 10);
        ctx.moveTo(50 + d * 16, 30); ctx.lineTo(50 + d * 12, 16);
        ctx.stroke();
      };
      antler(-1); antler(1);
      const ear = (d) => {
        ctx.beginPath();
        ctx.moveTo(50 + d * 12, 44);
        ctx.quadraticCurveTo(50 + d * 30, 34, 50 + d * 34, 44);
        ctx.quadraticCurveTo(50 + d * 26, 52, 50 + d * 12, 50);
        ctx.closePath();
        ctx.fill();
      };
      ear(-1); ear(1);
      ctx.beginPath();
      ctx.moveTo(50, 36);
      ctx.bezierCurveTo(62, 36, 66, 46, 63, 58);
      ctx.bezierCurveTo(61, 68, 58, 78, 50, 80);
      ctx.bezierCurveTo(42, 78, 39, 68, 37, 58);
      ctx.bezierCurveTo(34, 46, 38, 36, 50, 36);
      ctx.closePath();
      ctx.moveTo(46, 52); ctx.arc(44, 52, 2.4, 0, Math.PI * 2);
      ctx.moveTo(58.4, 52); ctx.arc(56, 52, 2.4, 0, Math.PI * 2);
      ctx.fill('evenodd');
      ctx.beginPath(); ctx.arc(50, 82, 8, 0, Math.PI * 2); ctx.fill();
    } },
    { id: 'bell', draw(ctx) {
      ctx.beginPath();
      ctx.moveTo(50, 12);
      ctx.bezierCurveTo(28, 12, 26, 34, 26, 50);
      ctx.lineTo(26, 62); ctx.lineTo(14, 76); ctx.lineTo(86, 76);
      ctx.lineTo(74, 62); ctx.lineTo(74, 50);
      ctx.bezierCurveTo(74, 34, 72, 12, 50, 12);
      ctx.fill();
      ctx.beginPath(); ctx.arc(50, 84, 9, 0, Math.PI * 2); ctx.fill();
      ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(50, 8, 6, 0, Math.PI * 2); ctx.stroke();
    } },
    { id: 'holly', draw(ctx) {
      const leaf = (rot) => {
        ctx.save(); ctx.translate(50, 54); ctx.rotate(rot);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(10, -8, 14, -4); ctx.quadraticCurveTo(16, -14, 26, -12);
        ctx.quadraticCurveTo(28, -22, 40, -18); ctx.quadraticCurveTo(44, -8, 46, 0);
        ctx.quadraticCurveTo(44, 8, 40, 18); ctx.quadraticCurveTo(28, 22, 26, 12);
        ctx.quadraticCurveTo(16, 14, 14, 4); ctx.quadraticCurveTo(10, 8, 0, 0);
        ctx.fill(); ctx.restore();
      };
      leaf(-0.35); leaf(Math.PI + 0.35);
      ctx.beginPath();
      ctx.arc(50, 44, 9, 0, Math.PI * 2);
      ctx.arc(40, 58, 9, 0, Math.PI * 2);
      ctx.moveTo(69, 58); ctx.arc(60, 58, 9, 0, Math.PI * 2);
      ctx.fill();
    } },
    { id: 'ornament', draw(ctx) {
      ctx.beginPath();
      ctx.arc(50, 58, 34, 0, Math.PI * 2);
      ctx.rect(20, 50, 60, 6);
      ctx.fill('evenodd');
      ctx.fillRect(41, 16, 18, 10);
      ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(50, 10, 6, 0, Math.PI * 2); ctx.stroke();
    } },
    { id: 'mitten', draw(ctx) {
      ctx.beginPath();
      ctx.moveTo(30, 90); ctx.lineTo(30, 40);
      ctx.bezierCurveTo(30, 12, 74, 12, 74, 40);
      ctx.lineTo(74, 56);
      ctx.bezierCurveTo(90, 44, 98, 58, 84, 68);
      ctx.lineTo(74, 76); ctx.lineTo(74, 90);
      ctx.closePath();
      ctx.rect(30, 76, 44, 5);
      ctx.fill('evenodd');
    } },
  ];
})();


// multi colour stamps, c = current colour
window.STAMPS.push(...(() => {
  const BULBS = ['#e8322e', '#2f9e44', '#2b6fd6', '#f2c230', '#f08a24', '#c04fd6'];
  const circle = (ctx, x, y, r, col) => { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); };
  const bulb = (ctx, x, y, rot, col) => {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
    ctx.fillStyle = '#3a3f45'; ctx.fillRect(-3, -2, 6, 5);
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.moveTo(-5, 3); ctx.bezierCurveTo(-7, 12, -3, 18, 0, 19); ctx.bezierCurveTo(3, 18, 7, 12, 5, 3); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.ellipse(-2, 9, 1.3, 3.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  };
  return [
    { id: 'lights', multi: true, draw(ctx) {
      ctx.strokeStyle = '#1d4d2b'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(2, 22); ctx.quadraticCurveTo(50, 62, 98, 22); ctx.stroke();
      [[12, 31, 0.5], [30, 41, 0.25], [50, 44, 0], [70, 41, -0.25], [88, 31, -0.5]].forEach(([x, y, r], i) => bulb(ctx, x, y, r, BULBS[i % BULBS.length]));
    } },
    { id: 'candycane', multi: true, draw(ctx) {
      const path = () => { ctx.beginPath(); ctx.moveTo(62, 94); ctx.lineTo(62, 34); ctx.arc(45, 34, 17, 0, Math.PI, true); ctx.lineTo(28, 46); };
      ctx.lineCap = 'round'; ctx.lineWidth = 14; ctx.strokeStyle = '#f7f5f0'; path(); ctx.stroke();
      ctx.save(); path(); ctx.lineWidth = 14; ctx.strokeStyle = '#000'; ctx.globalCompositeOperation = 'source-atop';
      ctx.restore();
      ctx.lineWidth = 14; ctx.strokeStyle = '#d7262b'; ctx.setLineDash([7, 7]); path(); ctx.stroke(); ctx.setLineDash([]);
    } },
    { id: 'wreath', multi: true, draw(ctx) {
      for (let i = 0; i < 22; i++) {
        const a = (i / 22) * Math.PI * 2, x = 50 + Math.cos(a) * 30, y = 50 + Math.sin(a) * 30;
        circle(ctx, x, y, 11, i % 2 ? '#1f6b3a' : '#2e8b4a');
      }
      [[0.4, '#d7262b'], [1.5, '#d7262b'], [2.6, '#f2c230'], [3.8, '#d7262b'], [5.1, '#f2c230']].forEach(([a, c]) => circle(ctx, 50 + Math.cos(a) * 30, 50 + Math.sin(a) * 30, 4, c));
      ctx.fillStyle = '#d7262b';
      ctx.beginPath(); ctx.moveTo(50, 80); ctx.lineTo(34, 72); ctx.lineTo(34, 90); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(50, 80); ctx.lineTo(66, 72); ctx.lineTo(66, 90); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(48, 82); ctx.lineTo(40, 98); ctx.lineTo(46, 98); ctx.lineTo(50, 86); ctx.lineTo(54, 98); ctx.lineTo(60, 98); ctx.lineTo(52, 82); ctx.closePath(); ctx.fill();
      circle(ctx, 50, 80, 5, '#a81a1e');
    } },
    { id: 'present', multi: true, draw(ctx, c) {
      ctx.fillStyle = c && c !== '#f2c230' ? c : '#d7262b'; ctx.fillRect(14, 40, 72, 54); ctx.fillRect(9, 28, 82, 14);
      ctx.fillStyle = '#f2c230'; ctx.fillRect(44, 28, 12, 66); ctx.fillRect(14, 58, 72, 10);
      ctx.strokeStyle = '#f2c230'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.ellipse(38, 18, 12, 8, -0.4, 0, Math.PI * 2); ctx.ellipse(62, 18, 12, 8, 0.4, 0, Math.PI * 2); ctx.stroke();
    } },
    { id: 'bauble', multi: true, draw(ctx, c) {
      circle(ctx, 50, 58, 34, c || '#d7262b');
      ctx.fillStyle = '#f7f5f0'; ctx.fillRect(16, 50, 68, 6); ctx.fillRect(18, 64, 64, 3);
      ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.ellipse(38, 42, 8, 12, -0.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#c9a227'; ctx.fillRect(40, 15, 20, 11);
      ctx.strokeStyle = '#c9a227'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(50, 10, 6, 0, Math.PI * 2); ctx.stroke();
    } },
    { id: 'gingerbread', multi: true, draw(ctx) {
      ctx.fillStyle = '#a8642c';
      circle(ctx, 50, 22, 15, '#a8642c');
      ctx.fillStyle = '#a8642c';
      ctx.beginPath();
      ctx.moveTo(38, 34); ctx.lineTo(14, 42); ctx.quadraticCurveTo(8, 50, 16, 54); ctx.lineTo(36, 50);
      ctx.lineTo(32, 86); ctx.quadraticCurveTo(34, 96, 44, 92); ctx.lineTo(50, 72);
      ctx.lineTo(56, 92); ctx.quadraticCurveTo(66, 96, 68, 86); ctx.lineTo(64, 50);
      ctx.lineTo(84, 54); ctx.quadraticCurveTo(92, 50, 86, 42); ctx.lineTo(62, 34); ctx.closePath(); ctx.fill();
      circle(ctx, 45, 19, 2.4, '#3a2412'); circle(ctx, 55, 19, 2.4, '#3a2412');
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(50, 24, 6, 0.2, Math.PI - 0.2); ctx.stroke();
      [[50, 44], [50, 54], [50, 64]].forEach(([x, y]) => circle(ctx, x, y, 3, '#d7262b'));
      ctx.beginPath(); ctx.moveTo(18, 46); ctx.lineTo(26, 48); ctx.moveTo(82, 46); ctx.lineTo(74, 48);
      ctx.moveTo(36, 86); ctx.lineTo(42, 84); ctx.moveTo(64, 86); ctx.lineTo(58, 84); ctx.stroke();
    } },
    { id: 'santahat', multi: true, draw(ctx) {
      ctx.fillStyle = '#d7262b';
      ctx.beginPath(); ctx.moveTo(18, 74); ctx.quadraticCurveTo(30, 20, 66, 14); ctx.quadraticCurveTo(86, 16, 88, 40); ctx.quadraticCurveTo(76, 30, 70, 34); ctx.quadraticCurveTo(76, 52, 82, 74); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#f7f5f0';
      ctx.beginPath(); ctx.roundRect ? ctx.roundRect(12, 70, 76, 16, 8) : ctx.rect(12, 70, 76, 16); ctx.fill();
      circle(ctx, 88, 44, 9, '#f7f5f0');
    } },
    { id: 'colortree', multi: true, draw(ctx) {
      ctx.fillStyle = '#1f6b3a';
      ctx.beginPath();
      ctx.moveTo(50, 12); ctx.lineTo(70, 38); ctx.lineTo(61, 38); ctx.lineTo(78, 60); ctx.lineTo(66, 60); ctx.lineTo(86, 84);
      ctx.lineTo(14, 84); ctx.lineTo(34, 60); ctx.lineTo(22, 60); ctx.lineTo(39, 38); ctx.lineTo(30, 38); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#7a4a22'; ctx.fillRect(44, 84, 12, 12);
      [[46, 32, '#e8322e'], [58, 48, '#2b6fd6'], [38, 52, '#f2c230'], [64, 70, '#e8322e'], [30, 74, '#2b6fd6'], [50, 66, '#f08a24']].forEach(([x, y, c]) => circle(ctx, x, y, 4, c));
      ctx.fillStyle = '#f2c230';
      ctx.beginPath();
      for (let i = 0; i < 10; i++) { const r = i % 2 ? 4 : 10, a = (Math.PI / 5) * i - Math.PI / 2; const x = 50 + Math.cos(a) * r, y = 10 + Math.sin(a) * r; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
      ctx.closePath(); ctx.fill();
    } },
    { id: 'stocking', multi: true, draw(ctx) {
      ctx.fillStyle = '#d7262b';
      ctx.beginPath(); ctx.moveTo(34, 26); ctx.lineTo(66, 26); ctx.lineTo(66, 62); ctx.quadraticCurveTo(66, 92, 36, 92); ctx.quadraticCurveTo(14, 92, 16, 76); ctx.quadraticCurveTo(20, 66, 34, 64); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#f7f5f0'; ctx.fillRect(30, 12, 40, 18);
      ctx.fillStyle = '#2e8b4a'; ctx.fillRect(34, 44, 32, 5); ctx.fillRect(34, 54, 32, 5);
    } },
    { id: 'snowmanc', multi: true, draw(ctx) {
      circle(ctx, 50, 73, 23, '#f7f5f0'); circle(ctx, 50, 39, 16, '#f7f5f0');
      ctx.strokeStyle = '#c9ccd2'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(50, 73, 23, 0, Math.PI * 2); ctx.arc(50, 39, 16, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#141518'; ctx.fillRect(30, 20, 40, 5); ctx.fillRect(37, 2, 26, 19);
      ctx.fillStyle = '#d7262b'; ctx.fillRect(37, 16, 26, 4); ctx.fillRect(36, 52, 28, 6);
      circle(ctx, 44, 35, 2.4, '#141518'); circle(ctx, 56, 35, 2.4, '#141518');
      ctx.fillStyle = '#f08a24'; ctx.beginPath(); ctx.moveTo(50, 39); ctx.lineTo(64, 42); ctx.lineTo(50, 43); ctx.closePath(); ctx.fill();
      [66, 78].forEach((y) => circle(ctx, 50, y, 2.6, '#141518'));
    } },
  ];
})());

// band letters
window.BAND_COLORS = { r: '#d7262b', g: '#2e8b4a', b: '#2b6fd6', y: '#f2c230', o: '#f08a24', w: '#f7f5f0', k: '#141518', c: '#1d4d2b' };
window.BANDS = [
  { id: 'lightsband', multi: true, rows: [
    'cccccccccccccccccccccccc',
    '..k.....k.....k.....k...',
    '.rrr...ggg...bbb...yyy..',
    '.rrr...ggg...bbb...yyy..',
    '..r.....g.....b.....y...',
  ] },
  { id: 'candy', multi: true, rows: [
    'rrww',
    'rwwr',
    'wwrr',
    'wrrw',
  ] },
  { id: 'fairisle', multi: true, rows: [
    'rrrrrrrrrrrr',
    '#.....#.....',
    '.#...#.#...#',
    '..#.#...#.#.',
    '...g.....g..',
    '..#.#...#.#.',
    '.#...#.#...#',
    '#.....#.....',
    'rrrrrrrrrrrr',
  ] },
  { id: 'xmastrees', multi: true, rows: [
    '....y.......',
    '...ggg......',
    '..gggrg.....',
    '.ggbgggg....',
    'gggggggyg...',
    '....k.......',
  ] },
  { id: 'zigzag', rows: [
    '#.......',
    '.#.....#',
    '..#...#.',
    '...#.#..',
    '....#...',
  ] },
  { id: 'diamond', rows: [
    '...#....',
    '..###...',
    '.##.##..',
    '##...##.',
    '.##.##..',
    '..###...',
    '...#....',
  ] },
  { id: 'trees', rows: [
    '...#....',
    '..###...',
    '.#####..',
    '#######.',
    '...#....',
  ] },
  { id: 'flakes', rows: [
    '#..#..#.',
    '.#.#.#..',
    '..###...',
    '#######.',
    '..###...',
    '.#.#.#..',
    '#..#..#.',
  ] },
  { id: 'check', rows: [
    '##..',
    '##..',
    '..##',
    '..##',
  ] },
  { id: 'dots', rows: [
    '#...',
    '....',
    '..#.',
    '....',
  ] },
  { id: 'stripe', rows: [
    '#',
    '#',
    '.',
    '#',
  ] },
];
