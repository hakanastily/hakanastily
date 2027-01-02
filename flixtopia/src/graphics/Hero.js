import { SKIN_TONES, TILE_SIZE } from '../core/Constants.js';
import { getWeaponGrip } from './CharacterSprites.js';
import { drawHair } from './Hair.js';

// Ten renginde kenar, yumuşak ağız ve burun, göz kapağı. false yapınca eski çizim döner.
const POLISH = true;

const img = new Image();
img.src = new URL('./hero/parts.png', import.meta.url).href;
const variants = new Map();
function palette(tone) {
  const {base, light, shade} = SKIN_TONES[tone];
  return [base, light, shade];
}

const edgeOf = (tone) => (POLISH ? mix(SKIN_TONES[tone].outline, '#000000', 0.35) : '#000');
function mix(a, b, t) {
  const at = (hex, i) => parseInt(hex.slice(1 + i*2, 3 + i*2), 16);
  return '#' + [0,1,2].map(i => Math.round(at(a,i)*(1-t) + at(b,i)*t).toString(16).padStart(2,'0')).join('');
}

// Göz kapağı ten renginden açıktır; koyu kapak yüzü ürkütücü gösterir
// Ten koyulaştıkça kapağa daha az beyaz katılır, yoksa göz çevresi soluk durur
const lidOf = (tone) => {
  const {base, light} = SKIN_TONES[tone];
  return mix(light, '#ffffff', 0.2 * (parseInt(base.slice(1,3),16)/255)**2);
};

/** Siluet ve piksel ölçüsü aynı kalır, yalnız renkler değişir. Ten düz durur: ana renk, tek gölge, tek ışık; ara ton yoktur. */
function polish(pixels, tone) {
  const {width, height, data} = pixels;
  const [base, light, shade] = palette(tone);
  const src = new Uint8ClampedArray(data);
  // Sayfadaki renk türleri: ' ' boş, '#' çizgi, 'W' göz, '-' gölge, '+' ışık, '.' ten
  const kind = (x, y, cx, cy) => {
    if (x < cx || y < cy || x >= cx+42 || y >= cy+44) return ' ';
    const i = (y*width + x)*4;
    if (!src[i+3]) return ' ';
    if (src[i+1] === 255) return 'W';
    return src[i] < 100 ? '#' : src[i] < 230 ? '-' : src[i] >= 252 ? '+' : '.';
  };
  const colors = {
    edge: edgeOf(tone), line: mix(shade, edgeOf(tone), 0.62), pupil: '#17100d', white: '#ffffff', dim: '#dfe3e8',
    lid: lidOf(tone), '.': base, '-': shade, '+': light,
  };
  for (const key in colors) colors[key] = colors[key].slice(1).match(/../g).map(c => parseInt(c,16));
  // Gövde ve bacakların birleştiği kalça satırları her adımda aynı boyanır.
  // Yoksa sayfadaki gölge ve ışık şeritleri yürürken yer değiştirir, gövde yırtılıyormuş gibi görünür.
  const torso = (x, y, cx, cy) => {
    if (cy === BODY*44) return true;
    if (cy !== LEGS*44) return false;
    let row = '';
    for (let i = cx; i < cx+42; i++) row += kind(i, y, cx, cy);
    return !/[-+.]#+ *#*[-+.]/.test(row);
  };
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const cx = x - x%42, cy = y - y%44, head = cy === HEAD*44;
    const at = (dx, dy) => kind(x+dx, y+dy, cx, cy);
    const k = at(0,0);
    if (k === ' ') continue;
    const near = [at(-1,0), at(1,0), at(0,-1), at(0,1)];
    let tint = k;
    if (k === '#') {
      if (!head || near.includes(' ')) tint = 'edge';
      else {
        // Göz bebeği 2×2'dir ve iki yanında göz akı vardır
        const pupil = (at(-1,0) === 'W' && at(1,0) === '#' && at(2,0) === 'W') || (at(1,0) === 'W' && at(-1,0) === '#' && at(-2,0) === 'W');
        tint = pupil ? 'pupil' : 'line';
      }
    } else if (k === 'W') {
      // Üstteki iki satır göz kapağı, köşeler açık gri, kalanı göz akıdır
      const row = y - cy - eyeRow(cx/42);
      const side = at(-1,0) !== 'W' && at(-1,0) !== '#' || at(1,0) !== 'W' && at(1,0) !== '#';
      tint = row < 2 ? 'lid' : side ? 'dim' : 'white';
    } else if (torso(x,y,cx,cy)) {
      const above = cy === BODY*44 ? at(0,-1) : '.';
      tint = above === ' ' ? '-' : '.';
    }
    data.set(colors[tint], (y*width + x)*4);
  }
}

