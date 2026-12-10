/**
 * Pure TypeScript ISO/IEC 18004 QR Code encoder (Byte mode, Error Correction
 * Level H) and Madgrades-themed SVG renderer.
 *
 * Uses Error Correction Level H (~30% recovery) so the centered Madgrades "M"
 * badge scans reliably on phone cameras. Modules are connected with rounded
 * free corners while keeping alignment squares crisp so dim captures decode
 * cleanly.
 */

export interface QrMatrix {
  readonly version: number;
  readonly size: number;
  readonly dark: (row: number, col: number) => boolean;
}

/**
 * ISO/IEC 18004 Table 9 for Error Correction Level H, versions 1 to 20.
 * Tuple: [ecPerBlock, g1Blocks, g1Data, g2Blocks, g2Data].
 */
const ecTableH: readonly (readonly [number, number, number, number, number])[] =
  [
    [17, 1, 9, 0, 0], // v1
    [28, 1, 16, 0, 0], // v2
    [22, 2, 13, 0, 0], // v3
    [16, 4, 9, 0, 0], // v4
    [22, 2, 11, 2, 12], // v5
    [28, 4, 15, 0, 0], // v6
    [26, 4, 13, 1, 14], // v7
    [26, 4, 14, 2, 15], // v8
    [24, 4, 12, 4, 13], // v9
    [28, 6, 15, 2, 16], // v10
    [24, 3, 12, 8, 13], // v11
    [28, 7, 14, 4, 15], // v12
    [22, 12, 11, 4, 12], // v13
    [24, 11, 12, 5, 13], // v14
    [24, 11, 12, 7, 13], // v15
    [30, 3, 15, 13, 16], // v16
    [28, 2, 14, 17, 15], // v17
    [28, 2, 14, 19, 15], // v18
    [26, 9, 13, 16, 14], // v19
    [28, 15, 15, 10, 16], // v20
  ];

const gfExp = new Uint8Array(512);
const gfLog = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    gfExp[i] = x;
    gfLog[x] = i;
    x <<= 1;
    if ((x & 0x100) !== 0) {
      x ^= 0x11d;
    }
  }
  for (let i = 255; i < 512; i++) {
    gfExp[i] = gfExp[i - 255] ?? 0;
  }
})();

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) {
    return 0;
  }
  return gfExp[(gfLog[a] ?? 0) + (gfLog[b] ?? 0)] ?? 0;
}

function rsGenerator(degree: number): Uint8Array {
  let poly = new Uint8Array([1]);
  for (let i = 0; i < degree; i++) {
    const next = new Uint8Array(poly.length + 1);
    const factor = gfExp[i] ?? 1;
    for (let j = 0; j < poly.length; j++) {
      const coeff = poly[j] ?? 0;
      next[j] = (next[j] ?? 0) ^ coeff;
      next[j + 1] = (next[j + 1] ?? 0) ^ gfMul(coeff, factor);
    }
    poly = next;
  }
  return poly;
}

function rsRemainder(data: Uint8Array, ecLen: number): Uint8Array {
  const gen = rsGenerator(ecLen);
  const rem = new Uint8Array(ecLen);
  for (const byte of data) {
    const factor = byte ^ (rem[0] ?? 0);
    rem.copyWithin(0, 1);
    rem[ecLen - 1] = 0;
    if (factor !== 0) {
      for (let i = 0; i < ecLen; i++) {
        rem[i] = (rem[i] ?? 0) ^ gfMul(gen[i + 1] ?? 0, factor);
      }
    }
  }
  return rem;
}

/** Alignment square centers as [row, col] for a QR version. */
export function alignmentCenters(version: number): readonly [number, number][] {
  if (version < 2) {
    return [];
  }
  const count = Math.floor(version / 7) + 2;
  const size = version * 4 + 17;
  const step =
    size === 145 ? 26 : Math.ceil((size - 13) / (2 * count - 2)) * 2;
  const coords: number[] = [size - 7];
  for (let i = 1; i < count - 1; i++) {
    coords.push((coords[i - 1] ?? 0) - step);
  }
  coords.push(6);
  coords.reverse();

  const last = coords.length - 1;
  const centers: [number, number][] = [];
  coords.forEach((row, i) => {
    coords.forEach((col, j) => {
      const underEye =
        (i === 0 && j === 0) ||
        (i === 0 && j === last) ||
        (i === last && j === 0);
      if (!underEye) {
        centers.push([row, col]);
      }
    });
  });
  return centers;
}

