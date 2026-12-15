// U²-Net P by Xuebin Qin et al. (Apache 2.0, lm-u2net-license.txt).
// ONNX weights from github.com/danielgatis/rembg/releases/tag/v0.0.0.
const runtime = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.22.0/dist/';
let ready;
async function load(model) {
  const ort = await import(runtime + 'ort.wasm.min.mjs');
  ort.env.wasm.numThreads = 1;
  ort.env.wasm.wasmPaths = runtime;
  ort.env.wasm.proxy = typeof Worker !== 'undefined';
  const session = await ort.InferenceSession.create(new URL(model, location.href).href, {executionProviders:['wasm']});
  return {ort, session};
}

function surface(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas.getContext('2d', {willReadFrequently:true});
}

async function maskFor(image, model) {
  ready ||= load(model).catch(error => { ready = null; throw error; });
  const {ort, session} = await ready;
  const size = 320;
  const n = size * size;
  const ctx = surface(size, size);
  ctx.fillStyle = 'white';
  ctx.fillRect(0, 0, size, size);
  ctx.drawImage(image, 0, 0, size, size);
  const pixels = ctx.getImageData(0, 0, size, size);
  const rgb = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    rgb[i] = (pixels.data[i*4]/255 - .485)/.229;
    rgb[n+i] = (pixels.data[i*4+1]/255 - .456)/.224;
    rgb[2*n+i] = (pixels.data[i*4+2]/255 - .406)/.225;
  }
  const tensor = new ort.Tensor('float32', rgb, [1,3,size,size]);
  const name = session.outputNames[0];
  const result = await session.run({[session.inputNames[0]]:tensor}, [name]);
  const alpha = result[name].data;
  let foreground = 0;
  for (let i = 0; i < n; i++) {
    const value = Math.max(0, Math.min(1, (alpha[i] - .08)/.84));
    pixels.data[i*4+3] = value * 255;
    if (value > .5) foreground++;
  }
  if (foreground < n*.005 || foreground > n*.985) throw Error('Unclear subject');
  ctx.putImageData(pixels, 0, 0);
  return ctx.canvas;
}

export async function cutout(image, model) {
  const scale = Math.min(1, 1024/Math.max(image.naturalWidth, image.naturalHeight));
  const w = Math.max(1, Math.round(image.naturalWidth*scale));
  const h = Math.max(1, Math.round(image.naturalHeight*scale));
  const ctx = surface(w, h);
  ctx.drawImage(image, 0, 0, w, h);
  // Keep pre-cut designs intact if their edges are already mostly transparent.
  const original = ctx.getImageData(0, 0, w, h).data;
  let clear = 0;
  for (let i=3; i<original.length; i+=4) if (original[i] < 10) clear++;
  if (clear < w*h*.08) {
    const mask = await maskFor(image, model);
    ctx.globalCompositeOperation = 'destination-in';
    ctx.drawImage(mask, 0, 0, w, h);
  }
  const rgba = ctx.getImageData(0, 0, w, h).data;
  let left=w, top=h, right=-1, bottom=-1;
  for (let y=0; y<h; y++) {
    for (let x=0; x<w; x++) {
      if (rgba[(y*w+x)*4+3] < 20) continue;
      left=Math.min(left,x); top=Math.min(top,y);
      right=Math.max(right,x); bottom=Math.max(bottom,y);
    }
  }
  if (right < left || bottom < top) throw Error('Empty image');
  const output = surface(right-left+1, bottom-top+1);
  output.drawImage(ctx.canvas, -left, -top);
  return new Promise((resolve,reject) => output.canvas.toBlob(blob => blob ? resolve(blob) : reject(Error('PNG failed')), 'image/png'));
}
