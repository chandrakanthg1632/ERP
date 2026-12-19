import Link from "next/link";
import { FitScale } from "./fit-scale";
import type { CSSProperties, ReactNode } from "react";

/**
 * Isometric 3D diorama of all ERP modules (4×4 grid), built only with CSS 3D transforms.
 * Each module tile is a link to that module's form.
 *
 * The stage is tilted with rotateX(TILT) rotateZ(SPIN): world x runs to the lower right, world y to the
 * lower left, and z points up. Only the +x and +y side faces of a box can be seen, so only those are drawn.
 * Light comes from the right: +x faces are lit, +y faces are in shade.
 */

const TILT = 58;
const SPIN = 45;

/* ======================= primitives ======================= */

// Ambient occlusion near the ground plus a thin highlight along the top edge, layered over each side face.
const AO_Y =
  "linear-gradient(to bottom, rgba(15,23,42,.28), rgba(15,23,42,0) 55%), linear-gradient(to top, rgba(255,255,255,.22), rgba(255,255,255,0) 2px)";
const AO_X =
  "linear-gradient(to right, rgba(15,23,42,.22), rgba(15,23,42,0) 55%), linear-gradient(to left, rgba(255,255,255,.3), rgba(255,255,255,0) 2px)";

type BoxProps = {
  x: number;
  y: number;
  z?: number;
  w: number;
  d: number;
  h: number;
  top: string;
  sideX: string;
  sideY: string;
  flat?: boolean; // skip lighting overlays (for very thin boxes)
  className?: string;
  children?: ReactNode;
};

function Box({ x, y, z = 0, w, d, h, top, sideX, sideY, flat, className = "", children }: BoxProps) {
  return (
    <div
      className={`absolute transform-3d ${className}`}
      style={{ left: x, top: y, width: w, height: d, transform: `translateZ(${z}px)` }}
    >
      <div
        className="absolute left-0 origin-top"
        style={{ top: d, width: w, height: h, background: flat ? sideY : `${AO_Y}, ${sideY}`, transform: "rotateX(90deg)" }}
      />
      <div
        className="absolute top-0 origin-left"
        style={{ left: w, width: h, height: d, background: flat ? sideX : `${AO_X}, ${sideX}`, transform: "rotateY(-90deg)" }}
      />
      <div
        className="absolute inset-0 grid place-items-center"
        style={{
          background: top,
          transform: `translateZ(${h}px)`,
          boxShadow: flat ? undefined : "inset 0 0 0 1px rgba(255,255,255,.28)",
        }}
      >
        {children}
      </div>
    </div>
  );
}

/**
 * A flat panel standing upright, used for doors, windows and signs.
 * axis "y": runs along x at a fixed y (front-left side). axis "x": runs along y at a fixed x (front-right side).
 * tilt leans the panel (awnings).
 */
function Panel({
  axis,
  x,
  y,
  z = 0,
  w,
  h,
  tilt = 0,
  children,
  className = "",
  style,
}: {
  axis: "x" | "y";
  x: number;
  y: number;
  z?: number;
  w: number;
  h: number;
  tilt?: number;
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <div
      className="absolute size-0 transform-3d"
      style={{ left: x, top: y, transform: `translateZ(${z}px) ${axis === "x" ? "rotateZ(90deg)" : ""}` }}
    >
      <div
        className={`absolute left-0 origin-bottom ${className}`}
        style={{ top: -h, width: w, height: h, transform: `rotateX(${-90 + tilt}deg)`, ...style }}
      >
        {children}
      </div>
    </div>
  );
}

/** Upright cylinder made of stacked discs. `ring` lets a disc use its own colour (stripes, coin edges). */
function Cylinder({
  x,
  y,
  z = 0,
  r,
  h,
  side,
  top,
  ring,
  children,
}: {
  x: number;
  y: number;
  z?: number;
  r: number;
  h: number;
  side: string;
  top: string;
  ring?: (i: number) => string | undefined;
  children?: ReactNode;
}) {
  const n = Math.max(2, Math.round(h));
  return (
    <div
      className="absolute transform-3d"
      style={{ left: x - r, top: y - r, width: r * 2, height: r * 2, transform: `translateZ(${z}px)` }}
    >
      {Array.from({ length: n }, (_, i) => (
        <div
          key={i}
          className="absolute inset-0 rounded-full"
          style={{
            // Darker on the shaded (left) side, lit on the right.
            background: `linear-gradient(45deg, rgba(15,23,42,.35), rgba(15,23,42,0) 45%, rgba(255,255,255,.25)), ${ring?.(i) ?? side}`,
            transform: `translateZ(${(i * h) / n}px)`,
          }}
        />
      ))}
      <div
        className="absolute inset-0 grid place-items-center rounded-full"
        style={{ background: top, transform: `translateZ(${h}px)`, boxShadow: "inset 0 0 0 1px rgba(255,255,255,.3)" }}
      >
        {children}
      </div>
    </div>
  );
}

/** Always faces the viewer, anchored at its bottom-centre (x, y, z). */
function Billboard({
  x,
  y,
  z = 0,
  w,
  h,
  children,
  className = "",
}: {
  x: number;
  y: number;
  z?: number;
  w: number;
  h: number;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`absolute origin-bottom ${className}`}
      style={{
        left: x - w / 2,
        top: y - h,
        width: w,
        height: h,
        transform: `translateZ(${z}px) rotateZ(${-SPIN}deg) rotateX(${-TILT}deg)`,
      }}
    >
      {children}
    </div>
  );
}

function Ball({
  x,
  y,
  z,
  size,
  color,
  className = "",
}: {
  x: number;
  y: number;
  z: number;
  size: number;
  color: string;
  className?: string;
}) {
  return (
    <Billboard x={x} y={y} z={z} w={size} h={size} className={className}>
      <div
        className="size-full rounded-full"
        style={{
          background: `radial-gradient(circle at 65% 30%, rgba(255,255,255,.75), rgba(255,255,255,0) 40%), radial-gradient(circle at 40% 70%, rgba(0,0,0,.25), rgba(0,0,0,0) 60%), ${color}`,
        }}
      />
    </Billboard>
  );
}

/** Soft contact shadow on the ground, nudged away from the light. */
function Shadow({ x, y, w, d, strength = 0.35 }: { x: number; y: number; w: number; d: number; strength?: number }) {
  return (
    <div
      className="absolute"
      style={{
        left: x - 4,
        top: y + 2,
        width: w + 8,
        height: d + 8,
        background: `radial-gradient(closest-side, rgba(15,23,42,${strength}), rgba(15,23,42,0))`,
        transform: "translateZ(0.4px)",
      }}
    />
  );
}

const glass = "linear-gradient(160deg, #e0f2fe 0%, #7dd3fc 45%, #38bdf8 46%, #0ea5e9 100%)";
const carton = { top: "#e8b974", sideX: "linear-gradient(90deg,#d6a35c,#c98f45)", sideY: "linear-gradient(#b07a36,#a86f2c)" };

/* ======================= module objects ======================= */