function sheet(tone) {
  if (!img.complete || !img.naturalWidth) return null;
  if (!tone && !POLISH) return img;
  if (variants.has(tone)) return variants.get(tone);
  const canvas = document.createElement('canvas');
  canvas.width = img.width;
  canvas.height = img.height;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(img,0,0);
  const pixels = ctx.getImageData(0,0,img.width,img.height);
  const colors = palette(tone).map(hex => hex.slice(1).match(/../g).map(c => parseInt(c,16)));
  for (let i=0; i<pixels.data.length; i+=4) {
    const red = pixels.data[i];
    const index = red < 100 ? -1 : red < 230 ? 2 : red >= 252 ? 1 : 0;
    if (index >= 0 && pixels.data[i+1] !== 255) pixels.data.set(colors[index],i);
  }
  if (POLISH) {
    pixels.data.set(ctx.getImageData(0,0,img.width,img.height).data);
    polish(pixels,tone);
  }
  ctx.putImageData(pixels,0,0);
  variants.set(tone,canvas);
  return canvas;
}

// Native sprite pixels. The first row of the shoulder sits below the neck.
const layer = document.createElement('canvas');
const ink = layer.getContext('2d');
const fist = [
  '   +++++++++   ',
  '  +.........++ ',
  ' +.....++++..++',
  ' .....+....-.++',
  ' ....+.....-..+',
  '.....+..---====',
  '.....-..-.++++.',
  '.....---...+..+',
  '......--......+',
  '.......--======',
  '........-..+++.',
  ' .......-.....+',
  ' -......------.',
  ' --......======',
  '  --.....-..++.',
  '  ----...-....-',
  '   ----------- ',
];
function strike(output, anim, dx, dy, tone, shoulderY, scale) {
  // Match the existing impact callback at 32% of the swing, then retract.
  // The 32% callback controls weapon effects. Bare hands use a longer outward stroke.
  const p = anim.swingProgress;
  if (p >= .97 || !Number.isFinite(dx+dy)) return null;
  const out = Math.min(1,p/.78);
  const back = Math.max(0,(p-.85)/.12);
  const reach = out*(1.15-.15*out) * (1-back*back);
  const behind = Math.abs(dx) < 10 || Math.abs(dy-2) > Math.abs(dx)*3;
  // Reveal the far shoulder while keeping the forearm behind the face and legs.
  const sx = behind ? 2 : 6;
  const sy = behind ? 0 : 2;
  const x = Math.round(sx+(dx-sx)*reach);
  const y = Math.round(sy+(dy-sy)*reach);
  const colors = palette(tone);
  // Measure the current extension in world pixels, including the return stroke.
  const extension = Math.hypot(x-sx,y-sy)*scale;
  const growth = Math.min(1,extension/(2.25*TILE_SIZE));
  const maxDiameter = Math.round(TILE_SIZE*0.81);
  const diameter = Math.max(5,Math.floor((9+(maxDiameter-9)*growth)/scale));
  const inner = diameter-2; // One outline pixel on each side.
  const pad = Math.ceil(diameter/2)+3;
  const size = Math.max(64,Math.abs(x)+pad,Math.abs(y)+pad);
  if (size>2048) return null;
  if (layer.width<size*2 || layer.height<size*2) {
    layer.width=layer.height=Math.ceil(size/64)*128;
  }
  ink.setTransform(1,0,0,1,size,size);
  ink.clearRect(-size,-size,2*size,2*size);
  // Rasterize before camera zoom to keep adjacent pixel columns seamless.
  // A short horizontal root keeps diagonal punches attached to the same shoulder.
  // Limit it to the torso edge. Start the visible stroke directly on the aim line.
  const vx=x-sx, vy=y-sy;
  const length=Math.max(1,Math.hypot(vx,vy));
  const vertical=Math.abs(vy)>Math.abs(vx);
  // Keep the torso edge visible below the five-pixel shoulder opening on downward punches.
  const jointHeight=dy>sy ? 5 : 8;
  const joint=behind ? [colors[1], colors[2]] : [];
  function paint(a,b,color) {
    ink.fillStyle=color;
    ink.fillRect(a,b,1,1);
    if (!behind && a===7 && b>=0 && b<jointHeight) {
      joint[b]=color;
    }
  }
  // The vertical fist is hidden behind the head on the first frames.
  // Overlap the outline pass so diagonal steps have no gaps.
  // Scan across the arm and round the shoulder cap without bending the shaft.
  const major=vertical ? vy : vx;
  const minor=vertical ? vx : vy;
  const sign=Math.sign(major) || 1;
  // Keep the neck fixed and widen the forearm toward the wrist.
  const forearm = Math.min(inner*.39,2.25+5.2*growth);
  const wrist = Math.min(forearm,2.25+2.4*growth);
  const span = Math.ceil(Math.max(2.25,forearm)*1.42);
  for(let step=-2;step<=Math.abs(major);step++) {
    const axis=(vertical?sy:sx)+step*sign;
    const center=(vertical?sx:sy)+step*minor/Math.max(1,Math.abs(major));

    const from=Math.floor(center)-span, to=Math.ceil(center)+span;
    let low=Infinity, high=-Infinity;
    for(let j=from;j<=to;j++) {
      const a=(vertical?j:axis)-sx, b=(vertical?axis:j)-sy;
      const t=Math.max(0,Math.min(1,(a*vx+b*vy)/(length*length)));
      const rise = Math.min(1,t/.65);
      const taper = Math.max(0,Math.min(1,(t-.65)/.22));
      const radius = 2.25+(forearm-2.25)*rise-(forearm-wrist)*taper;
      if ((a-t*vx)**2+(b-t*vy)**2<=radius*radius) {
        low=Math.min(low,j);
        high=j;
      }
    }
    for(let j=low;j<=high;j++) {
      const depth=vertical ? high-j : j-low;
      const thickness=high-low+1;
      const shade=depth<Math.max(1,Math.round(thickness*.16)) ? 1 :
        depth>=thickness-Math.round(thickness*.24) ? 2 : 0;
      const underBody=behind && vertical && j<=8 && (dy>0 ? axis>=5 && axis<=14 : axis<0 && axis>=-15);
      paint(vertical?j:axis,vertical?axis:j,colors[underBody?2:shade]);
    }
  }
  // Sample a clenched fist in local coordinates so the thumb turns with the wrist.
  const angle=Math.atan2(dy-sy,dx-sx);
  const c=Math.cos(angle), s=Math.sin(angle);
  // Fit the rotated octagonal silhouette inside the same outer bounds at every angle.
  const majorAxis=Math.max(Math.abs(c),Math.abs(s));
  const minorAxis=Math.min(Math.abs(c),Math.abs(s));
  const zoom=inner/(2*(8.5*majorAxis+4.5*minorAxis));
  const start=-Math.floor(inner/2), end=start+inner;
  const offset=inner%2===0 ? .5 : 0;
  const crease=tone ? SKIN_TONES[tone].outline : '#a35b3e';
  for(let j=start;j<end;j++) for(let i=start;i<end;i++) {
    const u0=i+offset, v0=j+offset;
    const localX=(u0*c+v0*s)/zoom, localY=(v0*c-u0*s)/zoom;
    const ax=Math.abs(localX), ay=Math.abs(localY);
    if(ax>=7.5 || ay>=8.5 || ax+ay>13) continue;
    const u=Math.round(localX)+7, v=Math.round(localY)+8;
    let px=fist[v]?.[u];
    if(!px || px===' ') px=localY < -3 ? '+' : localY > 3 ? '-' : '.';
    paint(x+i,y+j,px==='+'?colors[1]:px==='='?crease:px==='-'?colors[2]:colors[0]);
  }
  // Outline the union, leaving the wrist free of internal black seams.
  const left=Math.min(sx,x)-pad, top=Math.min(0,y)-pad;
  const w=Math.abs(x-sx)+2*pad, h=Math.abs(y)+2*pad+3;
  output.save();
  output.translate(0,shoulderY);

  const mask=outline.getContext('2d');
  if(outline.width<w || outline.height<h) {
    outline.width=Math.max(outline.width,w);
    outline.height=Math.max(outline.height,h);
  }
  mask.clearRect(0,0,w,h);
  mask.drawImage(layer,size+left,size+top,w,h,0,0,w,h);
  mask.globalCompositeOperation='source-in';
  mask.fillStyle=edgeOf(tone);
  mask.fillRect(0,0,w,h);
  mask.globalCompositeOperation='source-over';
  for(const [a,b] of [[-1,0],[1,0],[0,-1],[0,1]]) {
    output.drawImage(outline,0,0,w,h,left+a,top+b,w,h);
  }
  output.drawImage(layer,size+left,size+top,w,h,left,top,w,h);
  output.restore();
  return { joint, behind };
}
const outline=document.createElement('canvas');

