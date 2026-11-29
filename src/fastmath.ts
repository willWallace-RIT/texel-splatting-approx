//fast math lib by will Gardner(and others through the grapevine)
//fast math does mean fast but it doesn mean it is as accurate

//attempting some updated gemini code for approx


const PI = Math.PI;
const TWO_PI = Math.PI * 2;
const INV_TWO_PI = 1 / TWO_PI;
const SIGN_MASK_U32 = 0x80000000;
const MANTISSA_MASK_U32 = 0x007fffff;

// Shared scratch buffer to reinterpret IEEE-754 float32 <-> uint32 without per-call allocations
const _buf = new ArrayBuffer(4);
const _f32 = new Float32Array(_buf);
const _u32 = new Uint32Array(_buf);

export function f2u(x: number): number {
  _f32[0] = x;
  return _u32[0] >>> 0;
}

export function u2f(u: number): number {
  _u32[0] = u >>> 0;
  return _f32[0];
}

export function wrapPi(x: number): number {
  // Wrap angle into [-PI, PI] for periodic trig approximations
  const k = Math.round(x * INV_TWO_PI);
  return x - k * TWO_PI;
}

export function fmul_fast(a: number, b: number): number {
  const ia = f2u(a);
  const ib = f2u(b);
  const sign = (ia ^ ib) & SIGN_MASK_U32;
  const ua = ia & ~SIGN_MASK_U32;
  const ub = ib & ~SIGN_MASK_U32;
  const mantissaCorr = ((ua ^ ub) & MANTISSA_MASK_U32) >>> 4;
  const bits = (((ua + ub - 0x3f800000) + mantissaCorr) & ~SIGN_MASK_U32) | sign;
  return u2f(bits);
}

export function finv_fast(x: number, newtonSteps = 1): number {
  if (x === 0) return Object.is(x, -0) ? -Infinity : Infinity;
  if (!Number.isFinite(x)) return Number.isNaN(x) ? NaN : 0;

  const ix = f2u(x);
  const sign = ix & SIGN_MASK_U32;
  const axBits = ix & ~SIGN_MASK_U32;
  const ax = u2f(axBits);

  // Bit-trick initial guess around 1.0 (0x3f800000)
  const guessBits = ((0x7f000000 - axBits) + ((axBits & MANTISSA_MASK_U32) >>> 3)) >>> 0;
  let y = u2f(guessBits);

  // Newton-Raphson refinement: y_{n+1} = y_n * (2 - ax * y_n)
  for (let i = 0; i < newtonSteps; i++) {
    y = y * (2 - ax * y);
  }

  return u2f((f2u(y) & ~SIGN_MASK_U32) | sign);
}

export function fdiv_fast(a: number, b: number, newtonSteps = 1): number {
  return a * finv_fast(b, newtonSteps);
}

export function fsqrt_fast(x: number): number {
  if (x < 0 || Number.isNaN(x)) return NaN;
  if (x === 0) return x;
  if (!Number.isFinite(x)) return Infinity;

  const ix = f2u(x);
  const mantissaCorr = (ix & MANTISSA_MASK_U32) >>> 5;
  // Halves biased exponent cleanly around 1.0 (0x3f800000)
  const bits = (((ix >>> 1) + 0x1fc00000) + mantissaCorr) >>> 0;
  return u2f(bits);
}

export function frsqrt_fast(x: number, newtonSteps = 1): number {
  if (x < 0 || Number.isNaN(x)) return NaN;
  if (x === 0) return Infinity;
  if (!Number.isFinite(x)) return 0;

  const ix = f2u(x);
  // 0x5f3759df initial guess for 1 / sqrt(x)
  let y = u2f((0x5f3759df - (ix >>> 1)) >>> 0);

  // Newton-Raphson refinement: y_{n+1} = y_n * (1.5 - 0.5 * x * y_n^2)
  for (let i = 0; i < newtonSteps; i++) {
    y = y * (1.5 - 0.5 * x * y * y);
  }

  return y;
}

export function fcos_fast(x: number): number {
  const w = wrapPi(x);
  const x2 = w * w;
  return 1.0 + x2 * (-0.5 + x2 * (0.04166652 + x2 * -0.0013854855));
}