/** Sales: delivery truck heading out. */
function Truck() {
  const wheel = "radial-gradient(circle, #e2e8f0 0 22%, #64748b 23% 32%, #0f172a 34% 100%)";
  const lamp = "rounded-full bg-amber-200 shadow-[0_0_6px_#fde047]";
  return (
    <>
      <Shadow x={12} y={40} w={98} d={42} />
      <Box x={14} y={45} w={94} d={32} h={6} z={5} top="#1e293b" sideX="#334155" sideY="#1e293b" />
      {/* cargo box */}
      <Box
        x={14}
        y={40}
        w={64}
        d={42}
        h={44}
        z={11}
        top="linear-gradient(90deg,#f8fafc,#e2e8f0)"
        sideX="#f1f5f9"
        sideY="repeating-linear-gradient(90deg,#e2e8f0 0 15px,#cbd5e1 15px 16px)"
      />
      <Panel
        axis="y"
        x={20}
        y={82.4}
        z={20}
        w={52}
        h={18}
        className="rounded-sm"
        style={{ background: "linear-gradient(100deg,#4f46e5 0 55%,#818cf8 55% 62%,transparent 62%)" }}
      />
      {/* cab */}
      <Box x={78} y={44} w={28} d={34} h={30} z={11} top="#4338ca" sideX="linear-gradient(#6366f1,#4f46e5)" sideY="#3730a3" />
      <Panel axis="x" x={106.4} y={47} z={25} w={28} h={13} className="rounded-sm" style={{ background: glass }} />
      <Panel axis="y" x={84} y={78.4} z={25} w={16} h={12} className="rounded-sm" style={{ background: glass }} />
      <Panel axis="x" x={106.5} y={46} z={15} w={6} h={4} className={lamp} />
      <Panel axis="x" x={106.5} y={70} z={15} w={6} h={4} className={lamp} />
      <Box x={106} y={45} w={3} d={32} h={5} z={8} top="#94a3b8" sideX="#cbd5e1" sideY="#64748b" flat />
      {[30, 62, 92].map((cx) => (
        <Panel key={cx} axis="y" x={cx - 9} y={78.6} z={-1} w={18} h={18} className="rounded-full" style={{ background: wheel }} />
      ))}
    </>
  );
}

/** Purchasing: wicker shopping basket full of goods. */
function Basket() {
  const wicker =
    "repeating-linear-gradient(90deg,rgba(0,0,0,.18) 0 1px,transparent 1px 6px), repeating-linear-gradient(0deg,#b45309 0 4px,#92400e 4px 5px)";
  const wickerX =
    "repeating-linear-gradient(0deg,rgba(0,0,0,.15) 0 1px,transparent 1px 6px), repeating-linear-gradient(90deg,#d97706 0 4px,#b45309 4px 5px)";
  const rim = "linear-gradient(90deg,#f59e0b,#d97706)";
  const wall = { top: rim, sideX: wickerX, sideY: wicker };
  return (
    <>
      <Shadow x={20} y={28} w={82} d={64} />
      <Box x={22} y={30} w={76} d={58} h={4} top="#78350f" sideX="#92400e" sideY="#78350f" />
      <Box x={22} y={30} w={76} d={4} h={30} {...wall} />
      <Box x={22} y={30} w={4} d={58} h={30} {...wall} />
      {/* goods: bottle, milk carton, bread, fruit */}
      <Cylinder x={44} y={46} z={4} r={6} h={34} side="#15803d" top="#166534" />
      <Cylinder x={44} y={46} z={38} r={3} h={6} side="#fbbf24" top="#fde047" />
      <Box
        x={60}
        y={40}
        w={14}
        d={14}
        h={30}
        z={4}
        top="#f8fafc"
        sideX="linear-gradient(to top,#2563eb 0 40%,#f8fafc 40%)"
        sideY="linear-gradient(to bottom,#1d4ed8 0 40%,#e2e8f0 40%)"
      />
      <Box x={36} y={60} w={40} d={12} h={10} z={14} top="linear-gradient(90deg,#d97706,#fbbf24 50%,#d97706)" sideX="#b45309" sideY="#92400e" />
      <Ball x={78} y={62} z={20} size={18} color="#dc2626" />
      <Ball x={62} y={74} z={18} size={17} color="#f97316" />
      <Ball x={44} y={78} z={16} size={16} color="#65a30d" />
      <Panel axis="y" x={30} y={60} z={30} w={60} h={34}>
        <div className="size-full rounded-t-full border-[5px] border-b-0" style={{ borderColor: "#92400e #b45309 transparent #78350f" }} />
      </Panel>
      <Box x={22} y={84} w={76} d={4} h={30} {...wall} />
      <Box x={94} y={30} w={4} d={58} h={30} {...wall} />
    </>
  );
}

/** Inventory: neighbourhood store with stock waiting outside. */
function Store() {
  const wall = "repeating-linear-gradient(0deg,rgba(0,0,0,.06) 0 1px,transparent 1px 6px), linear-gradient(#fef3c7,#fde68a)";
  const wallX = "repeating-linear-gradient(90deg,rgba(0,0,0,.05) 0 1px,transparent 1px 6px), linear-gradient(90deg,#fde68a,#fef3c7)";
  const shopWindow = (x: number, goods: string[]) => (
    <Panel axis="y" x={x} y={90.4} z={6} w={22} h={18} className="rounded-sm border-2 border-slate-700" style={{ background: glass }}>
      <div className="mt-2.5 flex h-2 gap-0.5 px-0.5">
        {goods.map((g) => (
          <span key={g} className="flex-1" style={{ background: g }} />
        ))}
      </div>
    </Panel>
  );
  return (
    <>
      <Shadow x={16} y={24} w={92} d={74} />
      <Box x={20} y={28} w={80} d={62} h={46} top="#cbd5e1" sideX={wallX} sideY={wall} />
      <Box x={18} y={26} w={84} d={66} h={5} z={46} top="linear-gradient(135deg,#94a3b8,#64748b)" sideX="#0ea5e9" sideY="#0284c7" />
      <Box x={30} y={36} w={18} d={16} h={9} z={51} top="#e2e8f0" sideX="#cbd5e1" sideY="#94a3b8">
        <div className="size-3 rounded-full border-2 border-slate-400 bg-slate-300" />
      </Box>
      <Panel axis="y" x={32} y={92.4} z={36} w={56} h={9} className="grid place-items-center rounded-sm bg-sky-700 shadow">
        <span className="text-[7px] font-black tracking-[.2em] text-white">STORE</span>
      </Panel>
      <Panel
        axis="y"
        x={20}
        y={90.6}
        z={26}
        w={80}
        h={11}
        tilt={35}
        style={{ background: "repeating-linear-gradient(90deg,#dc2626 0 8px,#fff 8px 16px)" }}
      />
      {shopWindow(24, ["#fb7185", "#fbbf24", "#34d399"])}
      {shopWindow(74, ["#818cf8", "#f472b6", "#a3e635"])}
      <Panel
        axis="y"
        x={50}
        y={90.4}
        w={20}
        h={26}
        className="rounded-t-sm border-2 border-b-0 border-slate-700"
        style={{ background: "linear-gradient(160deg,#bae6fd,#38bdf8 60%,#0369a1)" }}
      />
      <Panel axis="x" x={100.4} y={40} z={12} w={36} h={18} className="rounded-sm border-2 border-slate-700" style={{ background: glass }} />
      <Box x={104} y={92} w={12} d={12} h={11} {...carton} />
      <Box x={104} y={78} w={12} d={12} h={11} {...carton} />
      <Box x={105} y={84} w={10} d={10} h={9} z={11} {...carton} />
      <Cylinder x={12} y={100} r={5} h={8} side="#9a3412" top="#78350f" />
      <Ball x={12} y={100} z={7} size={14} color="#16a34a" />
    </>
  );
}

