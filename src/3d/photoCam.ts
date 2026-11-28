import * as THREE from 'three';

/** Solves the 3x3 homography (h33 = 1) mapping src[i] -> dst[i] for 4 point pairs. */
export function solveHomography(src: number[][], dst: number[][]): number[] | null {
  const A: number[][] = [];
  for (let i = 0; i < 4; i++) {
    const [x, y] = src[i], [u, v] = dst[i];
    A.push([x, y, 1, 0, 0, 0, -u * x, -u * y, u]);
    A.push([0, 0, 0, x, y, 1, -v * x, -v * y, v]);
  }
  const n = 8;
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
    [A[c], A[p]] = [A[p], A[c]];
    const d = A[c][c]; if (Math.abs(d) < 1e-9) return null;
    for (let k = c; k <= n; k++) A[c][k] /= d;
    for (let r = 0; r < n; r++) if (r !== c) { const f = A[r][c]; for (let k = c; k <= n; k++) A[r][k] -= f * A[c][k]; }
  }
  return [...A.map((r) => r[n]), 1];
}

/**
 * Recovers a perspective camera from the 4 wall corners marked on the photo, so that the wall rectangle
 * (W x H cm, z = 0, y up) lands exactly on those corners. corners: TL, TR, BR, BL in 0..1 image coordinates.
 */
export function cameraFromCorners(
  cam: THREE.PerspectiveCamera, corners: number[][], W: number, H: number, imgW: number, imgH: number, fovDeg: number,
): boolean {
  const src = [[0, H], [W, H], [W, 0], [0, 0]];
  const dst = corners.map(([u, v]) => [u * imgW, v * imgH]);
  const h = solveHomography(src, dst); if (!h) return false;
  const f = imgH / 2 / Math.tan((fovDeg * Math.PI) / 360), cx = imgW / 2, cy = imgH / 2;
  const kinv = (a: number, b: number, c: number) => new THREE.Vector3((a - cx * c) / f, (b - cy * c) / f, c);
  const c1 = kinv(h[0], h[3], h[6]), c2 = kinv(h[1], h[4], h[7]), c3 = kinv(h[2], h[5], h[8]);
  const lam = 2 / (c1.length() + c2.length());
  let r1 = c1.multiplyScalar(lam), r2 = c2.multiplyScalar(lam), t = c3.multiplyScalar(lam);
  if (t.z < 0) { r1 = r1.negate(); r2 = r2.negate(); t = t.negate(); }
  r1.normalize(); r2.sub(r1.clone().multiplyScalar(r1.dot(r2))).normalize();
  const r3 = new THREE.Vector3().crossVectors(r1, r2);
  const xcv = new THREE.Vector3(r1.x, r2.x, r3.x), ycv = new THREE.Vector3(r1.y, r2.y, r3.y), zcv = new THREE.Vector3(r1.z, r2.z, r3.z);
  const C = new THREE.Vector3().addScaledVector(r1, -t.x).addScaledVector(r2, -t.y).addScaledVector(r3, -t.z);
  const m = new THREE.Matrix4().makeBasis(xcv, ycv.clone().negate(), zcv.clone().negate());
  cam.position.copy(C); cam.quaternion.setFromRotationMatrix(m);
  cam.fov = fovDeg; cam.aspect = imgW / imgH; cam.near = 1; cam.far = 50000; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
  return true;
}