function chooseVersion(byteLength: number): number {
  for (let v = 1; v <= ecTableH.length; v++) {
    const entry = ecTableH[v - 1];
    if (entry === undefined) {
      continue;
    }
    const [, g1b, g1d, g2b, g2d] = entry;
    const capacityBytes = g1b * g1d + g2b * g2d;
    const countBits = v <= 9 ? 8 : 16;
    const headerBits = 4 + countBits;
    const maxDataBytes = Math.floor((capacityBytes * 8 - headerBits) / 8);
    if (byteLength <= maxDataBytes) {
      return v;
    }
  }
  throw new Error(`QR payload too long (${String(byteLength)} bytes)`);
}

function encodeCodewords(bytes: Uint8Array, version: number): Uint8Array {
  const entry = ecTableH[version - 1];
  if (entry === undefined) {
    throw new Error(`Unsupported QR version ${String(version)}`);
  }
  const [ecPerBlock, g1b, g1d, g2b, g2d] = entry;
  const totalData = g1b * g1d + g2b * g2d;
  const countBits = version <= 9 ? 8 : 16;

  const bits: number[] = [];
  const pushBits = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i--) {
      bits.push((val >>> i) & 1);
    }
  };

  pushBits(0b0100, 4); // Byte mode
  pushBits(bytes.length, countBits);
  for (const b of bytes) {
    pushBits(b, 8);
  }
  const maxBits = totalData * 8;
  const termLen = Math.min(4, maxBits - bits.length);
  pushBits(0, termLen);
  while (bits.length % 8 !== 0) {
    bits.push(0);
  }

  const data = new Uint8Array(totalData);
  let byteIdx = 0;
  for (let i = 0; i < bits.length; i += 8) {
    let val = 0;
    for (let b = 0; b < 8; b++) {
      val = (val << 1) | (bits[i + b] ?? 0);
    }
    data[byteIdx++] = val;
  }
  const padBytes = [0xec, 0x11];
  let padIdx = 0;
  while (byteIdx < totalData) {
    data[byteIdx++] = padBytes[padIdx % 2] ?? 0xec;
    padIdx++;
  }

  const dataBlocks: Uint8Array[] = [];
  const ecBlocks: Uint8Array[] = [];
  let offset = 0;
  for (let i = 0; i < g1b; i++) {
    const block = data.slice(offset, offset + g1d);
    offset += g1d;
    dataBlocks.push(block);
    ecBlocks.push(rsRemainder(block, ecPerBlock));
  }
  for (let i = 0; i < g2b; i++) {
    const block = data.slice(offset, offset + g2d);
    offset += g2d;
    dataBlocks.push(block);
    ecBlocks.push(rsRemainder(block, ecPerBlock));
  }

  const totalBlocks = g1b + g2b;
  const result = new Uint8Array(totalData + totalBlocks * ecPerBlock);
  let out = 0;
  const maxDataLen = Math.max(g1d, g2d);
  for (let i = 0; i < maxDataLen; i++) {
    for (const block of dataBlocks) {
      if (i < block.length) {
        result[out++] = block[i] ?? 0;
      }
    }
  }
  for (let i = 0; i < ecPerBlock; i++) {
    for (const block of ecBlocks) {
      result[out++] = block[i] ?? 0;
    }
  }
  return result;
}

function formatInfoBits(mask: number): number {
  // Error correction level H indicator is 0b10.
  const data = (0b10 << 3) | (mask & 7);
  let rem = data << 10;
  for (let i = 4; i >= 0; i--) {
    if ((rem & (1 << (i + 10))) !== 0) {
      rem ^= 0x537 << i;
    }
  }
  return ((data << 10) | rem) ^ 0x5412;
}

function versionInfoBits(version: number): number {
  let rem = version << 12;
  for (let i = 5; i >= 0; i--) {
    if ((rem & (1 << (i + 12))) !== 0) {
      rem ^= 0x1f25 << i;
    }
  }
  return (version << 12) | rem;
}