/** Customers: shoppers chatting by a bench, with a happy-customer bubble. */
function People() {
  const folks = [
    { x: 38, y: 42, shirt: "#ec4899", dark: "#be185d", skin: "#f5d0b0", hair: "#3f2a1d" },
    { x: 80, y: 50, shirt: "#8b5cf6", dark: "#6d28d9", skin: "#c68642", hair: "#111827" },
    { x: 52, y: 82, shirt: "#14b8a6", dark: "#0f766e", skin: "#e0ac69", hair: "#92400e" },
  ];
  const leg = { top: "#334155", sideX: "#475569", sideY: "#1e293b", flat: true };
  return (
    <>
      <Box
        x={84}
        y={78}
        w={26}
        d={10}
        h={3}
        z={9}
        top="repeating-linear-gradient(0deg,#a16207 0 3px,#854d0e 3px 4px)"
        sideX="#854d0e"
        sideY="#713f12"
        flat
      />
      <Box x={86} y={80} w={3} d={6} h={9} {...leg} />
      <Box x={105} y={80} w={3} d={6} h={9} {...leg} />
      {folks.map((f) => (
        <div key={f.x} className="contents">
          <Shadow x={f.x - 12} y={f.y - 8} w={24} d={18} strength={0.4} />
          <Cylinder x={f.x - 3.5} y={f.y} r={3} h={13} side="#1e293b" top="#1e293b" />
          <Cylinder x={f.x + 3.5} y={f.y} r={3} h={13} side="#1e293b" top="#1e293b" />
          <Cylinder x={f.x} y={f.y} z={12} r={8.5} h={17} side={f.dark} top={f.shirt} />
          <Billboard x={f.x} y={f.y} z={28} w={16} h={17}>
            <div
              className="size-full rounded-full"
              style={{
                background: `radial-gradient(circle at 65% 40%, rgba(255,255,255,.35), transparent 40%), linear-gradient(to bottom, ${f.hair} 0 32%, ${f.skin} 32%)`,
              }}
            />
          </Billboard>
        </div>
      ))}
      <Billboard x={66} y={50} z={56} w={30} h={20} className="erp-bob pointer-events-none">
        <div className="relative grid size-full place-items-center rounded-lg bg-white text-[10px] text-rose-500 shadow-md">
          ♥♥♥
          <span className="absolute -bottom-1 left-3 size-2 rotate-45 bg-white" />
        </div>
      </Billboard>
    </>
  );
}

/** Suppliers: factory with saw-tooth roof, office block and striped chimneys. */
function Factory() {
  const cladding = "repeating-linear-gradient(90deg,#64748b 0 3px,#566377 3px 6px)";
  const claddingX = "repeating-linear-gradient(0deg,#94a3b8 0 3px,#8392a8 3px 6px)";
  const stripes = (i: number) => (Math.floor(i / 7) % 2 ? "#ef4444" : "#f1f5f9");
  const chimneys = [
    { x: 26, y: 30, h: 62, r: 6, delay: 0 },
    { x: 42, y: 28, h: 52, r: 5, delay: -1.5 },
  ];
  return (
    <>
      <Shadow x={12} y={20} w={98} d={82} />
      {chimneys.map((c) => (
        <div key={c.x} className="contents">
          <Cylinder x={c.x} y={c.y} r={c.r} h={c.h} side="#f1f5f9" ring={stripes} top="#334155" />
          {[0, 1, 2].map((i) => (
            <Billboard key={i} x={c.x} y={c.y} z={c.h + 2} w={20} h={20} className="erp-smoke pointer-events-none">
              <div className="size-full rounded-full bg-slate-200/90 blur-[1px]" style={{ animationDelay: `${c.delay - i}s` }} />
            </Billboard>
          ))}
        </div>
      ))}
      <Box x={14} y={44} w={76} d={54} h={28} top="#94a3b8" sideX={claddingX} sideY={cladding} />
      {[0, 1, 2].map((i) => (
        <div key={i} className="contents">
          <Box
            x={14 + i * 25}
            y={44}
            z={28}
            w={19}
            d={54}
            h={9}
            top="linear-gradient(90deg,#cbd5e1,#94a3b8)"
            sideX="#64748b"
            sideY="#475569"
          />
          <Panel axis="x" x={33.3 + i * 25} y={44} z={28} w={54} h={9} style={{ background: glass }} />
        </div>
      ))}
      <Box x={90} y={30} w={20} d={40} h={44} top="#475569" sideX="linear-gradient(90deg,#e2e8f0,#cbd5e1)" sideY="#94a3b8" />
      {[10, 22, 34].map((z) => (
        <Panel
          key={z}
          axis="x"
          x={110.4}
          y={33}
          z={z}
          w={34}
          h={7}
          style={{ background: `repeating-linear-gradient(90deg,transparent 0 2px,#475569 2px 3px), ${glass}` }}
        />
      ))}
      <Panel
        axis="y"
        x={52}
        y={98.4}
        w={24}
        h={20}
        style={{
          background:
            "linear-gradient(to top,#facc15 0 3px,#1e293b 3px 4px,transparent 4px), repeating-linear-gradient(0deg,#cbd5e1 0 2px,#94a3b8 2px 3px)",
        }}
      />
      {[18, 34].map((x) => (
        <Panel key={x} axis="y" x={x} y={98.4} z={12} w={12} h={9} className="rounded-sm bg-amber-200 shadow-[0_0_6px_#fde68a]" />
      ))}
      <Box x={86} y={100} w={14} d={12} h={4} top="repeating-linear-gradient(90deg,#d6a35c 0 3px,#a16207 3px 4px)" sideX="#a16207" sideY="#854d0e" flat />
      <Box x={87} y={101} w={12} d={10} h={10} z={4} {...carton} />
    </>
  );
}

/** Products: labelled cartons on a wooden pallet. */
function Parcels() {
  const tape = "linear-gradient(90deg,#e8b974 44%,#c9a063 44% 56%,#e8b974 56%)";
  const barcode =
    "repeating-linear-gradient(90deg,#0f172a 0 1px,transparent 1px 2px,#0f172a 2px 4px,transparent 4px 5px)";
  const boxes = [
    { x: 18, y: 22, z: 6, w: 40, d: 38, h: 30 },
    { x: 62, y: 22, z: 6, w: 40, d: 38, h: 30 },
    { x: 18, y: 64, z: 6, w: 40, d: 38, h: 30 },
    { x: 62, y: 64, z: 6, w: 40, d: 38, h: 30 },
    { x: 30, y: 34, z: 36, w: 36, d: 34, h: 26 },
  ];
  return (
    <>
      <Shadow x={12} y={16} w={96} d={92} />
      {[16, 56, 96].map((y) => (
        <Box key={y} x={14} y={y} w={92} d={8} h={3} top="#a16207" sideX="#854d0e" sideY="#713f12" flat />
      ))}
      <Box
        x={14}
        y={16}
        w={92}
        d={88}
        h={3}
        z={3}
        top="repeating-linear-gradient(90deg,#d6a35c 0 14px,#a16207 14px 16px)"
        sideX="#a16207"
        sideY="#854d0e"
        flat
      />
      {boxes.map((b, i) => (
        <div key={i} className="contents">
          <Box {...b} {...carton} top={tape} />
          <Panel axis="y" x={b.x + 6} y={b.y + b.d + 0.4} z={b.z + 8} w={16} h={11} className="bg-white p-0.5">
            <div className="h-1/2 w-full" style={{ background: barcode }} />
          </Panel>
        </div>
      ))}
    </>
  );
}

/** Finance: coin stacks, banknote bundles and gold bars. */
function Money() {
  const COIN = 6;
  const stacks = [
    { x: 34, y: 40, n: 6 },
    { x: 66, y: 42, n: 4 },
    { x: 44, y: 76, n: 3 },
  ];
  const gold = {
    top: "linear-gradient(135deg,#fef08a,#facc15 50%,#eab308)",
    sideX: "linear-gradient(90deg,#facc15,#fde047)",
    sideY: "linear-gradient(#ca8a04,#a16207)",
  };
  const notes = (base: string, light: string) => ({
    top: `linear-gradient(90deg,${base} 0 42%,#f8fafc 42% 58%,${base} 58%)`,
    sideX: `repeating-linear-gradient(0deg,${light} 0 1px,${base} 1px 2px)`,
    sideY: `repeating-linear-gradient(90deg,${base} 0 1px,${light} 1px 2px)`,
  });
  return (
    <>
      <Shadow x={14} y={16} w={96} d={90} />
      {stacks.map((s) => (
        <Cylinder
          key={s.x}
          x={s.x}
          y={s.y}
          r={15}
          h={s.n * COIN}
          side="#eab308"
          ring={(i) => (i % COIN === 0 ? "#854d0e" : i % 2 ? "#ca8a04" : undefined)}
          top="radial-gradient(circle at 60% 35%,#fef9c3,#fde047 35%,#facc15 55%,#eab308 62%,#ca8a04 64%,#facc15 70%)"
        >
          <span className="text-xs font-black text-amber-700/80">$</span>
        </Cylinder>
      ))}
      <Box x={70} y={66} w={38} d={22} h={8} {...notes("#15803d", "#bbf7d0")} />
      <Box x={72} y={68} w={36} d={20} h={7} z={8} {...notes("#16a34a", "#dcfce7")} />
      <Box x={78} y={18} w={24} d={11} h={7} {...gold} />
      <Box x={78} y={31} w={24} d={11} h={7} {...gold} />
      <Box x={80} y={24} w={20} d={11} h={7} z={7} {...gold} />
    </>
  );
}

