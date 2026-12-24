import { useRef, useState, useEffect, useCallback } from "react";
import { createRoot } from "react-dom/client";

// ─── Cube State ───
const FACE_COLORS = { U:"#F0EDE4", D:"#F7C948", F:"#E8433A", B:"#E8761A", L:"#3A8FE8", R:"#4CAF50" };
const FACES = ["U","D","F","B","L","R"];

function initCube() { const c = {}; FACES.forEach(f => { c[f] = Array(9).fill(f); }); return c; }
function cloneCube(c) { const n = {}; FACES.forEach(f => { n[f] = [...c[f]]; }); return n; }
function cubeKey(c) { return FACES.map(f=>c[f].join("")).join("|"); }
function isSolved(c) { return FACES.every(f=>c[f].every(v=>v===f)); }
function rotCW(arr) { return [arr[6],arr[3],arr[0], arr[7],arr[4],arr[1], arr[8],arr[5],arr[2]]; }

function applyMove(cube, move) {
  if (move.endsWith("'")) {
    let r = cube;
    for (let i = 0; i < 3; i++) r = applyMove(r, move[0]);
    return r;
  }
  const c = cloneCube(cube);
  switch(move) {
    case "U": {
      c.U = rotCW(c.U);
      const t=[...c.F.slice(0,3)]; c.F.splice(0,3,...c.R.slice(0,3)); c.R.splice(0,3,...c.B.slice(0,3)); c.B.splice(0,3,...c.L.slice(0,3)); c.L.splice(0,3,...t);
      break;
    }
    case "D": {
      c.D = rotCW(c.D);
      const t=[c.F[6],c.F[7],c.F[8]]; c.F[6]=c.L[6];c.F[7]=c.L[7];c.F[8]=c.L[8]; c.L[6]=c.B[6];c.L[7]=c.B[7];c.L[8]=c.B[8]; c.B[6]=c.R[6];c.B[7]=c.R[7];c.B[8]=c.R[8]; c.R[6]=t[0];c.R[7]=t[1];c.R[8]=t[2];
      break;
    }
    case "F": {
      c.F = rotCW(c.F);
      const t=[c.U[6],c.U[7],c.U[8]];
      c.U[6]=c.L[8];c.U[7]=c.L[5];c.U[8]=c.L[2];
      c.L[2]=c.D[0];c.L[5]=c.D[1];c.L[8]=c.D[2];
      c.D[0]=c.R[6];c.D[1]=c.R[3];c.D[2]=c.R[0];
      c.R[0]=t[0];c.R[3]=t[1];c.R[6]=t[2];
      break;
    }
    case "B": {
      c.B = rotCW(c.B);
      const t=[c.U[0],c.U[1],c.U[2]];
      c.U[0]=c.R[2];c.U[1]=c.R[5];c.U[2]=c.R[8];
      c.R[2]=c.D[8];c.R[5]=c.D[7];c.R[8]=c.D[6];
      c.D[6]=c.L[0];c.D[7]=c.L[3];c.D[8]=c.L[6];
      c.L[0]=t[2];c.L[3]=t[1];c.L[6]=t[0];
      break;
    }
    case "L": {
      c.L = rotCW(c.L);
      const t=[c.U[0],c.U[3],c.U[6]];
      c.U[0]=c.B[8];c.U[3]=c.B[5];c.U[6]=c.B[2];
      c.B[2]=c.D[6];c.B[5]=c.D[3];c.B[8]=c.D[0];
      c.D[0]=c.F[0];c.D[3]=c.F[3];c.D[6]=c.F[6];
      c.F[0]=t[0];c.F[3]=t[1];c.F[6]=t[2];
      break;
    }
    case "R": {
      c.R = rotCW(c.R);
      const t=[c.U[2],c.U[5],c.U[8]];
      c.U[2]=c.F[2];c.U[5]=c.F[5];c.U[8]=c.F[8];
      c.F[2]=c.D[2];c.F[5]=c.D[5];c.F[8]=c.D[8];
      c.D[2]=c.B[6];c.D[5]=c.B[3];c.D[8]=c.B[0];
      c.B[0]=t[2];c.B[3]=t[1];c.B[6]=t[0];
      break;
    }
    default: break;
  }
  return c;
}

function computeOrder(moves) {
  if (!moves.length) return 0;
  let c = initCube();
  const solved = cubeKey(initCube());
  for (let i = 1; i <= 1260; i++) {
    for (const m of moves) c = applyMove(c, m);
    if (cubeKey(c) === solved) return i;
  }
  return null;
}

// ─── 3D Rendering ───
const SIZE = 1.0, GAP = 0.06, STEP = SIZE + GAP;

function getCubiePositions() {
  const pos = [];
  for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) pos.push([x, y, z]);
  return pos;
}