function maskBit(mask: number, row: number, col: number): boolean {
  switch (mask) {
    case 0:
      return (row + col) % 2 === 0;
    case 1:
      return row % 2 === 0;
    case 2:
      return col % 3 === 0;
    case 3:
      return (row + col) % 3 === 0;
    case 4:
      return (Math.floor(row / 2) + Math.floor(col / 3)) % 2 === 0;
    case 5:
      return ((row * col) % 2) + ((row * col) % 3) === 0;
    case 6:
      return (((row * col) % 2) + ((row * col) % 3)) % 2 === 0;
    default:
      return (((row + col) % 2) + ((row * col) % 3)) % 2 === 0;
  }
}

function penaltyScore(modules: Uint8Array, size: number): number {
  const at = (r: number, c: number) => modules[r * size + c] === 1;
  let score = 0;

  // Rule 1: 5+ consecutive same-color modules in rows and columns.
  for (let r = 0; r < size; r++) {
    let runColor = at(r, 0);
    let runLen = 1;
    for (let c = 1; c < size; c++) {
      const cur = at(r, c);
      if (cur === runColor) {
        runLen++;
        if (runLen === 5) {
          score += 3;
        } else if (runLen > 5) {
          score += 1;
        }
      } else {
        runColor = cur;
        runLen = 1;
      }
    }
  }
  for (let c = 0; c < size; c++) {
    let runColor = at(0, c);
    let runLen = 1;
    for (let r = 1; r < size; r++) {
      const cur = at(r, c);
      if (cur === runColor) {
        runLen++;
        if (runLen === 5) {
          score += 3;
        } else if (runLen > 5) {
          score += 1;
        }
      } else {
        runColor = cur;
        runLen = 1;
      }
    }
  }

  // Rule 2: 2x2 blocks of same color.
  for (let r = 0; r < size - 1; r++) {
    for (let c = 0; c < size - 1; c++) {
      const v = at(r, c);
      if (v === at(r, c + 1) && v === at(r + 1, c) && v === at(r + 1, c + 1)) {
        score += 3;
      }
    }
  }

  // Rule 3: finder-like 1:1:3:1:1 patterns with 4 light modules on either side.
  const p1 = [1, 0, 1, 1, 1, 0, 1, 0, 0, 0, 0];
  const p2 = [0, 0, 0, 0, 1, 0, 1, 1, 1, 0, 1];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c <= size - 11; c++) {
      let m1 = true;
      let m2 = true;
      for (let k = 0; k < 11; k++) {
        const bit = at(r, c + k) ? 1 : 0;
        if (bit !== p1[k]) m1 = false;
        if (bit !== p2[k]) m2 = false;
      }
      if (m1 || m2) score += 40;
    }
  }
  for (let c = 0; c < size; c++) {
    for (let r = 0; r <= size - 11; r++) {
      let m1 = true;
      let m2 = true;
      for (let k = 0; k < 11; k++) {
        const bit = at(r + k, c) ? 1 : 0;
        if (bit !== p1[k]) m1 = false;
        if (bit !== p2[k]) m2 = false;
      }
      if (m1 || m2) score += 40;
    }
  }

  // Rule 4: balance of dark modules around 50%.
  let dark = 0;
  for (const m of modules) {
    if (m === 1) dark++;
  }
  const total = size * size;
  const deviation = Math.abs(Math.floor((dark * 100) / total) - 50);
  score += Math.floor(deviation / 5) * 10;

  return score;
}