/** Analytics: glass dashboard with bar chart, pie chart and a holographic trend line. */
function Analytics() {
  const heights = [16, 28, 22, 40, 56];
  const grid =
    "repeating-linear-gradient(0deg,rgba(148,163,184,.25) 0 1px,transparent 1px 12px), repeating-linear-gradient(90deg,rgba(148,163,184,.25) 0 1px,transparent 1px 12px), #0f172a";
  return (
    <>
      <Shadow x={8} y={12} w={104} d={96} />
      <Box x={10} y={14} w={100} d={92} h={4} top={grid} sideX="#334155" sideY="#1e293b" />
      <Panel
        axis="y"
        x={14}
        y={30}
        z={4}
        w={92}
        h={64}
        className="rounded-md border border-cyan-300/60"
        style={{ background: "linear-gradient(to top, rgba(34,211,238,.28), rgba(34,211,238,.04))" }}
      >
        <svg viewBox="0 0 92 64" className="size-full" aria-hidden="true">
          <polyline points="4,54 20,46 34,50 50,30 64,34 80,14 88,10" fill="none" stroke="#67e8f9" strokeWidth="2.5" strokeLinejoin="round" />
          {[
            [20, 46],
            [50, 30],
            [80, 14],
          ].map(([cx, cy]) => (
            <circle key={cx} cx={cx} cy={cy} r="2.6" fill="#ecfeff" />
          ))}
        </svg>
      </Panel>
      {heights.map((h, i) => (
        <Box
          key={i}
          x={18 + i * 17}
          y={52}
          z={4}
          w={12}
          d={12}
          h={h}
          top="linear-gradient(135deg,#fecdd3,#fb7185)"
          sideX="linear-gradient(90deg,#f43f5e,#fb7185)"
          sideY="linear-gradient(#e11d48,#9f1239)"
        />
      ))}
      <Cylinder
        x={88}
        y={88}
        z={4}
        r={13}
        h={5}
        side="#334155"
        top="conic-gradient(#fb7185 0 38%,#fbbf24 38% 64%,#38bdf8 64% 86%,#34d399 86%)"
      />
    </>
  );
}

/** Centre: the ERP core that every module feeds. */
function Core() {
  const beam = "linear-gradient(to top, rgba(129,140,248,.55), rgba(129,140,248,0))";
  return (
    <>
      <Shadow x={18} y={18} w={84} d={84} strength={0.3} />
      <Cylinder x={60} y={60} r={38} h={5} side="#4338ca" top="radial-gradient(circle,#c7d2fe,#818cf8 60%,#6366f1)" />
      <Cylinder x={60} y={60} z={5} r={24} h={8} side="#3730a3" top="radial-gradient(circle,#e0e7ff,#a5b4fc)" />
      <div className="absolute inset-[14px] transform-3d" style={{ transform: "translateZ(14px)" }}>
        <div className="erp-spin size-full rounded-full border-2 border-dashed border-indigo-400" />
      </div>
      <Panel axis="y" x={38} y={60} z={13} w={44} h={70} className="pointer-events-none" style={{ background: beam }} />
      <Panel axis="x" x={60} y={38} z={13} w={44} h={70} className="pointer-events-none" style={{ background: beam }} />
      <Box
        x={42}
        y={42}
        z={36}
        w={36}
        d={36}
        h={36}
        className="erp-float"
        top="linear-gradient(135deg,#e0e7ff,#a5b4fc)"
        sideX="linear-gradient(135deg,#a5b4fc,#6366f1)"
        sideY="linear-gradient(#6366f1,#4338ca)"
      >
        <span className="text-[11px] font-black tracking-wider text-indigo-700">ERP</span>
      </Box>
    </>
  );
}

/** Upright cone/funnel made of discs whose radius changes from r0 (bottom) to r1 (top). */
function Cone({
  x,
  y,
  z = 0,
  r0,
  r1,
  h,
  side,
  top,
  children,
}: {
  x: number;
  y: number;
  z?: number;
  r0: number;
  r1: number;
  h: number;
  side: string;
  top: string;
  children?: ReactNode;
}) {
  const n = Math.max(2, Math.round(h));
  const R = Math.max(r0, r1);
  return (
    <div className="absolute transform-3d" style={{ left: x - R, top: y - R, width: R * 2, height: R * 2, transform: `translateZ(${z}px)` }}>
      {Array.from({ length: n + 1 }, (_, i) => {
        const r = r0 + ((r1 - r0) * i) / n;
        const last = i === n;
        return (
          <div
            key={i}
            className={`absolute rounded-full ${last ? "grid place-items-center" : ""}`}
            style={{
              left: R - r,
              top: R - r,
              width: r * 2,
              height: r * 2,
              background: last ? top : `linear-gradient(45deg, rgba(15,23,42,.35), rgba(15,23,42,0) 45%, rgba(255,255,255,.25)), ${side}`,
              transform: `translateZ(${(i * h) / n}px)`,
            }}
          >
            {last && children}
          </div>
        );
      })}
    </div>
  );
}

function GearSvg({ color, className = "" }: { color: string; className?: string }) {
  return (
    <svg viewBox="-50 -50 100 100" className={className} aria-hidden="true">
      {Array.from({ length: 10 }, (_, i) => (
        <rect key={i} x={-7} y={-48} width={14} height={18} rx={2} fill={color} transform={`rotate(${i * 36})`} />
      ))}
      <circle r={36} fill={color} />
      <circle r={14} fill="#e2e8f0" />
    </svg>
  );
}

function Person({ x, y, z = 0, shirt, dark, skin, hair }: { x: number; y: number; z?: number; shirt: string; dark: string; skin: string; hair: string }) {
  return (
    <>
      <Shadow x={x - 12} y={y - 8} w={24} d={18} strength={0.35} />
      <Cylinder x={x - 3.5} y={y} z={z} r={3} h={13} side="#1e293b" top="#1e293b" />
      <Cylinder x={x + 3.5} y={y} z={z} r={3} h={13} side="#1e293b" top="#1e293b" />
      <Cylinder x={x} y={y} z={z + 12} r={8.5} h={17} side={dark} top={shirt} />
      <Billboard x={x} y={y} z={z + 28} w={16} h={17}>
        <div
          className="size-full rounded-full"
          style={{ background: `radial-gradient(circle at 65% 40%, rgba(255,255,255,.35), transparent 40%), linear-gradient(to bottom, ${hair} 0 32%, ${skin} 32%)` }}
        />
      </Billboard>
    </>
  );
}