// Atlas columns: rest, rise, apex, landing and four steps. Rows are independent layers.
const REAR=0, LEGS=1, BODY=2, HEAD=3, FRONT=4, FEET=5;
const neck = [27,24,25,26,26,25,26,25];
function motionFrame(ch) {
  const {state, walkPhase} = ch.anim;
  if (state==='walk' || state==='climb' || ch.emote==='dance') {
    return 4 + Math.floor(walkPhase*2/Math.PI)%4;
  }
  if (state==='jump') return 1;
  if (state==='fall') return ch.vy>240 ? 3 : 2;
  return state==='fly'||state==='swim' ? 2 : 0;
}

/** Havadayken kafanın kalktığı piksel; isim aynı kadar kalkar. Yürürken ve dururken 0'dır, isim oynamaz. */
export function airLift(ch) {
  const frame=motionFrame(ch);
  return frame>0 && frame<4 ? neck[frame]-neck[0] : 0;
}

// Compose at native resolution so fractional camera zoom cannot expose pixel seams.
// Reuse one transparent surface for sequential local and remote player draws.
const composite = document.createElement('canvas');
const poseContext = composite.getContext('2d');

// Gövde x = -0,5 ekseninde çizili. Yarım piksel kaydırınca iki yöne bakarken de isimle ortalanır.
const CENTER = 0.5;

