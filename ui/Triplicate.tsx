"use client";
import { useEffect, useRef } from "react";
const INK = "#1d2f7a";
const SHEETS = [
  { bg: "#ffffff", title: "Invoice", tag: "Copy 1: sent", due: "Due in 14 days", extra: "" },
  { bg: "#f8e27e", title: "Reminder", tag: "Copy 2: 7 days late", due: "Please confirm a date", extra: "" },
  { bg: "#f5b9c6", title: "Final notice", tag: "Copy 3: 30 days late", due: "Pay within 7 days", extra: "45.00" },
];
function paint(s: (typeof SHEETS)[number]) {
  const c = document.createElement("canvas");
  c.width = 768; c.height = 1086;
  const x = c.getContext("2d")!;
  const font = (w: number, z: number, mono = false) => (x.font = `${w} ${z}px ${mono ? '"IBM Plex Mono"' : '"Bricolage Grotesque Variable"'}`);
  x.fillStyle = s.bg; x.fillRect(0, 0, 768, 1086);
  x.fillStyle = x.strokeStyle = INK;
  font(750, 92); x.fillText(s.title, 56, 150);
  font(400, 25, true); x.fillText("SAMPLE", 600, 72); x.fillText(s.tag, 60, 205);
  x.lineWidth = 3; x.strokeRect(56, 250, 656, 560);
  x.lineWidth = 1.5;
  for (let y = 320; y < 810; y += 70) { x.beginPath(); x.moveTo(56, y); x.lineTo(712, y); x.stroke(); }
  x.beginPath(); x.moveTo(520, 250); x.lineTo(520, 810); x.stroke();
  x.fillText("Description", 76, 294); x.fillText("Amount", 540, 294);
  [["Website design", "2,400.00"], ["Copywriting", "600.00"], ...(s.extra ? [["Late fee, 1.5%", s.extra]] : [])].forEach(([a, b], i) => { x.fillText(a, 76, 364 + i * 70); x.fillText(b, 540, 364 + i * 70); });
  font(650, 40); x.fillText("Total", 56, 890); x.textAlign = "right"; x.fillText(s.extra ? "$3,045.00" : "$3,000.00", 712, 890);
  x.textAlign = "left"; font(400, 25, true); x.fillText(s.due, 56, 1000);
  return c;
}
function stamp() {
  const c = document.createElement("canvas");
  c.width = 640; c.height = 300;
  const x = c.getContext("2d")!;
  x.strokeStyle = x.fillStyle = "#0b7a4b"; x.lineWidth = 16; x.strokeRect(20, 20, 600, 260);
  x.font = '800 210px "Bricolage Grotesque Variable"'; x.textAlign = "center"; x.fillText("PAID", 320, 224);
  return c;
}
export default function Triplicate() {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = host.current!, calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let dead = false, stop = () => {};
    (async () => {
      const T = await import("three");
      await Promise.all(['750 92px "Bricolage Grotesque Variable"', '400 25px "IBM Plex Mono"'].map((f) => document.fonts.load(f)));
      if (dead) return;
      let gl: InstanceType<typeof T.WebGLRenderer>;
      try { gl = new T.WebGLRenderer({ antialias: true, alpha: true }); } catch { return; }
      gl.setPixelRatio(Math.min(devicePixelRatio, 2));
      gl.shadowMap.enabled = true;
      el.append(gl.domElement);
      el.classList.add("live");
      const scene = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, 0.1, 50), desk = new T.Group();
      scene.add(desk, new T.AmbientLight("#ffffff", 2.3));
      const sun = new T.DirectionalLight("#ffffff", 2.2);
      sun.position.set(-2.5, 3.5, 5); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.radius = 6;
      Object.assign(sun.shadow.camera, { left: -3, right: 3, top: 4, bottom: -3 });
      scene.add(sun);
      const tex = (c: HTMLCanvasElement) => { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };
      const sheets = SHEETS.map((s, i) => {
        const geo = new T.PlaneGeometry(2.1, 2.97, 20, 44), g = new T.Group();
        const front = new T.Mesh(geo, new T.MeshStandardMaterial({ map: tex(paint(s)), roughness: 0.95 }));
        const back = new T.Mesh(geo, new T.MeshStandardMaterial({ color: i ? s.bg : "#e4e9f4", roughness: 1, side: T.BackSide }));
        front.castShadow = front.receiveShadow = back.castShadow = true;
        g.add(front, back);
        g.position.set(i * 0.05, -i * 0.05, -i * 0.03); g.rotation.z = -i * 0.025;
        desk.add(g);
        return { g, geo, flat: geo.attributes.position.array.slice(), last: -1, z: -i * 0.03 };
      });
      const floor = new T.Mesh(new T.PlaneGeometry(12, 12), new T.ShadowMaterial({ opacity: 0.16 }));
      floor.position.z = -0.12; floor.receiveShadow = true; desk.add(floor);
      const ink = new T.Mesh(new T.PlaneGeometry(1.5, 0.7), new T.MeshBasicMaterial({ map: tex(stamp()), transparent: true }));
      ink.rotation.z = 0.22; desk.add(ink);
      // Rolls the sheet around a moving cylinder, from the bottom corner to the top.
      const curl = (s: (typeof sheets)[number], p: number) => {
        if (Math.abs(p - s.last) < 0.0005) return;
        s.last = p;
        const a = s.geo.attributes.position, r = 0.24, cx = 0.28, cy = 0.96, line = -1.75 + p * 3.7;
        for (let i = 0; i < a.count; i++) {
          const x = s.flat[i * 3], y = s.flat[i * 3 + 1], u = x * -cx + y * cy, d = line - u;
          if (d <= 0) { a.setXYZ(i, x, y, 0); continue; }
          const th = d / r, over = th > Math.PI, nu = over ? line + (d - Math.PI * r) : line - r * Math.sin(th);
          a.setXYZ(i, x + (nu - u) * -cx, y + (nu - u) * cy, over ? 2 * r : r * (1 - Math.cos(th)));
        }
        a.needsUpdate = true;
        s.geo.computeVertexNormals();
      };
      const size = () => {
        const w = el.clientWidth, h = el.clientHeight, wide = w > 860;
        gl.setSize(w, h); cam.aspect = w / h; cam.position.z = wide ? 7.4 : 11.4;
        cam.setViewOffset(w, h, wide ? -w * 0.21 : 0, wide ? 0 : h * 0.15, w, h); cam.updateProjectionMatrix();
      };
      const clamp = (n: number) => Math.min(1, Math.max(0, n)), ease = (n: number) => n * n * (3 - 2 * n);
      let cur = 0, raf = 0, seen = true;
      const draw = () => {
        raf = 0;
        const box = el.parentElement!.getBoundingClientRect();
        const goal = calm ? 0 : clamp(-box.top / (box.height - innerHeight)) * 3;
        cur = Math.abs(goal - cur) < 0.001 ? goal : cur + (goal - cur) * 0.12;
        sheets.slice(0, 2).forEach((s, i) => {
          const p = ease(clamp((cur - 1.1 - i * 0.95) / (0.8 - i * 0.25)));
          curl(s, p); s.g.position.y = -i * 0.05 + p * p * 3.4; s.g.position.z = s.z + p * 0.5; s.g.visible = p < 0.995;
        });
        const k = ease(clamp((cur - 2.62) / 0.3));
        ink.visible = k > 0; ink.scale.setScalar(2.4 - 1.4 * k); (ink.material as InstanceType<typeof T.MeshBasicMaterial>).opacity = k * 0.9; ink.position.set(0.15, -0.25, 1.2 - 1.2 * k);
        desk.rotation.set(-0.42 + cur * 0.09, 0.38 - cur * 0.2, 0.1 - cur * 0.035);
        gl.render(scene, cam);
        if (seen && cur !== goal) raf = requestAnimationFrame(draw);
      };
      const kick = () => { if (!raf && seen) raf = requestAnimationFrame(draw); };
      const ro = new ResizeObserver(() => { size(); kick(); }), io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; kick(); });
      ro.observe(el); io.observe(el); addEventListener("scroll", kick, { passive: true });
      size(); kick();
      stop = () => { ro.disconnect(); io.disconnect(); removeEventListener("scroll", kick); cancelAnimationFrame(raf); gl.dispose(); gl.domElement.remove(); el.classList.remove("live"); };
    })().catch(console.error);
    return () => { dead = true; stop(); };
  }, []);
  return <div className="stage" ref={host} aria-hidden="true"><div className="flat"><i /><i /><i /></div></div>;
}