/** CRM: sales funnel with leads dropping in, plus a target board. */
function Funnel() {
  const leads = ["#38bdf8", "#a78bfa", "#f472b6", "#34d399"];
  return (
    <>
      <Shadow x={18} y={22} w={70} d={70} />
      <Cylinder x={52} y={58} r={6} h={14} side="#0f766e" top="#115e59" />
      <Cone x={52} y={58} z={14} r0={7} r1={30} h={34} side="linear-gradient(90deg,#14b8a6,#5eead4)" top="radial-gradient(circle,#042f2e 0 55%,#2dd4bf 58%,#99f6e4 66%,#14b8a6 70%)" />
      {leads.map((c, i) => (
        <Ball key={c} x={44 + (i % 2) * 14} y={52 + Math.floor(i / 2) * 10} z={54 + i * 8} size={10} color={c} className="erp-bob" />
      ))}
      <Ball x={52} y={58} z={-1} size={10} color="#fbbf24" className="erp-bob" />
      {/* target board on a stand */}
      <Box x={92} y={70} w={3} d={3} h={30} top="#64748b" sideX="#94a3b8" sideY="#475569" flat />
      <Panel axis="y" x={82} y={74} z={20} w={26} h={26}>
        <div className="size-full rounded-full shadow" style={{ background: "radial-gradient(circle,#dc2626 0 18%,#fff 19% 36%,#dc2626 37% 54%,#fff 55% 72%,#dc2626 73%)" }} />
      </Panel>
      {/* pipeline stage blocks */}
      {["#bae6fd", "#93c5fd", "#a5b4fc", "#6ee7b7"].map((c, i) => (
        <Box key={c} x={14 + i * 18} y={96} w={14} d={12} h={4 + i * 5} top={c} sideX={c} sideY="#64748b" />
      ))}
    </>
  );
}

/** HR & Payroll: office desk with computer, staff member, filing cabinet and ID badge. */
function Office() {
  const wood = { top: "linear-gradient(90deg,#d6a35c,#b7843f)", sideX: "#a16207", sideY: "#854d0e" };
  const leg = { top: "#334155", sideX: "#475569", sideY: "#1e293b", flat: true };
  return (
    <>
      <Shadow x={16} y={26} w={84} d={60} />
      {/* desk */}
      {[
        [20, 32],
        [72, 32],
        [20, 54],
        [72, 54],
      ].map(([x, y]) => (
        <Box key={`${x}-${y}`} x={x} y={y} w={3} d={3} h={20} {...leg} />
      ))}
      <Box x={18} y={30} w={60} d={30} h={3} z={20} {...wood} />
      {/* monitor, keyboard, mug */}
      <Box x={44} y={38} w={8} d={6} h={6} z={23} top="#1e293b" sideX="#334155" sideY="#0f172a" flat />
      <Panel axis="y" x={34} y={42} z={27} w={28} h={18} className="rounded-sm border-2 border-slate-800" style={{ background: "linear-gradient(160deg,#c7d2fe,#6366f1)" }}>
        <div className="m-1 h-1 w-3/4 rounded bg-white/70" />
        <div className="m-1 h-1 w-1/2 rounded bg-white/50" />
      </Panel>
      <Box x={36} y={48} w={24} d={7} h={1.5} z={23} top="#e2e8f0" sideX="#cbd5e1" sideY="#94a3b8" flat />
      <Cylinder x={68} y={44} z={23} r={3} h={6} side="#f43f5e" top="#7f1d1d" />
      {/* chair */}
      <Cylinder x={48} y={70} r={6} h={2} side="#1e293b" top="#334155" />
      <Cylinder x={48} y={70} z={2} r={1.5} h={10} side="#475569" top="#475569" />
      <Cylinder x={48} y={70} z={12} r={9} h={3} side="#3730a3" top="#4f46e5" />
      <Panel axis="y" x={39} y={80} z={14} w={18} h={16} className="rounded-t-md" style={{ background: "linear-gradient(#4f46e5,#3730a3)" }} />
      {/* staff member + cabinet */}
      <Person x={92} y={84} shirt="#0ea5e9" dark="#0369a1" skin="#f1c27d" hair="#1f2937" />
      <Box x={92} y={22} w={18} d={22} h={38} top="#cbd5e1" sideX="linear-gradient(90deg,#e2e8f0,#cbd5e1)" sideY="repeating-linear-gradient(0deg,#94a3b8 0 11px,#64748b 11px 12px)" />
      <Box x={14} y={92} w={10} d={10} h={7} top="#9a3412" sideX="#c2410c" sideY="#9a3412" />
      <Ball x={19} y={97} z={6} size={16} color="#16a34a" />
      <Billboard x={30} y={22} z={52} w={26} h={30} className="erp-bob pointer-events-none">
        <div className="flex size-full flex-col items-center rounded-md bg-white p-1 shadow-md ring-1 ring-slate-200">
          <div className="h-1 w-3 rounded bg-slate-300" />
          <div className="mt-1 size-3 rounded-full bg-sky-400" />
          <div className="mt-1 h-0.5 w-4/5 rounded bg-slate-400" />
          <div className="mt-0.5 h-0.5 w-3/5 rounded bg-slate-300" />
        </div>
      </Billboard>
    </>
  );
}

/** Manufacturing: conveyor line, robot arm and a spinning gear. */
function Plant() {
  const orange = { top: "linear-gradient(135deg,#fdba74,#f97316)", sideX: "linear-gradient(90deg,#fb923c,#f97316)", sideY: "#c2410c" };
  return (
    <>
      <Shadow x={8} y={44} w={104} d={30} />
      {/* hazard floor markings */}
      <div className="absolute" style={{ left: 8, top: 40, width: 104, height: 38, transform: "translateZ(0.3px)", border: "3px solid transparent", borderImage: "repeating-linear-gradient(45deg,#facc15 0 6px,#1e293b 6px 12px) 3" }} />
      {/* conveyor */}
      <Box x={10} y={48} w={100} d={20} h={12} top="repeating-linear-gradient(90deg,#475569 0 4px,#334155 4px 6px)" sideX="#64748b" sideY="linear-gradient(#94a3b8,#64748b)" />
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          className="erp-belt absolute transform-3d"
          style={{ left: 12, top: 51, animationDelay: `${-i * 2}s`, "--road": "82px" } as CSSProperties}
        >
          <Box x={0} y={0} z={12} w={14} d={14} h={11} {...carton} />
        </div>
      ))}
      {/* robot arm */}
      <Cylinder x={62} y={28} r={10} h={6} side="#334155" top="#1e293b" />
      <Cylinder x={62} y={28} z={6} r={5} h={30} side="#f97316" top="#fdba74" />
      <Box x={58} y={24} z={34} w={8} d={36} h={6} {...orange} />
      <Box x={59} y={54} z={24} w={6} d={6} h={10} top="#475569" sideX="#64748b" sideY="#334155" />
      {/* control cabinet + gear */}
      <Box x={14} y={84} w={22} d={14} h={26} top="#cbd5e1" sideX="#e2e8f0" sideY="#94a3b8" />
      <Panel axis="y" x={17} y={98.4} z={12} w={16} h={10} className="rounded-sm bg-slate-800 p-0.5">
        <div className="flex gap-0.5">
          <span className="erp-blink size-1.5 rounded-full bg-emerald-400" />
          <span className="size-1.5 rounded-full bg-amber-400" />
          <span className="erp-blink size-1.5 rounded-full bg-red-500" style={{ animationDelay: "-0.6s" }} />
        </div>
      </Panel>
      <Panel axis="y" x={74} y={96} z={8} w={34} h={34}>
        <GearSvg color="#64748b" className="erp-spin size-full drop-shadow" />
      </Panel>
    </>
  );
}