// Görünmez oyuncu kendini yalnız gözleriyle görür. Göz satırı her karede başka yükseklikte.
const eyeRows = [];
function eyeRow(frame) {
  if (eyeRows[frame] === undefined) {
    const c = document.createElement('canvas');
    c.width = 1;
    c.height = 44;
    const x = c.getContext('2d');
    x.drawImage(img, frame*42+17, HEAD*44, 1, 44, 0, 0, 1, 44);
    const px = x.getImageData(0, 0, 1, 44).data;
    let row = 0;
    while (row < 43 && !(px[row*4+3] && px[row*4+2] > 240)) row++;
    eyeRows[frame] = row;
  }
  return eyeRows[frame];
}

// Konuşurken ağzın sırası (0 kapalı, 1 aralık, 2 açık); düzensizdir ki çene takırdıyormuş gibi durmasın
const TALK = [2, 1, 2, 0, 1, 2, 0, 0, 1, 2, 1, 0];

const PHONE = [
  ' ####### ',
  '#=======#',
  '#=sssss=#',
  '#=sssss=#',
  '#=sssss=#',
  '#=sssss=#',
  '#=sssss=#',
  '#=sssss=#',
  '#=ksksk=#',
  '#=skksk=#',
  '#=======#',
  '#===o===#',
  ' ####### ',
];
const PHONE_COLORS = { '#': '#15161a', '=': '#3b3f4a', s: '#e9f4fb', k: '#9fb0bd', o: '#7d8594' };

const PHONE_SWAP = 0.4; // geçişin bu oranına kadar eldeki eşya döner, sonrasında telefon

let handCanvas = null;
function pixelCanvas(rows, colors) {
  handCanvas ??= document.createElement('canvas');
  handCanvas.width = rows[0].length;
  handCanvas.height = rows.length;
  const ctx = handCanvas.getContext('2d');
  rows.forEach((row, j) => [...row].forEach((c, i) => {
    if (!colors[c]) return;
    ctx.fillStyle = colors[c];
    ctx.fillRect(i, j, 1, 1);
  }));
  return ctx;
}

/** Özel mesaj yazılan telefon. Elin arkasından dönerek çıkar, alt köşesinden tutulur. turn: 0 elin arkasında, 1 dik. */
function drawPhone(output, anim, x, y, turn) {
  const ctx = pixelCanvas(PHONE, PHONE_COLORS);
  ctx.fillStyle = '#b9c7d2'; // gelen balon
  ctx.fillRect(2, 2, 3, 1);
  ctx.fillStyle = '#4fc763'; // yazılan balon
  const typed = anim.taps % 10;
  if (typed) ctx.fillRect(2, 4, Math.min(5, typed), 1);
  if (typed > 5) ctx.fillRect(2, 6, typed - 5, 1);
  const r = 1 - (1 - turn) ** 3;
  output.save();
  output.translate(x, y);
  output.rotate((1 - r) * Math.PI); // gövdenin önünden değil, dış yandan yukarı döner
  output.scale(0.35 + 0.65 * r, 0.35 + 0.65 * r);
  output.drawImage(handCanvas, 0, -12);
  output.restore();
}