/** Encodes a UTF-8 string into an ISO/IEC 18004 QR Code matrix at EC Level H. */
export function encodeQrMatrix(text: string): QrMatrix {
  const bytes = new TextEncoder().encode(text);
  const version = chooseVersion(bytes.length);
  const size = version * 4 + 17;
  const codewords = encodeCodewords(bytes, version);

  const isFunction = new Uint8Array(size * size);
  const baseModules = new Uint8Array(size * size);

  const setFn = (r: number, c: number, dark: boolean) => {
    if (r < 0 || c < 0 || r >= size || c >= size) {
      return;
    }
    const idx = r * size + c;
    isFunction[idx] = 1;
    baseModules[idx] = dark ? 1 : 0;
  };

  // Three 7x7 finder patterns with 1-module separators.
  const drawFinder = (r0: number, c0: number) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const r = r0 + dr;
        const c = c0 + dc;
        if (r < 0 || c < 0 || r >= size || c >= size) continue;
        const dist = Math.max(Math.abs(dr - 3), Math.abs(dc - 3));
        setFn(r, c, dist !== 2 && dist !== 4);
      }
    }
  };
  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  // Timing patterns.
  for (let i = 8; i < size - 8; i++) {
    setFn(6, i, i % 2 === 0);
    setFn(i, 6, i % 2 === 0);
  }

  // Alignment patterns.
  for (const [ar, ac] of alignmentCenters(version)) {
    for (let dr = -2; dr <= 2; dr++) {
      for (let dc = -2; dc <= 2; dc++) {
        const dist = Math.max(Math.abs(dr), Math.abs(dc));
        setFn(ar + dr, ac + dc, dist !== 1);
      }
    }
  }

  // Reserve format info areas and fixed dark module.
  for (let i = 0; i < 9; i++) {
    if (i !== 6) {
      setFn(8, i, false);
      setFn(i, 8, false);
    }
  }
  for (let i = 0; i < 8; i++) {
    setFn(8, size - 1 - i, false);
    setFn(size - 1 - i, 8, false);
  }
  setFn(size - 8, 8, true);

  // Version info blocks (versions >= 7).
  if (version >= 7) {
    const vBits = versionInfoBits(version);
    for (let i = 0; i < 18; i++) {
      const dark = ((vBits >>> i) & 1) === 1;
      const r = Math.floor(i / 3);
      const c = size - 11 + (i % 3);
      setFn(r, c, dark);
      setFn(c, r, dark);
    }
  }

  // Place data bits in upward/downward 2-column zig-zag.
  let bitIdx = 0;
  const totalBits = codewords.length * 8;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) {
      right = 5;
    }
    const upward = ((right + 1) & 2) === 0;
    for (let step = 0; step < size; step++) {
      const r = upward ? size - 1 - step : step;
      for (let j = 0; j < 2; j++) {
        const c = right - j;
        const idx = r * size + c;
        if (isFunction[idx] === 1) {
          continue;
        }
        let dark = false;
        if (bitIdx < totalBits) {
          const byte = codewords[bitIdx >>> 3] ?? 0;
          dark = ((byte >>> (7 - (bitIdx & 7))) & 1) === 1;
          bitIdx++;
        }
        baseModules[idx] = dark ? 1 : 0;
      }
    }
  }

  // Evaluate all 8 masks and select the lowest-penalty pattern.
  let bestScore = Number.POSITIVE_INFINITY;
  let bestModules = new Uint8Array(size * size);

  const writeFormat = (target: Uint8Array, mask: number) => {
    const bits = formatInfoBits(mask);
    const bit = (i: number) => ((bits >>> i) & 1) as 0 | 1;
    // Around top-left finder (bits 14 down to 0).
    for (let i = 0; i <= 5; i++) {
      target[8 * size + i] = bit(14 - i);
    }
    target[8 * size + 7] = bit(8);
    target[8 * size + 8] = bit(7);
    target[7 * size + 8] = bit(6);
    for (let i = 0; i <= 5; i++) {
      target[(5 - i) * size + 8] = bit(5 - i);
    }
    // Bottom-left and top-right.
    for (let i = 0; i <= 6; i++) {
      target[(size - 1 - i) * size + 8] = bit(14 - i);
    }
    for (let i = 0; i <= 7; i++) {
      target[8 * size + (size - 8 + i)] = bit(7 - i);
    }
  };

  for (let mask = 0; mask < 8; mask++) {
    const candidate = new Uint8Array(baseModules);
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const idx = r * size + c;
        if (isFunction[idx] === 0 && maskBit(mask, r, c)) {
          candidate[idx] = (candidate[idx] ?? 0) ^ 1;
        }
      }
    }
    writeFormat(candidate, mask);
    const score = penaltyScore(candidate, size);
    if (score < bestScore) {
      bestScore = score;
      bestModules = candidate;
    }
  }

  return {
    version,
    size,
    dark: (row, col) => bestModules[row * size + col] === 1,
  };
}

