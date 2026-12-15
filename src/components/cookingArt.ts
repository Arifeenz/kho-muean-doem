import { HIT_MS, PLATE_MS, TURN, type Cooking, type Point } from "@/game/cooking";
import type { Build } from "@/game/menus";

export const IMPACT_MS = 110;
export const SERVE_MS = PLATE_MS * .32;
const ink = "#42202a";
type Kind = "strand" | "bean" | "tomato" | "chili" | "nut" | "crab";
type Piece = Point & { kind: Kind; angle: number; scale: number; vx: number; vy: number; spin: number };

// Fixed pixel grid. CSS scales the same sprite pixels at every device density.
export function createMortar(canvas: HTMLCanvasElement, build: Build) {
  const ctx = canvas.getContext("2d")!;
  ctx.imageSmoothingEnabled = false;
  ctx.setTransform(1, 0, 0, 1, 128, 128);
  const sauce = build.type === "pupla" ? "#692e24" : build.type === "pu" ? "#933e22" : "#c56620";
  let seed = 451;
  function random() {
    seed = Math.imul(seed, 1664525) + 1013904223 >>> 0;
    return seed / 4294967296;
  }
  function oval(color: string, x: number, y: number, w: number, h = w) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y, w, h, 0, 0, TURN);
    ctx.fill();
  }
  function rect(color: string, x: number, y: number, w: number, h: number) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  }
  function line(color: string, width: number, ...xy: number[]) {
    ctx.beginPath();
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineJoin = "round";
    ctx.moveTo(xy[0], xy[1]);
    for (let i = 2; i < xy.length; i += 2) ctx.lineTo(xy[i], xy[i+1]);
    ctx.stroke();
  }
  function at(x: number, y: number, angle: number, size: number, paint: () => void) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(size, size);
    paint();
    ctx.restore();
  }
  function tomato() {
    oval("#891b29",0,1,13,10);
    oval("#e43323",0,-1,12,9);
    oval("#ff8650",0,-2,10,7);
    for (const x of [-5,4]) {
      oval("#d62b20",x,-2,4,5);
      rect("#ffd47b",x,-5,2,2);
      rect("#ffc873",x-2,-1,2,2);
    }
    line("#ffeaaa",2,-7,-7,-2,-9,3,-9);
  }
  function chili() {
    line("#721624",7,-9,-4,0,1,7,2);
    line("#f22319",5,-9,-5,0,0,7,1,12,-1);
    line("#d71916",2,6,2,12,0,16,-4);
    line("#ffaa59",1.6,-8,-6,-2,-3);
    line("#315122",3,-9,-2,-10,-6,-14,-9);
    rect("#94bc28",-12,-7,4,2);
  }
  function crab() {
    for (const dir of [-1,1]) {
      ctx.save();
      ctx.scale(dir,1);
      for (let j=0;j<3;j++) {
        line(ink,3,6,2,14,1+j*3,12-j,7+j*3);
        rect("#b47780",12,1+j*3,2,2);
      }
      oval(ink,12,-8,5,7);
      oval("#8d4860",12,-9,4,5);
      line(ink,2,10,-15,12,-9);
      ctx.restore();
    }
    oval(ink,0,0,11,9);
    oval("#673851",0,-1,10,7);
    line("#c18b90",2,-7,0,-3,-4,3,-4);
    for (const x of [-4,4]) rect("#ffdf94",x,-8,2,2);
  }
  function piece(p: Piece) {
    switch (p.kind) {
      case "tomato": return tomato();
      case "chili": return chili();
      case "crab": return crab();
      case "strand": {
        const bend = 6*Math.sin(7*p.scale);
        const path = [-17,bend,-9,0,1,-2,10,0,17,-bend];
        line("#74582788",4,...path);
        line(p.scale > 1 ? "#cee36a" : "#fff5ad",2.7,...path);
        line("#fffdcd",1,-9,-1,2,-3,10,-1);
        return;
      }
      case "bean":
        rect("#2c672f",-9,-3,18,7);
        rect("#71af28",-9,-3,18,5);
        rect("#c7e64c",-9,-3,18,2);
        oval("#d6ec85",9,0,2,3);
        oval("#446f25",9,0,1,2);
        return;
      case "nut":
        oval("#9b5024",0,1,5,3);
        oval("#f2a43c",0,0,5,3);
        rect("#ffdf87",-3,-2,5,2);
    }
  }

  function counter() {
    at(-102,-106,-.34,1,() => {
      rect("#762334",-43,-40,86,85);
      for (let i=-40;i<=40;i+=10) {
        rect("#ffce9388",i,-40,4,85);
        rect("#ffce9388",-43,i,86,4);
      }
    });
    at(-99,-95,0,1,() => {
      oval(ink,0,2,25);
      oval("#5b942a",0,0,24);
      oval("#fff4a9",0,-1,21);
      oval("#bfde45",0,-1,19);
      for (let i=0;i<8;i++) at(0,-1,i*TURN/8,1,() => {
        rect("#fff4a9",0,0,2,19);
        rect("#ffffc7",3,8,2,4);
      });
    });
    at(97,98,0,1,() => {
      oval(ink,0,3,28);
      oval("#8c492c",0,0,27);
      oval("#efad4b",0,0,24);
      oval("#6f361e",0,0,21);
      for (let i=0;i<7;i++) at((i%3-1)*7,(i-3)*4,i*1.7,.88,chili);
    });
    at(-103,96,-.3,1.5,tomato);
    at(-85,111,.7,1.1,tomato);
    oval("#41182777",3,8,109);
    oval(ink,0,2,108);
    oval("#863827",0,2,105);
    oval("#d8703d",0,-1,104);
    oval("#ffab5e",0,-3,101);
    oval("#bb5231",0,0,97);
    for (let i=0;i<72;i++) at(0,0,i*TURN/72,1,() => rect("#ffe19e",0,-102,3,2));
    oval("#45202a",0,0,94);
    oval("#62272a",0,6,86);
    oval("#883727",0,11,78);
    oval(sauce,0,8,72,70);
    for (let i=0;i<48;i++) at(0,8,random()*TURN,1,() => rect("#ffcd6c77",random()*6,62+random()*8,4,2));
  }
  function plate() {
    oval("#41182777",2,7,106);
    oval(ink,0,0,106);
    oval("#84bbaa",0,0,104);
    oval("#fff8d9",0,-2,102);
    oval("#217078",0,0,98);
    oval("#fef0ce",0,0,96);
    for (let i=0;i<36;i++) at(0,0,i*TURN/36,1,() => {
      oval("#34877a",0,-90,5,2);
      rect("#d68242",-1,-87,3,3);
    });
    oval("#c3d4b5",0,0,81);
    oval("#fffce5",0,3,78);
    oval(sauce,0,4,65,60);
  }

  const pieces: Piece[] = [];
  function scatter(kind: Kind, count: number, radius: number, offset = 0) {
    for (let i=0;i<count;i++) {
      const a = offset + TURN * (i + random()*.22) / count;
      const r = radius * (kind === "strand" ? Math.sqrt(random()) : .65 + random()*.35);
      pieces.push({ kind, x: Math.cos(a)*r, y: Math.sin(a)*r,
        angle: a + random()*2, scale: .76 + random()*.38, vx:0, vy:0, spin:0 });
    }
  }
  scatter("strand", 100, 63);
  scatter("bean", 13, 66);
  scatter("tomato", 5, 68, .4);
  scatter("strand", 14, 50);
  if (build.peanut) scatter("nut", 14, 54, 2);
  if (build.type === "pu" || build.type === "pupla") scatter("crab", 1, 14);
  scatter("chili", Number(build.chili), 46, 2);

  const layout = pieces.map(({ x, y }) => ({ x, y }));

  // Cache the static counter. Only food, tools and the short splash move.
  counter();
  const background = ctx.getImageData(0,0,256,256);
  let tool = { x: 28, y: -18 };
  let impacted = 0;
  function aim(p: Point) {
    const k = Math.max(1, Math.hypot(p.x,p.y)/80);
    tool = { x:p.x/k, y:p.y/k };
  }
  function stir(p: Point, delta: number) {
    aim(p);
    for (const item of pieces) {
      const d = Math.hypot(p.x-item.x,p.y-item.y);
      const a = delta*(.73 + Math.max(0,1-d/58)*.16);
      const {x,y} = item;
      item.x = x*Math.cos(a)-y*Math.sin(a);
      item.y = x*Math.sin(a)+y*Math.cos(a);
      item.angle += a;
    }
  }
  function impact() {
    for (const p of pieces) {
      const dx = p.x-tool.x, dy = p.y-tool.y;
      const d = Math.max(1, Math.hypot(dx,dy));
      const force = Math.max(0, 1-d/68);
      p.vx = 185*force*dx/d;
      p.vy = 185*force*dy/d;
      p.spin = (random()-.5)*10*force;
    }
  }
  function utensil(spoon: boolean, lift: number) {
    at(tool.x + lift*.36,tool.y - lift,.62,1,() => {
      oval("#35132966",0,6+lift,16,17);
      if (spoon) {
        rect(ink,-6,-145,12,142);
        rect("#7e8f98",-4,-145,8,142);
        rect("#ecfaff",-4,-145,3,142);
        oval(ink,0,0,15,21);
        oval("#ccdfe0",0,0,13,19);
        oval("#80949e",0,-2,11,15);
        oval("#a5bbc3",1,2,10,12);
        line("#fff",2,-10,4,-8,10,-3,14);
      } else {
        oval(ink,0,0,16,14);
        rect(ink,-16,-146,32,146);
        oval("#994124",0,0,14,12);
        rect("#994124",-14,-146,28,146);
        rect("#d87a37",-13,-146,21,146);
        rect("#fcb758",-11,-146,5,145);
        for(let i=0;i<4;i++) rect("#7f331f", -14, -26-i*4,28,2);
        line("#ae5624",2,2,-122,4,-88,0,-68,1,-40);
        line("#ffe593",2,-10,-2,-8,3,-3,6);
      }
    });
  }
  function draw(s: Cooking, ms: number, reduced: boolean) {
    ctx.putImageData(background,0,0);
    const plating = s.stage === "plate";
    const served = plating && s.age > SERVE_MS;
    const hit = s.stage === "pound" && s.hits && s.age < HIT_MS;
    if (hit && impacted < s.hits && s.age >= IMPACT_MS) {
      impacted = s.hits;
      if (!reduced) impact();
    }
    if (served) plate();
    ctx.save();
    ctx.beginPath();
    ctx.arc(0,0,91,0,TURN);
    ctx.clip();
    const dt = ms/1000;
    const settle = Math.max(0, s.mixed-.7)/.3;
    let index = 0;
    const scoop = plating && !reduced ? Math.sin(Math.min(1,s.age/320)*Math.PI) : 0;
    ctx.translate(0,-16*scoop);
    const size = (served ? .89 : 1) - scoop*.2;
    ctx.scale(size,size);
    for (const p of pieces) {
      p.x += dt*p.vx;
      p.y += dt*p.vy;
      const k = Math.max(1,Math.hypot(p.x,p.y)/68);
      p.x /= k;
      p.y /= k;
      p.angle += p.spin*dt;
      const friction = Math.exp(-9*dt);
      p.vx *= friction;
      p.vy *= friction;
      p.spin *= friction;
      // Fold the scattered strands back into a mound during the final turn.
      const home = layout[index++];
      const x = p.x*(1-.86*settle) + home.y*.91*settle;
      const y = p.y*(1-.86*settle) - home.x*.91*settle;
      at(Math.round(x), Math.round(y), p.angle, p.scale, () => piece(p));
    }
    if (s.mixed) {
      ctx.globalAlpha = .10*s.mixed;
      oval(sauce,0,0,75);
      ctx.globalAlpha = 1;
    }
    if (!reduced && hit && s.age > IMPACT_MS) {
      const f = (s.age-IMPACT_MS)/(HIT_MS-IMPACT_MS);
      ctx.globalAlpha = 1-f;
      for (let i=0;i<12;i++) at(tool.x,tool.y,i*TURN/12,1,() =>
        oval(i%2 ? "#ffda70" : "#e58435",0,16+f*(i%3+2)*15,2,4));
    }
    ctx.restore();
    if (!plating) {
      const mixing = s.stage === "mix";
      if (mixing && !s.mixed && s.age < 80) tool = { x: -38,y:18 };
      const lift = hit ? s.age < IMPACT_MS ? 24*Math.sin(Math.PI*s.age/IMPACT_MS) : 4*Math.sin((s.age-IMPACT_MS)*Math.PI/220)
        : mixing ? Math.max(0,55-s.age*.35) : 0;
      const withdraw = s.hits === 3 && !mixing ? Math.max(0, s.age-210)*1.6 : 0;
      utensil(mixing, reduced ? 0 : lift + withdraw);
    } else {
      if (!served && !reduced) utensil(true,s.age*.45);
      for (let i=0;i<7;i++) at(0,0,i*TURN/7,.95,() => {
        const r = reduced ? 4 : 5+3*Math.sin(i+s.age*.02);
        rect("#fff9ad",-r,74,2*r,3);
        rect("#fff9ad",-1,75-r,3,2*r);
      });
    }
  }
  return { aim, stir, draw };
}