/** Warehouse: pallet racking loaded with cartons, and a forklift. */
function Racking() {
  const upright = { top: "#1d4ed8", sideX: "#3b82f6", sideY: "#1e40af", flat: true };
  const beam = { top: "#f97316", sideX: "#fb923c", sideY: "#c2410c", flat: true };
  return (
    <>
      <Shadow x={10} y={14} w={100} d={92} />
      {[12, 56, 100].flatMap((x) =>
        [14, 38].map((y) => <Box key={`${x}-${y}`} x={x} y={y} w={3} d={3} h={64} {...upright} />),
      )}
      {[16, 38, 60].map((z) => (
        <div key={z} className="contents">
          <Box x={12} y={14} w={91} d={3} h={3} z={z} {...beam} />
          <Box x={12} y={38} w={91} d={3} h={3} z={z} {...beam} />
          <Box x={12} y={14} w={91} d={27} h={1} z={z + 3} top="repeating-linear-gradient(90deg,#94a3b8 0 2px,transparent 2px 6px)" sideX="#64748b" sideY="#475569" flat />
        </div>
      ))}
      {[
        [16, 0],
        [36, 0],
        [62, 0],
        [80, 0],
        [18, 19],
        [60, 19],
        [82, 19],
        [16, 41],
        [38, 41],
        [64, 41],
      ].map(([x, z]) => (
        <Box key={`${x}-${z}`} x={x} y={18} z={z + (z ? 4 : 0)} w={16} d={18} h={14} {...carton} />
      ))}
      {/* forklift */}
      <Shadow x={34} y={64} w={70} d={34} />
      <Box x={44} y={68} w={34} d={24} h={14} z={4} top="linear-gradient(135deg,#fde047,#eab308)" sideX="linear-gradient(90deg,#facc15,#fde047)" sideY="#ca8a04" />
      <Box x={44} y={70} w={10} d={20} h={10} z={18} top="#334155" sideX="#475569" sideY="#1e293b" />
      {[
        [56, 69],
        [74, 69],
        [56, 89],
        [74, 89],
      ].map(([x, y]) => (
        <Box key={`${x}-${y}`} x={x} y={y} w={2} d={2} h={22} z={18} top="#1e293b" sideX="#334155" sideY="#0f172a" flat />
      ))}
      <Box x={54} y={67} w={24} d={26} h={2} z={40} top="#1e293b" sideX="#334155" sideY="#0f172a" flat />
      <Box x={78} y={70} w={3} d={20} h={34} top="#1e293b" sideX="#475569" sideY="#1e293b" flat />
      <Box x={81} y={72} w={22} d={4} h={2} z={4} top="#64748b" sideX="#94a3b8" sideY="#475569" flat />
      <Box x={81} y={84} w={22} d={4} h={2} z={4} top="#64748b" sideX="#94a3b8" sideY="#475569" flat />
      <Box x={83} y={70} w={18} d={20} h={12} z={6} {...carton} />
      {[50, 70].map((cx) => (
        <Panel
          key={cx}
          axis="y"
          x={cx - 6}
          y={92.5}
          z={0}
          w={12}
          h={12}
          className="rounded-full"
          style={{ background: "radial-gradient(circle,#cbd5e1 0 25%,#0f172a 28%)" }}
        />
      ))}
    </>
  );
}

/** Projects: tower crane lifting a beam onto a building under construction. */
function Construction() {
  const concrete = { top: "#e2e8f0", sideX: "#cbd5e1", sideY: "#94a3b8" };
  const lattice = "repeating-linear-gradient(45deg,#facc15 0 2px,transparent 2px 7px), repeating-linear-gradient(-45deg,#facc15 0 2px,transparent 2px 7px), rgba(250,204,21,.25)";
  return (
    <>
      <Shadow x={48} y={44} w={62} d={56} />
      {/* building frame */}
      <Box x={52} y={50} w={54} d={46} h={4} {...concrete} />
      {[52, 78, 102].flatMap((x) => [50, 92].map((y) => <Box key={`${x}-${y}`} x={x} y={y} w={4} d={4} h={22} z={4} {...concrete} flat />))}
      <Box x={52} y={50} w={54} d={46} h={3} z={26} {...concrete} />
      {[52, 102].flatMap((x) => [50, 92].map((y) => <Box key={`u${x}-${y}`} x={x} y={y} w={4} d={4} h={14} z={29} {...concrete} flat />))}
      <Box x={60} y={58} w={20} d={14} h={8} z={4} top="#d6d3d1" sideX="#a8a29e" sideY="#78716c" />
      {/* crane */}
      <Box x={22} y={26} w={14} d={14} h={4} top="#475569" sideX="#64748b" sideY="#334155" />
      <Box x={25} y={29} w={8} d={8} h={66} z={4} top="#eab308" sideX={lattice} sideY={lattice} flat />
      <Box x={20} y={30} w={72} d={6} h={5} z={70} top="#facc15" sideX={lattice} sideY={lattice} flat />
      <Box x={8} y={28} w={14} d={10} h={8} z={66} top="#64748b" sideX="#94a3b8" sideY="#475569" />
      <Box x={26} y={30} w={7} d={6} h={8} z={75} top="#1e293b" sideX="#334155" sideY="#0f172a" flat />
      <Panel axis="x" x={84} y={32} z={44} w={1} h={26} className="bg-slate-800" />
      <Box x={72} y={28} w={24} d={6} h={4} z={40} top="#ef4444" sideX="#f87171" sideY="#b91c1c" />
      {/* cones */}
      {[
        [14, 70],
        [14, 92],
        [34, 100],
      ].map(([x, y]) => (
        <Cone key={`${x}-${y}`} x={x} y={y} r0={5} r1={1} h={12} side="repeating-linear-gradient(0deg,#f97316 0 3px,#fff 3px 5px)" top="#f97316" />
      ))}
    </>
  );
}

/** Settings & Users: server racks with blinking lights and a big turning gear. */
function ServerRoom() {
  const rack = { top: "#1e293b", sideX: "linear-gradient(90deg,#334155,#475569)", sideY: "#0f172a" };
  return (
    <>
      <Shadow x={10} y={44} w={100} d={56} />
      <Panel axis="y" x={14} y={40} z={0} w={60} h={60}>
        <GearSvg color="#6366f1" className="erp-spin size-full drop-shadow-lg" />
      </Panel>
      <Panel axis="y" x={66} y={36} z={0} w={34} h={34}>
        <GearSvg color="#a5b4fc" className="erp-spin-rev size-full" />
      </Panel>
      {[18, 46].map((x) => (
        <div key={x} className="contents">
          <Box x={x} y={56} w={22} d={34} h={52} {...rack} />
          {[8, 16, 24, 32, 40].map((z, i) => (
            <Panel key={z} axis="y" x={x + 2} y={90.4} z={z} w={18} h={5} className="flex items-center gap-0.5 rounded-[1px] bg-slate-700 px-0.5">
              <span className="erp-blink size-1 rounded-full bg-emerald-400" style={{ animationDelay: `${-(i * 0.37 + x * 0.01)}s` }} />
              <span className="erp-blink size-1 rounded-full bg-sky-400" style={{ animationDelay: `${-(i * 0.61)}s` }} />
              <span className="ml-auto h-0.5 w-2 bg-slate-500" />
            </Panel>
          ))}
        </div>
      ))}
      <Person x={92} y={84} shirt="#6366f1" dark="#4338ca" skin="#e0ac69" hair="#111827" />
      <Billboard x={94} y={84} z={46} w={22} h={22} className="erp-bob pointer-events-none">
        <div className="grid size-full place-items-center rounded-full bg-white text-[11px] shadow-md">🔒</div>
      </Billboard>
    </>
  );
}

/** Decorative park with a fountain (not a module). */
function Park() {
  return (
    <>
      <div className="absolute inset-2 rounded-md" style={{ background: "radial-gradient(circle at 50% 50%,#86efac,#4ade80)", transform: "translateZ(0.3px)" }} />
      <Cylinder x={60} y={60} r={28} h={7} side="#a8a29e" top="radial-gradient(circle,#7dd3fc 0 70%,#d6d3d1 72%)" />
      <Cylinder x={60} y={60} z={7} r={5} h={14} side="#d6d3d1" top="#e7e5e4" />
      <Cylinder x={60} y={60} z={21} r={12} h={3} side="#a8a29e" top="radial-gradient(circle,#bae6fd 0 70%,#d6d3d1 72%)" />
      {[0, 1, 2, 3].map((i) => (
        <Ball key={i} x={60 + Math.cos(i * 1.57) * 7} y={60 + Math.sin(i * 1.57) * 7} z={26 + (i % 2) * 6} size={7} color="#7dd3fc" className="erp-bob" />
      ))}
      <Box x={20} y={96} w={26} d={8} h={3} z={7} top="repeating-linear-gradient(90deg,#a16207 0 3px,#854d0e 3px 4px)" sideX="#854d0e" sideY="#713f12" flat />
      <Box x={22} y={98} w={3} d={4} h={7} top="#334155" sideX="#475569" sideY="#1e293b" flat />
      <Box x={41} y={98} w={3} d={4} h={7} top="#334155" sideX="#475569" sideY="#1e293b" flat />
      {[
        [16, 20, "#f472b6"],
        [24, 16, "#facc15"],
        [100, 22, "#f472b6"],
        [104, 30, "#a78bfa"],
        [98, 98, "#facc15"],
      ].map(([x, y, c]) => (
        <Ball key={`${x}-${y}`} x={x as number} y={y as number} z={0} size={8} color={c as string} />
      ))}
      <Cylinder x={100} y={96} r={2} h={8} side="#78350f" top="#713f12" />
      <Ball x={100} y={96} z={6} size={20} color="#16a34a" />
    </>
  );
}