function getCubieColors(cube, [x, y, z]) {
  const colors = { px: null, nx: null, py: null, ny: null, pz: null, nz: null };
  const col = (face, r, c) => FACE_COLORS[cube[face][r * 3 + c]];
  if (y === 1)  colors.py = col("U", z + 1, x + 1);
  if (y === -1) colors.ny = col("D", 1 - z, x + 1);
  if (z === 1)  colors.pz = col("F", 1 - y, x + 1);
  if (z === -1) colors.nz = col("B", 1 - y, 1 - x);
  if (x === 1)  colors.px = col("R", 1 - y, 1 - z);
  if (x === -1) colors.nx = col("L", 1 - y, z + 1);
  return colors;
}

function getFaceVerts(cx, cy, cz, dir) {
  const h = SIZE / 2;
  return {
    py: [[cx-h,cy+h,cz-h],[cx+h,cy+h,cz-h],[cx+h,cy+h,cz+h],[cx-h,cy+h,cz+h]],
    ny: [[cx-h,cy-h,cz+h],[cx+h,cy-h,cz+h],[cx+h,cy-h,cz-h],[cx-h,cy-h,cz-h]],
    pz: [[cx-h,cy+h,cz+h],[cx+h,cy+h,cz+h],[cx+h,cy-h,cz+h],[cx-h,cy-h,cz+h]],
    nz: [[cx+h,cy+h,cz-h],[cx-h,cy+h,cz-h],[cx-h,cy-h,cz-h],[cx+h,cy-h,cz-h]],
    px: [[cx+h,cy+h,cz+h],[cx+h,cy+h,cz-h],[cx+h,cy-h,cz-h],[cx+h,cy-h,cz+h]],
    nx: [[cx-h,cy+h,cz-h],[cx-h,cy+h,cz+h],[cx-h,cy-h,cz+h],[cx-h,cy-h,cz-h]],
  }[dir];
}

// 相機在 +z 方向；近的點 fov 較大
function project(x, y, z, cam) {
  const ca = Math.cos(cam.ax), sa = Math.sin(cam.ax);
  const rx = x * ca + z * sa, rz = -x * sa + z * ca;
  const cb = Math.cos(cam.ay), sb = Math.sin(cam.ay);
  const ry = y * cb - rz * sb, rz2 = y * sb + rz * cb;
  const d = cam.dist + 4, f = d / (d - rz2);
  return [rx * f * 105, ry * f * 105, rz2];
}

// ─── Component ───
const MOVE_LIST = ["U","U'","D","D'","F","F'","B","B'","L","L'","R","R'"];
const PRESETS = [
  { name: "R U R' U'", moves: ["R","U","R'","U'"] },
  { name: "F R U R' U' F'", moves: ["F","R","U","R'","U'","F'"] },
  { name: "R U2 R'", moves: ["R","U","U","R'"] },
  { name: "R", moves: ["R"] },
  { name: "U", moves: ["U"] },
  { name: "RU (Sune)", moves: ["R","U","R'","U","R","U","U","R'"] },
  { name: "T-perm", moves: ["R","U","R'","U'","R'","F","R","R","U'","R'","U'","R","U","R'","F'"] },
  { name: "全六面 (所有面)", moves: ["U","D","F","B","L","R"] },
];

function parseSequence(text) {
  const tokens = text.trim().split(/\s+/).filter(Boolean);
  return tokens.every(t => MOVE_LIST.includes(t)) ? tokens : null;
}

