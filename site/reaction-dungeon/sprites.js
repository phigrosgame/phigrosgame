/* 像素圖：左半邊 8×16，右半邊鏡射。o 描邊 a 主色 b 暗 c 亮 w 白 k 黑 d 點綴 */
(function (root) {
'use strict';
const SH = {
slime: ['........','........','........','........','.....ooo','...ooaac','..oaaccc','..oaccaa','.oaacaaa','.oaawkaa','.oaawkaa','oaaaaaao','oabaaaaa','obbbaaaa','.obbbbbb','..oooooo'],
bat: ['........','........','o.......','oo...o..','oao..oo.','oaao.oao','oaaaooaa','oaaaaaaa','obaaawka','obbaaaka','.obobaaa','.oo.obaw','.o...oba','......ob','.......o','........'],
skel: ['........','....oooo','...occcc','..occccc','..ockkcc','..ockkcc','..occccc','...occkc','...oococ','....oooo','..ooccoc','.oco.occ','.oco.oco','..o.occo','....oco.','...ooo..'],
imp: ['.o......','oco.....','occooooo','.occaaaa','..oaaaaa','.oaawkaa','.oaawkaa','.oaaaaaa','..oaaaww','...ooaaa','..oaoaaa','.oaaobaa','..oo.oba','....oaao','....oao.','...ooo..'],
rat: ['........','........','........','..ooo...','.occao..','.ocaaooo','..oaaaaa','..oaaaaa','..oawkaa','..oaakaa','..oaaaaa','...oaaad','..obaaao','.obbaaaa','.obbbbbb','..oo.ooo'],
barrel: ['........','...ooooo','..occccc','.oaaaaaa','.okkkkkk','.oaaaaaa','oaawkaaa','oaawkaaa','oaaaaaaa','oaawowow','oakkkkkk','.oaaaaaa','.obbbbbb','.obbbbbb','..oooooo','..oo....'],
mush: ['........','....oooo','..ooaaaa','.oaaccaa','oaacccaa','oaaccaaa','oaaaaaac','obaaaacc','.obbbbbb','..oooooo','...owwww','..owkwww','..owkwww','..owwwww','...owwww','....oooo'],
plant: ['.....ooo','...ooaaa','..oaaaaa','.oaawwww','.oawwkkk','oaawwkdd','.oawwkkk','.oaawwww','..obaaaa','...oobbb','.oo..oba','oaaoooba','.oaaaoba','..oooaba','...obbbb','....oooo'],
spider: ['........','.oo.....','o..o....','...o..oo','.oo.ooaa','o..oaaaa','...oawka','oooaawka','...oaaaa','.ooobaaa','o..oobbb','..oo.ooo','.o..o...','.o.o....','...o....','........'],
beetle: ['........','...o....','....o...','....oooo','..ooaawk','.oaaaaaa','.oocccco','oaaccaao','oaacaaao','oaaaaaao','obaaaaao','obbaaaao','.obbbbbo','..ooobbo','.o.o.ooo','........'],
ghost: ['........','....oooo','..ooaacc','.oaaaccc','.oaaaaaa','oaakkaaa','oaakkaaa','oaaaaaaa','oaaaaakk','oaaaaakk','obaaaaaa','obaaaaaa','obbaabba','.obboobb','..oo..oo','........'],
golem: ['........','...ooooo','..oacccc','..oaaaaa','..oaddaa','.ooaaaaa','oaaooooo','oacaaccc','oaaoaaaa','obaoaaaa','obaobaaa','.oo.obbb','...obbob','...obbo.','..oabbo.','..ooooo.'],
crab: ['........','.ooo....','oaaao...','oao.o...','oaaao...','.ooao...','..oaoooo','...ooacc','..oaaaac','.oaawkaa','.oaawkaa','.obaaaaa','..obbbbb','.o.ooooo','o.o.o...','o.o.o...'],
worm: ['........','....oooo','..ooaaac','.oaaaacc','.oawkaaa','.oawkaaa','.oaaaaaa','.obaaaaw','..obbaaa','...ooooo','..oaaaaa','.oaacccc','.obaaaaa','..oobbbb','....oooo','........'],
crystal: ['.......o','......oc','......oc','..o..oac','.oco.oac','.oacooaa','.oaaoaaa','..oaoakk','..oaoakd','..obaakk','..obaaaa','.oobbaaa','.obbobba','.obbbobb','..oooooo','........'],
flame: ['.......o','......oa','..o...oa','.oao.oaa','.oaaoaaa','..oaaaac','.oaaaacc','.oaaaccc','oaaakccw','oaaakcww','oaacccww','oaaccccw','obaaaccc','.obaaaac','..obbbaa','...ooooo'],
robot: ['.......d','.......o','...ooooo','..occaaa','..oakkkk','..oakddk','..oakkkk','..oaaaaa','...ooooo','.ooaaaaa','oaoacccc','oaoaadda','obobaaaa','.o.obbbb','...obbo.','...oooo.'],
eye: ['........','....oooo','..ooaaaa','.oaawwww','oaawwwww','oawwwddd','oawwddkk','oawwdkkk','oawwdkkw','oawwddkk','oawwwddd','obawwwww','.obaawww','..oobaaa','....oooo','...o..o.'],
player: ['.....ooo','....oaac','....oaac','..ooaaac','.obbbbbb','..oooooo','..okwwks','..okwwks','..ossssS','...oosss','..oaaccc','.oaaaacc','.osoaaac','..oobbaa','...obbbb','...oo.oo'],
flask: ['....oooo','....odd.','....oooo','.....oww','.....owg','.....oga','....ogaa','...ogaaa','..ogaaaa','..oaaaac','.oaaaacc','.oaaaaaa','.obaaaaa','.obbaaaa','..obbbbb','...ooooo'],
keg: ['........','..oooooo','.odddddd','.oaaaaaa','.okkkkkk','odaaaaaa','oaaaaaac','oaaaaacc','oaaaaacc','oaaaaaac','obaaaaaa','.okkkkkk','.obaaaaa','.obbbbbb','..oooooo','........'],
spray: ['.....ooo','....oddd','.....okk','...ooooo','..odddkk','..oooooo','..owaaaa','..owaaaa','..ocaaaa','..ocaacc','..oaaacc','..oaaaaa','..obaaaa','..obbaaa','..obbbbb','..oooooo'],
mine: ['.......o','...o..ok','....oooo','..ooaaaa','.oaaacca','.oaaccaa','oaaaaaaa','oakkaaaa','oakkaadd','oaaaaadd','obaaaaaa','.obaaaaa','.obbbaaa','..oobbbb','.o..oooo','........'],
ball: ['........','....oooo','..ooaaaa','.oaacccc','.oacwwca','oaacwcaa','oaaccaaa','oddddddd','oddddddd','oaaaaaaa','obaaaaaa','.obaaaaa','.obbbaaa','..oobbbb','....oooo','........'],
ring: ['........','....oooo','..ooaacc','.oaacccc','.oacoooo','oaao....','oaco....','oaco....','oaao....','oaao....','obao....','.obaoooo','.obbaaaa','..oobbbb','....oooo','........'],
boot: ['........','...ooooo','...oaaac','...oaaac','...oaaac','...oaaaa','...oaaaa','...oaaaa','..oaaaaa','.oaaaaaa','oaaaaaaa','oaaaaaaa','oddddddd','okkkkkkk','oooooooo','........'],
heart: ['........','........','..ooo...','.oaaaoo.','oaccaaao','oacaaaaa','oaaaaaaa','oaaaaaaa','obaaaaaa','.obaaaaa','..obaaaa','...obaaa','....obaa','.....oba','......ob','.......o'],
gem: ['........','........','...ooooo','..occcaa','.occaaaa','occaaaaa','oooooooo','obaaacaa','.obaaacc','.obbaaac','..obbaac','...obbaa','....obba','.....obb','......ob','.......o'],
swap: ['........','......oo','.....oao','....oaao','...oaaao','..oaaaaa','.oaaaaaa','..oaaaaa','...oaaao','....obao','.....obo','......oo','........','..oddddd','..oooooo','........'],
skull: ['........','...ooooo','..occcaa','.occaaaa','.ocaaaaa','.oakkkaa','.oakkkaa','.oakkkaa','.obaaaak','..obaaaa','...oaaaa','...oaoao','...obobo','....oooo','........','........'],
wand: ['.......o','......oc','.....occ','....occw','.....occ','......oc','......oo','......od','......od','......od','......od','......od','......od','......od','......ok','.......o'],
};
const hex = h => [1, 3, 5].map(k => parseInt(h.substr(k, 2), 16)), sc = (c, k) => c.map(v => Math.max(0, Math.min(255, v * k | 0))), mixc = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k | 0);
const cache = {};
function grid(shape) { return SH[shape].map(r => { const l = (r + '........').slice(0, 8); return l + [...l].reverse().join(''); }); }
// Scale2x：放大頭目但保持原生像素大小
function up(g) { const H = g.length, W = g[0].length, o = []; const at = (x, y) => y < 0 || x < 0 || y >= H || x >= W ? '.' : g[y][x]; for (let y = 0; y < H; y++) { let a = '', b = ''; for (let x = 0; x < W; x++) { const p = at(x, y), A = at(x, y - 1), B = at(x + 1, y), C = at(x - 1, y), D = at(x, y + 1); a += (C === A && C !== D && A !== B ? A : p) + (A === B && A !== C && B !== D ? B : p); b += (D === C && D !== B && C !== A ? C : p) + (B === D && B !== A && D !== C ? D : p); } o.push(a, b); } return o; }
function make(shape, col, big, flash, alt) {
  const key = [shape, col, big, flash, alt].join(); if (cache[key]) return cache[key];
  const base = typeof col === 'string' ? hex(col) : col, d = alt ? (typeof alt === 'string' ? hex(alt) : alt) : [255, 214, 90];
  const P = { o: mixc(sc(base, .22), [16, 10, 26], .5), a: base, b: mixc(sc(base, .66), [40, 20, 90], .18), c: mixc(base, [255, 250, 230], .5), w: [250, 248, 240], k: [26, 18, 34], d, s: [244, 200, 160], S: [236, 180, 140], g: mixc(base, [255, 255, 255], .75) };
  let g = grid(shape); if (big) g = up(g); const n = g.length, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), im = x.createImageData(n, n);
  for (let y = 0; y < n; y++) for (let i = 0; i < n; i++) { const q = P[g[y][i]]; if (!q) continue; const o = (y * n + i) * 4, v = flash && g[y][i] !== 'o' ? (flash === 2 ? mixc(q, [170, 230, 255], .75) : [255, 255, 255]) : q; im.data[o] = v[0]; im.data[o + 1] = v[1]; im.data[o + 2] = v[2]; im.data[o + 3] = 255; }
  x.putImageData(im, 0, 0); return cache[key] = c;
}
root.SPR = { make, hex, mixc, sc, SH };
})(window);