/* ======================= styles ======================= */

// Shipped with the component (React hoists and de-duplicates it) so the scene doesn't depend on global CSS.
const SCENE_CSS = `
@keyframes erp-float {
  0%, 100% { translate: 0 0 0; }
  50% { translate: 0 0 10px; }
}
@keyframes erp-bob {
  0%, 100% { translate: 0 0; }
  50% { translate: 0 -5px; }
}
@keyframes erp-smoke {
  0% { translate: 0 0; scale: 0.5; opacity: 0; }
  30% { opacity: 1; }
  100% { translate: 6px -36px; scale: 1.4; opacity: 0; }
}
@keyframes erp-spin {
  to { rotate: 360deg; }
}
@keyframes erp-drive-x {
  from { translate: 0 0 0; }
  to { translate: var(--road) 0 0; }
}
@keyframes erp-drive-y {
  from { translate: 0 0 0; }
  to { translate: 0 var(--road) 0; }
}
@keyframes erp-belt {
  0% { translate: 0 0 0; opacity: 0; }
  10%, 85% { opacity: 1; }
  100% { translate: var(--road) 0 0; opacity: 0; }
}
@keyframes erp-blink {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.2; }
}
.erp-float { animation: erp-float 4s ease-in-out infinite; }
.erp-bob { animation: erp-bob 3s ease-in-out infinite; }
.erp-smoke > div { animation: erp-smoke 3s ease-out infinite; }
.erp-spin { animation: erp-spin 14s linear infinite; }
.erp-spin-rev { animation: erp-spin 9s linear infinite reverse; }
.erp-drive-x { animation: erp-drive-x 9s linear infinite; }
.erp-drive-y { animation: erp-drive-y 9s linear infinite; }
.erp-belt { animation: erp-belt 6s linear infinite; }
.erp-blink { animation: erp-blink 1.2s ease-in-out infinite; }

.erp-tile {
  transform: translateZ(var(--z));
  transition: transform 0.25s ease;
}
a.erp-tile { cursor: pointer; }
a.erp-tile:hover,
a.erp-tile:focus-visible {
  transform: translateZ(calc(var(--z) + 10px));
}

@media (prefers-reduced-motion: reduce) {
  .erp-float, .erp-bob, .erp-smoke > div, .erp-spin, .erp-spin-rev, .erp-drive-x, .erp-drive-y, .erp-belt, .erp-blink { animation: none; }
  .erp-tile { transition: none; }
}
`;

/* ======================= layout ======================= */

const T = 120; // tile size
const GAP = 20; // road width between tiles
const M = 35; // margin from platform edge to the first tile
const N = 4; // tiles per side
const SIZE = M * 2 + T * N + GAP * (N - 1); // 610
const PLATFORM_H = 18;
const TILE_H = 6;

type Module = {
  col: number;
  row: number;
  label: string;
  action?: string;
  href?: string; // tiles without a link are decoration
  labelZ: number;
  tint: { top: string; sideX: string; sideY: string };
  Obj: () => ReactNode;
};

const tint = (top: string, sideX: string, sideY: string) => ({ top, sideX, sideY });

const MODULES: Module[] = [
  { col: 0, row: 0, label: "Sales", action: "New sales order", href: "/sales-orders/new", labelZ: 64, tint: tint("#e0e7ff", "#c7d2fe", "#a5b4fc"), Obj: Truck },
  { col: 1, row: 0, label: "CRM", action: "New lead", href: "/crm/leads/new", labelZ: 84, tint: tint("#ccfbf1", "#99f6e4", "#5eead4"), Obj: Funnel },
  { col: 2, row: 0, label: "Customers", action: "Add customer", href: "/customers/new", labelZ: 78, tint: tint("#fce7f3", "#fbcfe8", "#f9a8d4"), Obj: People },
  { col: 3, row: 0, label: "Purchasing", action: "New purchase order", href: "/purchase-orders/new", labelZ: 60, tint: tint("#d1fae5", "#a7f3d0", "#6ee7b7"), Obj: Basket },
  { col: 0, row: 1, label: "Products", action: "Add product", href: "/products/new", labelZ: 68, tint: tint("#ede9fe", "#ddd6fe", "#c4b5fd"), Obj: Parcels },
  { col: 1, row: 1, label: "ERP Core", action: "Open dashboard", href: "/dashboard", labelZ: 90, tint: tint("#eef2ff", "#e0e7ff", "#c7d2fe"), Obj: Core },
  { col: 2, row: 1, label: "Reports", action: "Open reports", href: "/reports", labelZ: 74, tint: tint("#ffe4e6", "#fecdd3", "#fda4af"), Obj: Analytics },
  { col: 3, row: 1, label: "Suppliers", action: "Add supplier", href: "/suppliers/new", labelZ: 74, tint: tint("#f1f5f9", "#e2e8f0", "#cbd5e1"), Obj: Factory },
  { col: 0, row: 2, label: "Inventory", action: "Adjust stock", href: "/inventory", labelZ: 68, tint: tint("#e0f2fe", "#bae6fd", "#7dd3fc"), Obj: Store },
  { col: 1, row: 2, label: "Warehouse", action: "Transfer stock", href: "/warehouse", labelZ: 76, tint: tint("#dbeafe", "#bfdbfe", "#93c5fd"), Obj: Racking },
  { col: 2, row: 2, label: "Finance", action: "New invoice", href: "/finance/invoices/new", labelZ: 48, tint: tint("#fef9c3", "#fef08a", "#fde047"), Obj: Money },
  { col: 3, row: 2, label: "Manufacturing", action: "New work order", href: "/manufacturing/work-orders/new", labelZ: 62, tint: tint("#ffedd5", "#fed7aa", "#fdba74"), Obj: Plant },
  { col: 0, row: 3, label: "Settings", action: "Company & users", href: "/settings", labelZ: 72, tint: tint("#e0e7ff", "#c7d2fe", "#a5b4fc"), Obj: ServerRoom },
  { col: 1, row: 3, label: "Projects", action: "New project", href: "/projects/new", labelZ: 84, tint: tint("#fef3c7", "#fde68a", "#fcd34d"), Obj: Construction },
  { col: 2, row: 3, label: "HR & Payroll", action: "Add employee", href: "/hr/employees/new", labelZ: 66, tint: tint("#e0f2fe", "#bae6fd", "#7dd3fc"), Obj: Office },
  { col: 3, row: 3, label: "Park", labelZ: 0, tint: tint("#bbf7d0", "#86efac", "#4ade80"), Obj: Park },
];