/** Basan başparmak: elden ekrana uzanır. */
function drawThumb(output, x, y, tone) {
  output.fillStyle = edgeOf(tone);
  output.fillRect(x + 1, y - 3, 3, 4);
  output.fillStyle = palette(tone)[1];
  output.fillRect(x + 1, y - 2, 2, 2);
}

const EYE = [[1, 0, 4, 1], [0, 1, 6, 3], [1, 4, 4, 1]]; // göz yuvarlağının satırları

/** Kapalı göz: kapak bütün gözü örter, altında ince bir kıvrım kalır. */
function drawBlink(ctx, frame, tone) {
  const top = eyeRow(frame) - 42;
  for (const x of [14-18, 21-18]) {
    ctx.fillStyle = lidOf(tone);
    for (const [dx, dy, w, h] of EYE) ctx.fillRect(x+dx, top+dy, w, h);
    ctx.fillStyle = palette(tone)[2];
    ctx.fillRect(x, top+3, 6, 1);
  }
}

function drawEyes(output, parts, frame, dir, scale) {
  const top = eyeRow(frame);
  const ctx = poseContext;
  if (composite.width < 64) composite.width = 64;
  if (composite.height < 64) composite.height = 64;
  ctx.clearRect(0, 0, 42, 44);
  for (const x of [14, 21]) {
    for (const [dx, dy, w, h] of EYE) {
      ctx.drawImage(parts, frame*42+x+dx, HEAD*44+top+dy, w, h, x+dx, top+dy, w, h);
    }
  }
  output.save();
  output.imageSmoothingEnabled = false;
  output.scale(dir*scale, scale);
  output.drawImage(composite, 0, 0, 42, 44, CENTER-18, -42, 42, 44);
  output.restore();
}