function App() {
  const [cube, setCube] = useState(initCube);
  const [cam, setCam] = useState({ ax: -0.6, ay: 0.45, dist: 6 });
  const last = useRef(null);
  const [sequence, setSequence] = useState(["R","U","R'","U'"]);
  const [order, setOrder] = useState(null);
  const [computing, setComputing] = useState(false);
  const [running, setRunning] = useState(false);
  const [stepCount, setStepCount] = useState(0);
  const [inputText, setInputText] = useState("R U R' U'");
  const [parseError, setParseError] = useState("");
  const canvasRef = useRef(null);
  const runRef = useRef(false);

  const down = e => { last.current = [e.clientX, e.clientY]; e.currentTarget.setPointerCapture(e.pointerId); };
  const move = e => {
    if (!last.current) return;
    const dx = e.clientX - last.current[0], dy = e.clientY - last.current[1];
    last.current = [e.clientX, e.clientY];
    setCam(c => ({ ...c, ax: c.ax + dx * 0.012, ay: Math.max(-1.4, Math.min(1.4, c.ay + dy * 0.012)) }));
  };
  const up = () => { last.current = null; };

  const handleCompute = useCallback(() => {
    const seq = parseSequence(inputText);
    if (!seq || !seq.length) { setParseError("無效步驟序列"); return; }
    setParseError(""); setSequence(seq); setComputing(true); setOrder(null);
    setTimeout(() => { setOrder(computeOrder(seq)); setComputing(false); }, 20);
  }, [inputText]);

  const handleRun = useCallback(async () => {
    const seq = parseSequence(inputText);
    if (!seq || !seq.length) { setParseError("無效步驟序列"); return; }
    setParseError(""); setSequence(seq); setCube(initCube()); setStepCount(0); setRunning(true);
    runRef.current = true;
    let c = initCube(), step = 0;
    const o = computeOrder(seq);
    setOrder(o);
    for (let rep = 0; rep < (o || 50) && runRef.current; rep++) {
      for (const m of seq) {
        if (!runRef.current) break;
        c = applyMove(c, m);
        step++;
        setCube({ ...c });
        setStepCount(step);
        await new Promise(r => setTimeout(r, 200));
      }
    }
    setRunning(false);
    runRef.current = false;
  }, [inputText]);

  const handleStop = () => { runRef.current = false; setRunning(false); };
  const handleReset = () => { handleStop(); setCube(initCube()); setStepCount(0); };

  useEffect(() => {
    const canvas = canvasRef.current, ctx = canvas.getContext("2d");
    const W = canvas.width, H = canvas.height;
    ctx.clearRect(0, 0, W, H);
    const all = [];
    for (const [x, y, z] of getCubiePositions()) {
      const colors = getCubieColors(cube, [x, y, z]);
      for (const dir of Object.keys(colors)) {
        if (!colors[dir]) continue;
        const p = getFaceVerts(x * STEP, y * STEP, z * STEP, dir).map(v => project(...v, cam));
        const cross = (p[1][0]-p[0][0])*(p[2][1]-p[0][1]) - (p[1][1]-p[0][1])*(p[2][0]-p[0][0]);
        if (cross > 0) continue; // 背面剔除
        all.push({ p, color: colors[dir], z: p.reduce((s, q) => s + q[2], 0) / 4 });
      }
    }
    all.sort((a, b) => a.z - b.z);
    for (const { p, color } of all) {
      ctx.beginPath();
      p.forEach((q, i) => ctx[i ? "lineTo" : "moveTo"](W/2 + q[0], H/2 - q[1]));
      ctx.closePath();
      ctx.fillStyle = "#1a1a1a"; ctx.fill();
      ctx.strokeStyle = "#111"; ctx.lineWidth = 2.5; ctx.stroke();
      const cx = p.reduce((s,q)=>s+q[0],0)/4, cy = p.reduce((s,q)=>s+q[1],0)/4;
      ctx.beginPath();
      p.forEach((q, i) => ctx[i ? "lineTo" : "moveTo"](W/2 + cx + (q[0]-cx)*.88, H/2 - (cy + (q[1]-cy)*.88)));
      ctx.closePath();
      ctx.fillStyle = color; ctx.fill();
    }
  }, [cube, cam]);

  const setPreset = p => { setInputText(p.moves.join(" ")); setSequence(p.moves); setOrder(null); setStepCount(0); };
  const total = order ? order * sequence.length : null;

  return (
    <div className="app">
      <div className="panel">
        <div>
          <h1>魔方步驟週期計算器</h1>
          <p className="dim">輸入步驟序列，計算還原所需的重複次數</p>
        </div>
        <div>
          <label htmlFor="seq">步驟序列</label>
          <textarea id="seq" rows={2} value={inputText} placeholder="e.g. R U R' U'"
            onChange={e => { setInputText(e.target.value); setParseError(""); }} />
          {parseError && <div className="err">{parseError}</div>}
          <p className="dim">可用: U U' D D' F F' B B' L L' R R'</p>
        </div>
        <div className="presets">
          {PRESETS.map(p => (
            <button key={p.name} className={inputText === p.moves.join(" ") ? "on" : ""} onClick={() => setPreset(p)}>{p.name}</button>
          ))}
        </div>
        <div className="acts">
          <button style={{ "--c": "#4CAF50" }} onClick={handleCompute} disabled={computing || running}>{computing ? "計算中..." : "⚡ 計算週期"}</button>
          <button style={{ "--c": running ? "#E8433A" : "#3A8FE8" }} onClick={running ? handleStop : handleRun} disabled={computing}>{running ? "⏹ 停止" : "▶ 執行動畫"}</button>
          <button style={{ "--c": "#999" }} onClick={handleReset} disabled={computing}>↺ 重置魔方</button>
        </div>
        {order !== null && <div className="res"><b>{order}</b> 次重複後還原<p className="dim">共 {total} 步</p></div>}
        {stepCount > 0 && (
          <div className="prog">
            {stepCount} 步 / {total ?? "?"} 步
            {total && <div className="bar"><i style={{ width: `${Math.min(100, stepCount / total * 100)}%` }} /></div>}
            {isSolved(cube) && <div className="ok">✓ 已還原至初始狀態</div>}
          </div>
        )}
      </div>
      <div className="stage">
        <p className="dim">拖曳以旋轉視角</p>
        <canvas ref={canvasRef} width={560} height={560} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} />
        <div className="legend">
          {Object.entries(FACE_COLORS).map(([f, c]) => (
            <span key={f}><i style={{ background: c }} />{f} {{U:"上",D:"下",F:"前",B:"後",L:"左",R:"右"}[f]}</span>
          ))}
        </div>
      </div>
    </div>
  );
}
createRoot(document.getElementById("root")).render(<App />);