/** True for the three 7x7 finder eyes drawn separately with rounded corners. */
export function isFinder(row: number, col: number, size: number): boolean {
  const inBox = (r0: number, c0: number) =>
    row >= r0 && row < r0 + 7 && col >= c0 && col < c0 + 7;
  return inBox(0, 0) || inBox(0, size - 7) || inBox(size - 7, 0);
}

/** Odd-sized centered logo box so it sits symmetrically over the center module. */
export function logoBox(
  size: number,
  fraction = 0.22,
): { readonly start: number; readonly side: number } {
  const side = Math.ceil(size * fraction) | 1;
  return { start: (size - side) / 2, side };
}

/** Whether a module sits inside the cleared center badge plus 1-module margin. */
export function isUnderLogo(
  row: number,
  col: number,
  logo: { readonly start: number; readonly side: number },
): boolean {
  const first = logo.start - 1;
  const last = logo.start + logo.side;
  return row >= first && row <= last && col >= first && col <= last;
}

const cornerRadius = 0.4;
const quietModules = 3;

/** Official Madgrades "m" mark path (viewBox 0 0 400 400). */
const madgradesLogoPath =
  "M179.5.6C144.7 4.3 97 23.1 78.8 40.2C78.1 40.9 75.7 42.8 73.5 44.5C68.1 48.5 50.2 66.3 45.4 72.5C43.3 75.2 40.9 78.1 40.2 78.8C25.8 94.1 8.5 134.3 2.3 166.7C-.1 179.2-.1 220.8 2.3 233.2C5.8 251.8 11.7 271.6 13.6 271.4C14.1 271.4 23.5 259.9 34.5 245.9C153.2 94.8 162.4 83.6 176.9 74C185.9 68 203.7 72.1 214.8 82.7C220.2 87.8 220.4 83.8 212 129.5C202.7 180.3 200.3 201.3 203 208.4C206.6 217.9 226.2 200.1 269 148.5C284 130.3 300.7 111.1 306 105.8L315.7 96 320.9 96C330.1 96 346.4 102.5 351.9 108.4C354.6 111.3 355 107.1 347.5 155C334.5 237.3 333.8 247.4 341.3 251.5C348.4 255.3 359.4 252.2 378.2 241.2C384.6 237.4 391.7 233.8 393.9 233C399.2 231.3 399.5 229.3 399.4 199C399.3 169.2 397.5 158.1 388.3 131.6C382.7 115.7 366.8 86.3 359.8 78.8C359.1 78.1 356.7 75.2 354.6 72.5C349.8 66.3 331.9 48.5 326.5 44.5C324.3 42.8 321.9 40.9 321.2 40.2C294 14.5 226.6-4.4 179.5.6M102.9 231.8C78.8 261.5 59.3 284.7 40.7 306C37.6 309.6 35 312.9 35 313.3C35 314 39.5 320.5 41 322C41.3 322.3 42.8 324.3 44.4 326.5C48.2 331.7 68.3 351.7 73.5 355.6C75.7 357.2 78.1 359.1 78.8 359.8C102.9 382.5 154.5 399.5 200 399.5C245.5 399.5 297.1 382.5 321.2 359.8C321.9 359.1 324.3 357.2 326.5 355.5C331.9 351.5 349.8 333.7 354.6 327.5C356.7 324.8 359 321.9 359.7 321.2C364.7 315.9 383.9 282.8 380.9 284.5C380.1 285 377 287 374 289C345 308.5 312.2 315.5 295.9 305.7C278.9 295.5 274.6 270.8 281.4 223.5C282.2 218 283.2 211 283.5 208L284.2 202.5 267.8 219.5C235.1 253.3 193.2 289.7 179.3 296.6C170.8 300.8 146.2 296.6 132.6 288.6C123 283 122.7 263.9 131.4 201.2C132.2 195.9 131.5 196.7 102.9 231.8";