function Tile({ col, row, tint, label, action, href, labelZ, Obj }: Module) {
  const style = { left: M + col * (T + GAP), top: M + row * (T + GAP), width: T, height: T, "--z": `${PLATFORM_H}px` } as CSSProperties;
  const body = (
    <>
      <Box x={0} y={0} w={T} d={T} h={TILE_H} {...tint}>
        {href && <div className="size-full rounded-[2px] ring-4 ring-indigo-500/0 transition ring-inset group-hover:ring-indigo-500/80 group-focus-visible:ring-indigo-500/80" />}
      </Box>
      <div className="absolute inset-0 transform-3d" style={{ transform: `translateZ(${TILE_H}px)` }}>
        <Obj />
      </div>
    </>
  );
  if (!href) {
    return (
      <div className="erp-tile pointer-events-none absolute transform-3d" style={style} aria-hidden="true">
        {body}
      </div>
    );
  }
  return (
    <Link href={href} aria-label={`${label}: ${action}`} className="erp-tile group absolute transform-3d outline-none" style={style}>
      {body}
      <Billboard x={T / 2} y={T / 2} z={TILE_H + labelZ} w={200} h={24} className="pointer-events-none">
        {/* Hidden until the module is hovered or focused with the keyboard. */}
        <span className="mx-auto block w-max translate-y-1 rounded-full bg-indigo-600 px-2.5 py-1 text-[10px] leading-none font-semibold tracking-wide whitespace-nowrap text-white uppercase opacity-0 shadow-lg transition duration-200 group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100">
          {label}
          <span className="normal-case"> · {action} →</span>
        </span>
      </Billboard>
    </Link>
  );
}

function Tree({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <>
      <Shadow x={x - 10 * s} y={y - 8 * s} w={20 * s} d={16 * s} strength={0.3} />
      <Cylinder x={x} y={y} r={2.5 * s} h={10 * s} side="#78350f" top="#713f12" />
      <Ball x={x} y={y} z={8 * s} size={22 * s} color="#15803d" />
      <Ball x={x + 1} y={y} z={20 * s} size={15 * s} color="#22c55e" />
    </>
  );
}

function Lamp({ x, y }: { x: number; y: number }) {
  return (
    <>
      <Cylinder x={x} y={y} r={1.5} h={30} side="#334155" top="#1e293b" />
      <Ball x={x} y={y} z={28} size={7} color="#fde047" className="drop-shadow-[0_0_6px_#fde047]" />
    </>
  );
}

/** Centre lines of the roads between tile rows/columns. */
const ROADS = Array.from({ length: N - 1 }, (_, i) => M + T + GAP / 2 + i * (T + GAP));
const ROAD_START = M - 12;
const ROAD_LEN = SIZE - 2 * ROAD_START;

function Roads() {
  const asphalt = "#475569";
  const lane = "repeating-linear-gradient(90deg,#f8fafc 0 8px,transparent 8px 16px)";
  const laneV = "repeating-linear-gradient(0deg,#f8fafc 0 8px,transparent 8px 16px)";
  const colors = ["#818cf8", "#34d399", "#f472b6", "#fbbf24", "#38bdf8", "#fb7185"];
  const packets = ROADS.flatMap((road, i) => [
    { road, dir: "x", delay: `${-i * 2.7}s`, color: colors[i * 2] },
    { road, dir: "y", delay: `${-i * 2.7 - 1.3}s`, color: colors[i * 2 + 1] },
  ]);
  return (
    <div className="pointer-events-none absolute inset-0 transform-3d" style={{ transform: `translateZ(${PLATFORM_H + 0.3}px)` }} aria-hidden="true">
      {ROADS.map((c) => (
        <div key={c} className="contents">
          <div className="absolute grid items-center" style={{ left: ROAD_START, top: c - GAP / 2 + 2, width: ROAD_LEN, height: GAP - 4, background: asphalt }}>
            <div className="h-0.5 w-full" style={{ background: lane }} />
          </div>
          <div className="absolute grid justify-items-center" style={{ top: ROAD_START, left: c - GAP / 2 + 2, height: ROAD_LEN, width: GAP - 4, background: asphalt }}>
            <div className="h-full w-0.5" style={{ background: laneV }} />
          </div>
        </div>
      ))}
      {/* data packets travelling between modules */}
      {packets.map((p, i) => (
        <div
          key={i}
          className={`absolute transform-3d ${p.dir === "x" ? "erp-drive-x" : "erp-drive-y"}`}
          style={{ left: p.dir === "x" ? ROAD_START : p.road, top: p.dir === "x" ? p.road : ROAD_START, animationDelay: p.delay, "--road": `${ROAD_LEN}px` } as CSSProperties}
        >
          <Ball x={0} y={4} z={1} size={9} color={p.color} className="drop-shadow-[0_0_5px_white]" />
        </div>
      ))}
    </div>
  );
}

/** className sets the box the scene is fitted into (its height in particular). */
export function ErpScene({ className = "h-[calc(100svh-3.5rem)] min-h-[320px]" }: { className?: string }) {
  const edge = M / 2;
  const mids = Array.from({ length: N }, (_, i) => M + T / 2 + i * (T + GAP));
  const trees: [number, number, number?][] = [
    [edge, edge, 1.1],
    [SIZE - edge, edge],
    [edge, SIZE - edge],
    [SIZE - edge, SIZE - edge, 1.15],
    ...mids.flatMap((m, i): [number, number, number?][] => [
      [m, edge, 0.8 + (i % 2) * 0.15],
      [edge, m, 0.85],
      [SIZE - edge, m, 0.9],
    ]),
    [mids[0], SIZE - edge, 0.9],
    [mids[2], SIZE - edge, 0.85],
  ];
  const lamps: [number, number][] = ROADS.flatMap((a) => ROADS.map((b): [number, number] => [a - 13, b - 13]));

  return (
    <nav aria-label="ERP modules" className={`relative w-full overflow-x-clip ${className}`}>
      <style href="erp-scene" precedence="default">
        {SCENE_CSS}
      </style>
      <div className="pointer-events-none absolute top-1/2 left-1/2 size-[min(60vmin,90%)] -translate-1/2 rounded-full bg-indigo-400/25 blur-3xl" aria-hidden="true" />
      {/* Scaled to fit the window: the drawn platform is about 940 × 660 px at scale 1. */}
      <FitScale
        contentW={940}
        contentH={660}
        className="absolute top-1/2 left-1/2 scale-[0.42] sm:scale-[0.62] md:scale-[0.78] lg:scale-[0.92] xl:scale-[1.02]"
        style={{ width: SIZE, height: SIZE, marginLeft: -SIZE / 2, marginTop: -SIZE / 2, perspective: 2600 }}
      >
        <div className="relative transform-3d" style={{ width: SIZE, height: SIZE, transform: `rotateX(${TILT}deg) rotateZ(${SPIN}deg)` }}>
          {/* ground shadow and two-tier platform */}
          <div className="pointer-events-none absolute -inset-6 rounded-[40px] bg-slate-900/25 blur-2xl" style={{ transform: "translate(18px, 18px)" }} aria-hidden="true" />
          <Box x={-8} y={-8} w={SIZE + 16} d={SIZE + 16} h={8} top="#cbd5e1" sideX="linear-gradient(90deg,#94a3b8,#cbd5e1)" sideY="linear-gradient(#64748b,#94a3b8)" />
          <Box
            x={0}
            y={0}
            z={8}
            w={SIZE}
            d={SIZE}
            h={PLATFORM_H - 8}
            top="radial-gradient(circle at 70% 30%, #ffffff, #e2e8f0)"
            sideX="linear-gradient(90deg,#e2e8f0,#f8fafc)"
            sideY="linear-gradient(#cbd5e1,#e2e8f0)"
          >
            <div className="size-full bg-[radial-gradient(circle,#cbd5e1_1px,transparent_1px)] bg-[size:14px_14px] opacity-60" />
          </Box>

          <Roads />

          <div className="pointer-events-none absolute inset-0 transform-3d" style={{ transform: `translateZ(${PLATFORM_H}px)` }} aria-hidden="true">
            {trees.map(([x, y, s]) => (
              <Tree key={`${x}-${y}`} x={x} y={y} s={s} />
            ))}
            {lamps.map(([x, y]) => (
              <Lamp key={`${x}-${y}`} x={x} y={y} />
            ))}
          </div>

          {MODULES.map((m) => (
            <Tile key={m.label} {...m} />
          ))}
        </div>
      </FitScale>
    </nav>
  );
}