export function drawHero(output,ch,cx,bottom,dir,scale,sprites,now) {
  const {anim,equipped:eq={}}=ch;
  const tone=SKIN_TONES[ch.skinTone]?ch.skinTone:0;
  const parts=sheet(tone);
  if (!parts) return;
  const frame=motionFrame(ch);
  const shoulderY=neck[frame]+1-42;
  const target=anim.swingActive && anim.stretch;
  const facing=target && Math.abs(target.x-cx)>2 ? Math.sign(target.x-cx) : dir;
  if (ch.eyesOnly) {
    drawEyes(output,parts,frame,facing,scale);
    return;
  }
  const item=sprites.handItems[eq.hand];
  const grip=getWeaponGrip(eq.hand);
  const phone=anim.swingActive ? 0 : anim.phone; // 0 yok, 1 elde; arada eldeki eşya dönüp yerini telefona bırakır
  const tool=item && grip && !target && phone<PHONE_SWAP;
  const held=tool || phone>0;
  const pose=held && anim.getSwingPose();
  const handX=held && 9+pose.extendX;
  const handY=held && shoulderY+7+pose.offsetY;

  function part(row) {
    ctx.drawImage(parts,frame*42,row*44,42,44,-18,-42,42,44);
  }

  const dx=target ? (target.x-cx)*facing/scale : 0;
  const dy=target ? (target.y-bottom)/scale : 0;
  const padding=Math.ceil(13/scale)+4;
  const extent=value=>Number.isFinite(value) ? Math.min(2100,Math.ceil(value)+padding) : 0;
  const left=held ? 64 : Math.max(24,extent(-dx));
  const top=held ? 72 : Math.max(48,extent(-dy));
  const width=left+(held ? 72 : Math.max(24,extent(dx)));
  const height=top+(held ? 64 : Math.max(8,extent(dy)));
  if (composite.width<width) composite.width=Math.ceil(width/64)*64;
  if (composite.height<height) composite.height=Math.ceil(height/64)*64;
  const ctx=poseContext;
  ctx.clearRect(0,0,width,height);
  ctx.save();
  ctx.translate(left,top);
  ctx.imageSmoothingEnabled=false;
  const hit=target && strike(ctx,anim,dx,dy-shoulderY,tone,shoulderY,scale);
  const skin=palette(tone);
  if (held) {
    ctx.save();
    ctx.lineCap='round';
    for (const width of [6,4]) {
      ctx.strokeStyle=width===6?edgeOf(tone):skin[0];
      ctx.lineWidth=width;
      ctx.beginPath();
      ctx.moveTo(5,shoulderY+2);
      ctx.lineTo(handX,handY);
      ctx.stroke();
    }
    ctx.restore();
  }
  part(LEGS);
  part(FEET);
  part(BODY);
  if (!hit && !held) part(REAR);
  else {
    // Cover the far shoulder socket when its raised or swinging arm is replaced.
    ctx.fillStyle=skin[0];
    ctx.fillRect(5,shoulderY,1,8);
    ctx.fillStyle=edgeOf(tone);
    ctx.fillRect(6,shoulderY,1,8);
    if (frame===4) {
      ctx.fillStyle=skin[0];
      ctx.fillRect(5,shoulderY+8,1,2);
      ctx.fillStyle=edgeOf(tone);
      ctx.fillRect(6,shoulderY+8,1,2);
    } else if (frame===6) {
      ctx.fillRect(6,shoulderY+8,1,1);
    }
    if (hit) {
      if (hit.behind) {
        // Only two shoulder pixels replace the outline at the neckline.
        ctx.fillStyle=edgeOf(tone);
        ctx.fillRect(7,shoulderY-1,1,3);
      }
      hit.joint.forEach((color,row)=>{
        ctx.fillStyle=color;
        ctx.fillRect(6,shoulderY+row,1,1);
      });
    } else if (held) {
      ctx.fillStyle=skin[0];
      ctx.fillRect(6,shoulderY+1,1,3);
    }
  }
  part(HEAD);
  if (POLISH && anim.isBlinking) drawBlink(ctx,frame,tone);
  drawHair(ctx,eq,neck[frame]-neck[0]);
  if (anim.swingActive) { // yumrukta da kazma ve çekiçte de dişlerini gösterip güler
    const mouthY=shoulderY-5;
    ctx.fillStyle=edgeOf(tone);
    ctx.fillRect(-1,mouthY,6,2);
    ctx.fillRect(0,mouthY+2,4,1);
    ctx.fillStyle='#fff';
    ctx.fillRect(0,mouthY+1,4,1);
  } else if (anim.talking) {
    const open=TALK[Math.floor(anim.time*11)%TALK.length];
    if (open) {
      const mouthY=shoulderY-5;
      ctx.fillStyle=skin[0];
      ctx.fillRect(-1,mouthY,5,2);
      ctx.fillStyle=edgeOf(tone);
      ctx.fillRect(1,mouthY,3,open);
    }
  } else if (anim.state==='jump' || anim.state==='fall') {
    // Havada şaşırır: 3×2 piksellik küçük açık ağız. Burunla arasında bir satır ten kalır, yoksa ikisi tek leke gibi durur.
    const mouthY=shoulderY-5;
    ctx.fillStyle=skin[0];
    ctx.fillRect(-1,mouthY,5,2);
    ctx.fillStyle=edgeOf(tone);
    ctx.fillRect(1,mouthY,3,2);
  }
  part(FRONT);
  ctx.restore();

  output.save();
  output.imageSmoothingEnabled=false;
  output.scale(facing*scale,scale);
  output.translate(CENTER,0);
  // Yarım ekran pikseline denk gelirse ekran kartı sütunları farklı yöne yuvarlayabilir
  const at=output.getTransform();
  output.setTransform(at.a,at.b,at.c,at.d,Math.round(at.e),Math.round(at.f));
  output.drawImage(composite,0,0,width,height,-left,-top,width,height);
  if (tool) {
    // Rotate at screen resolution; the low-resolution composite would mangle the pixels.
    const gone=phone/PHONE_SWAP;
    output.save();
    output.translate(handX,handY);
    output.rotate(grip.restAngle+pose.weaponAngle+gone*Math.PI);
    output.scale(grip.scale*(1-gone*0.7),grip.scale*(1-gone*0.7));
    output.drawImage(item,-grip.gripX,-grip.gripY);
    output.restore();
  }
  if (phone>0) {
    const pressed=phone===1 && anim.time-anim.tapTime<0.07;
    if (phone>=PHONE_SWAP) drawPhone(output,anim,handX,handY+(pressed ? 1 : 0),(phone-PHONE_SWAP)/(1-PHONE_SWAP));
    // Kol ve el kazmadakinin aynısıdır; telefonun önünde kalsın diye o parça yeniden basılır
    output.drawImage(composite,left,top+shoulderY+1,14,12,0,shoulderY+1,14,12);
    if (pressed) drawThumb(output,handX,handY,tone);
  }
  output.restore();
}