function modulePath(
  x: number,
  y: number,
  tl: number,
  tr: number,
  br: number,
  bl: number,
): string {
  const arc = (r: number, toX: number, toY: number) =>
    r === 0 ? "" : `A${r} ${r} 0 0 1 ${toX} ${toY}`;
  return (
    `M${x + tl} ${y}` +
    `H${x + 1 - tr}${arc(tr, x + 1, y + tr)}` +
    `V${y + 1 - br}${arc(br, x + 1 - br, y + 1)}` +
    `H${x + bl}${arc(bl, x, y + 1 - bl)}` +
    `V${y + tl}${arc(tl, x + tl, y)}Z`
  );
}

/** Builds one SVG path for all dark data modules outside the eyes and center badge. */
export function modulesPath(
  matrix: QrMatrix,
  logo: { readonly start: number; readonly side: number },
): string {
  const n = matrix.size;
  const drawn = (r: number, c: number) =>
    r >= 0 &&
    c >= 0 &&
    r < n &&
    c < n &&
    matrix.dark(r, c) &&
    !isFinder(r, c, n) &&
    !isUnderLogo(r, c, logo);
  const alignment = alignmentCenters(matrix.version);
  const inAlignment = (r: number, c: number) =>
    alignment.some(([ar, ac]) => Math.abs(r - ar) <= 2 && Math.abs(c - ac) <= 2);

  const parts: string[] = [];
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (!drawn(r, c)) {
        continue;
      }
      const k = inAlignment(r, c) ? 0 : cornerRadius;
      const up = drawn(r - 1, c);
      const down = drawn(r + 1, c);
      const left = drawn(r, c - 1);
      const right = drawn(r, c + 1);
      parts.push(
        modulePath(
          c,
          r,
          !up && !left ? k : 0,
          !up && !right ? k : 0,
          !down && !right ? k : 0,
          !down && !left ? k : 0,
        ),
      );
    }
  }
  return parts.join("");
}

/**
 * Renders a Madgrades-themed QR code SVG string using theme custom properties
 * (`--color-qr-bg`, `--color-qr-ink`, `--color-qr-eye`) so scanners read dark
 * modules on a crisp white quiet-zone card in both light and dark modes.
 */
export function renderMadgradesQrSvg(
  url: string,
  options?: { readonly size?: number | undefined; readonly label?: string | undefined },
): string {
  const matrix = encodeQrMatrix(url);
  const n = matrix.size;
  const logo = logoBox(n);
  const svgSize = options?.size ?? 200;
  const viewSize = n + quietModules * 2;
  const badgeStart = logo.start - 1;
  const badgeSide = logo.side + 2;
  const badgeRadius = Number((badgeSide * 0.26).toFixed(2));
  const markSize = logo.side * 0.88;
  const markOffset = (n - markSize) / 2;
  const markScale = markSize / 400;

  const eye = (x: number, y: number) =>
    `<g>` +
    `<rect x="${x + 0.5}" y="${y + 0.5}" width="6" height="6" rx="1.8" fill="none" stroke="var(--color-qr-eye)" stroke-width="1"/>` +
    `<rect x="${x + 2}" y="${y + 2}" width="3" height="3" rx="0.85" fill="var(--color-qr-eye)"/>` +
    `</g>`;

  const labelAttr =
    options?.label === undefined
      ? `aria-hidden="true"`
      : `role="img" aria-label="${options.label.replace(/"/g, "&quot;")}"`;

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-quietModules} ${-quietModules} ${viewSize} ${viewSize}" width="${svgSize}" height="${svgSize}" ${labelAttr}>` +
    `<rect x="${-quietModules}" y="${-quietModules}" width="${viewSize}" height="${viewSize}" fill="var(--color-qr-bg)"/>` +
    `<path d="${modulesPath(matrix, logo)}" fill="var(--color-qr-ink)"/>` +
    eye(0, 0) +
    eye(n - 7, 0) +
    eye(0, n - 7) +
    `<rect x="${badgeStart}" y="${badgeStart}" width="${badgeSide}" height="${badgeSide}" rx="${badgeRadius}" fill="var(--color-qr-bg)"/>` +
    `<g transform="translate(${markOffset.toFixed(3)} ${markOffset.toFixed(3)}) scale(${markScale.toFixed(5)})">` +
    `<path d="${madgradesLogoPath}" fill="var(--color-qr-ink)" fill-rule="evenodd"/>` +
    `</g>` +
    `</svg>`
  );
}