export function fsine_fast(x: number, extraPrecision = false): number {
  const w = wrapPi(x);
  const b = 4 / PI;
  const c = -4 / (PI * PI);
  let y = b * w + c * w * Math.abs(w);
  if (extraPrecision) {
    const p = 0.225;
    y = p * (y * Math.abs(y) - y) + y;
  }
  return y;
}

export function ftan_fast(x: number): number {
  const c = fcos_fast(x);
  if (Math.abs(c) < 1e-7) {
    return fsine_fast(x) >= 0 ? Infinity : -Infinity;
  }
  return fsine_fast(x) / c;
}

/*
const PI: number = 3.14159265359;

export function f2u(x: number): number {
  const u: number = Number.MAX_SAFE_INTEGER & x;
  return u;
}

export function u2f(u: number): number {
  const x: number = u;
  return x;
}

export function fmul_fast(a: number, b: number): number {
  const ia: number = f2u(a);
  const ib: number = f2u(b);
  const uiA = new Uint32Array(1);
  const uiB = new Uint32Array(1);
  uiA[0]=0x007FFFFF;
  uiB[0]=ia^ib; 
  //return u2f((ia + ib - 0x3F800000) + (((ia ^ ib) & 0x007FFFFFu) >> 4));
  return u2f((ia + ib - 0x3F800000) + ((uiA[0] & uiB[0]) >> 4));
}

export function fdiv_fast(a: number, b: number): number {
  const ia: number = f2u(a);
  const ib: number = f2u(b);
  const uiA = new Uint32Array(1);
  const uiB = new Uint32Array(1);
  uiA[0]=0x007FFFFF;
  uiB[0]=ia^ib;
  //return u2f((ia - ib + 0x3F800000) - (((ia ^ ib) & 0x007FFFFFu) >> 4));
  return u2f((ia - ib + 0x3F800000) - ((uiA[0] & uiB[0]) >> 4));
}

export function finv_fast(x: number): number {
  const ix: number = f2u(x);
  const uiA = new Uint32Array(1);
  uiA[0] = 0x007FFFFF;
  //return u2f((0x7F000000 - ix) + ((ix & 0x007FFFFFu) >> 3));
  return u2f((0x7F000000 - ix) + ((ix & uiA[0]) >> 3));
}

export function fsqrt_fast(x: number): number {
  const ix: number = f2u(x);
  const uiA = new Uint32Array(1);
  uiA[0] = 0x007FFFFF;
  return u2f((ix >> 1) + 0x1FC00000 + ((ix & uiA[0]) >> 5));
  //return u2f((ix >> 1) + 0x1FC00000 + ((ix & 0x007FFFFFu) >> 5));
}

export function frsqrt_fast(x: number): number {
  const ix: number = f2u(x);
  const uiA = new Uint32Array(1);
  uiA[0] = 0x007FFFFF;
  return u2f((0x5F400000 - (ix >> 1)) + ((ix & uiA[0]) >> 4));
  //return u2f((0x5F400000 - (ix >> 1)) + ((ix & 0x007FFFFFu) >> 4));
}

export function fcos_fast(x: number): number {
  const x2: number = fmul_fast(x, x);
  return 1.0 + fmul_fast(x2, (-0.5 + fmul_fast(x2, (0.04166652 + fmul_fast(-0.0013854855, x2)))));
  //return 1.0 + x2 * (-0.5 + x2 * (0.04166652 + fmul_fast(-0.0013854855, x2)));
}


export function fsine_fast(x: number): number {
  const B: number = fdiv_fast(4,PI);
  //const B: number = 4 / PI;
  const C: number = fdiv_fast(-4 , fmul_fast(PI, PI));
  //const C: number = -4 / (PI * PI);

  //let y: number = B * x + C * x * Math.abs(x);
  let y: number = fmul_fast(B, x) + fmul_fast(fmul_fast(C , x), Math.abs(x));

  // #ifdef EXTRA_PRECISION
  //   const float Q = 0.775;
  //   const float P = 0.225;

  //   y = P * (y * abs(y) - y) + y;   // Q * y + P * y * abs(y)
  // #endif

  return y;
}
export function ftan_fast(x:number): number {
  let y1: number = fsine_fast(x);
  let y2: number = fcos_fast(x);
  return fdiv_fast(y1,y2); 
}
*/
