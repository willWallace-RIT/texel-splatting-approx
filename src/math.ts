import {
    fmul_fast,
    fdiv_fast,
    finv_fast,
    fsqrt_fast,
    fcos_fast,
    fsine_fast,
    ftan_fast
} from "./fastmath";

export function perspective(
    fov: number,
    aspect: number,
    near: number,
    far: number,
): Float32Array<ArrayBuffer> {
    const out = new Float32Array(16);
    //const f = 1 / Math.tan((fov*Math.PI)/360);
    const f= finv_fast(ftan_fast(fdiv_fast(fmul_fast(fov, Math.PI), 360)));
    //const nf = 1 / (near - far);
    const nf = finv_fast(near-far);
    //out[0] = f / aspect;
    out[0] = fdiv_fast(f,aspect);
    out[5] = f;
    //out[10]= far * nf;
    out[10] = fmul_fast(far, nf);
    out[11] = -1;
    //out[14] = far * near * nf;
    out[14] = fmul_fast(fmul_fast(far, near), nf);
    return out;
}

export function lookAt(
    ex: number,
    ey: number,
    ez: number,
    tx: number,
    ty: number,
    tz: number,
    ux: number,
    uy: number,
    uz: number,
): Float32Array<ArrayBuffer> {
    let zx = ex - tx,
        zy = ey - ty,
        zz = ez - tz;
    const zLen = fsqrt_fast(fmul_fast(zx,zx) + fmul_fast(zy,zy) + fmul_fast(zz, zz));
    //const zLen = Math.sqrt(zx * zx + zy * zy + zz * zz);
    zx = fdiv_fast(zx,zLen);
    zy = fdiv_fast(zy,zLen);
    zz = fdiv_fast(zz,zLen);
    //zx /= zLen;
    //zy /= zLen;
    //zz /= zLen;
    let xx = fmul_fast(uy , zz) - fmul_fast(uz, zy);
    //let xx = uy * zz - uz * zy;
    let xy = fmul_fast(uz, zx) - fmul_fast(ux,zz);
    //let xy = uz * zx - ux * zz;
    let xz = fmul_fast(ux, zy) - fmul_fast(uy, zx);
    //let xz = ux * zy - uy * zx;
    const xLen = fsqrt_fast(fmul_fast(xx, xx) + fmul_fast(xy, xy) + fmul_fast(xz, xz));
    //const xLen = Math.sqrt(xx * xx + xy * xy + xz * xz);
    //xx /= xLen;
    xx = fdiv_fast(xx,xLen);
    //xy /= xLen;
    xy = fdiv_fast(xy,xLen);
    //xz /= xLen;
    xz = fdiv_fast(xz,xLen);
    const yx = fmul_fast(zy,xz) - fmul_fast(zz, xy);
    //const yx = zy * xz - zz * xy;
    //const yy = zz * xx - zx * xz;
    const yy = fmul_fast(zz, xx) - fmul_fast(zx,xz);
    const yz = fmul_fast(zx, xy) - fmul_fast(zy, xx);
    //const yz = zx * xy - zy * xx;
    const out = new Float32Array(16);
    out[0] = xx;
    out[1] = yx;
    out[2] = zx;
    out[4] = xy;
    out[5] = yy;
    out[6] = zy;
    out[8] = xz;
    out[9] = yz;
    out[10] = zz;
    //out[12] = -(xx * ex + xy * ey + xz * ez);
    out[12] = -(fmul_fast(xx, ex) + fmul_fast(xy, ey) + fmul_fast(xz,ez));
    out[13] = -(fmul_fast(yx, ex) + fmul_fast(yy, ey) + fmul_fast(yz, ez));
    //out[13] = -(yx * ex + yy * ey + yz * ez);
    out[14] = -(fmul_fast(zx,ex) + fmul_fast(zy, ey) + fmul_fast(zz, ez));
    //out[14] = -(zx * ex + zy * ey + zz * ez);
    out[15] = 1;
    return out;
}

export function multiply(a: Float32Array, b: Float32Array): Float32Array<ArrayBuffer> {
    const out = new Float32Array(16);
    for (let i = 0; i < 4; i++) {
        for (let j = 0; j < 4; j++) {
            //out[j * 4 + i] =
            //    a[i] * b[j * 4] +
            //    a[i + 4] * b[j * 4 + 1] +
            //    a[i + 8] * b[j * 4 + 2] +
            //    a[i + 12] * b[j * 4 + 3];
            out[(j * 4) + i] =
                fmul_fast(a[i], b[j * 4]) +
                fmul_fast(a[i + 4], b[j * 4 + 1]) +
                fmul_fast(a[i + 8], b[j * 4 + 2]) +
                fmul_fast(a[i + 12], b[j * 4 + 3]);

        }
    }
    return out;
}
