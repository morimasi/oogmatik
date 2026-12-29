/**
 * Bağımsız, Saf Vektör SVG QR Kod Oluşturucu (ISO/IEC 18004 uyumlu).
 *
 * Sıfır harici bağımlılık ile çalışır. UTF-8 Bayt modunda (Sürüm 1–10, ECC M/L),
 * gerçek Reed-Solomon GF(256) hata düzeltme kodları, konum/zamanlama/hizalama
 * desenleri, 8 maske ceza puanlaması ve biçim bilgisi üretir.
 * Üretilen tüm QR kodlar herhangi bir akıllı telefon kamerası ile doğrudan taranabilir.
 */

export interface QRCodeOptions {
  size?: number;
  color?: string;
  backgroundColor?: string;
  margin?: number;
  title?: string;
  ecc?: 'L' | 'M';
}

/* --------------------- GF(256) & Reed-Solomon Sabitleri --------------------- */

const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);

(() => {
  let x = 1;
  for (let i = 0; i < 255; i += 1) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i += 1) {
    GF_EXP[i] = GF_EXP[i - 255];
  }
})();

const gfMul = (a: number, b: number): number => {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
};

const rsGeneratorPoly = (degree: number): Uint8Array => {
  let poly: Uint8Array = new Uint8Array([1]);
  for (let i = 0; i < degree; i += 1) {
    const next = new Uint8Array(poly.length + 1);
    const factor = GF_EXP[i];
    for (let j = 0; j < poly.length; j += 1) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], factor);
    }
    poly = next;
  }
  return poly;
};

const rsRemainder = (data: Uint8Array, ecCount: number): Uint8Array => {
  const gen = rsGeneratorPoly(ecCount);
  const res = new Uint8Array(data.length + ecCount);
  res.set(data, 0);
  for (let i = 0; i < data.length; i += 1) {
    const factor = res[i];
    if (factor !== 0) {
      for (let j = 0; j < gen.length; j += 1) {
        res[i + j] ^= gfMul(gen[j], factor);
      }
    }
  }
  return res.slice(data.length);
};

/* ------------------------- Sürüm & Kapasite Tablosu ------------------------- */

interface VersionBlockSpec {
  ecPerBlock: number;
  g1Count: number;
  g1Data: number;
  g2Count: number;
  g2Data: number;
}

interface VersionSpec {
  version: number;
  align: number[];
  M: VersionBlockSpec;
  L: VersionBlockSpec;
}

// ISO/IEC 18004 Tablo 7 & 9 — Sürüm 1..10 (ECC L ve M)
const VERSION_SPECS: VersionSpec[] = [
  { version: 1, align: [], M: { ecPerBlock: 10, g1Count: 1, g1Data: 16, g2Count: 0, g2Data: 0 }, L: { ecPerBlock: 7, g1Count: 1, g1Data: 19, g2Count: 0, g2Data: 0 } },
  { version: 2, align: [6, 18], M: { ecPerBlock: 16, g1Count: 1, g1Data: 28, g2Count: 0, g2Data: 0 }, L: { ecPerBlock: 10, g1Count: 1, g1Data: 34, g2Count: 0, g2Data: 0 } },
  { version: 3, align: [6, 22], M: { ecPerBlock: 26, g1Count: 1, g1Data: 44, g2Count: 0, g2Data: 0 }, L: { ecPerBlock: 15, g1Count: 1, g1Data: 55, g2Count: 0, g2Data: 0 } },
  { version: 4, align: [6, 26], M: { ecPerBlock: 18, g1Count: 2, g1Data: 32, g2Count: 0, g2Data: 0 }, L: { ecPerBlock: 20, g1Count: 1, g1Data: 80, g2Count: 0, g2Data: 0 } },
  { version: 5, align: [6, 30], M: { ecPerBlock: 24, g1Count: 2, g1Data: 43, g2Count: 0, g2Data: 0 }, L: { ecPerBlock: 26, g1Count: 1, g1Data: 108, g2Count: 0, g2Data: 0 } },
  { version: 6, align: [6, 34], M: { ecPerBlock: 16, g1Count: 4, g1Data: 27, g2Count: 0, g2Data: 0 }, L: { ecPerBlock: 18, g1Count: 2, g1Data: 68, g2Count: 0, g2Data: 0 } },
  { version: 7, align: [6, 22, 38], M: { ecPerBlock: 18, g1Count: 4, g1Data: 31, g2Count: 0, g2Data: 0 }, L: { ecPerBlock: 20, g1Count: 2, g1Data: 78, g2Count: 0, g2Data: 0 } },
  { version: 8, align: [6, 24, 42], M: { ecPerBlock: 22, g1Count: 2, g1Data: 38, g2Count: 2, g2Data: 39 }, L: { ecPerBlock: 24, g1Count: 2, g1Data: 97, g2Count: 0, g2Data: 0 } },
  { version: 9, align: [6, 26, 46], M: { ecPerBlock: 22, g1Count: 3, g1Data: 36, g2Count: 2, g2Data: 37 }, L: { ecPerBlock: 30, g1Count: 2, g1Data: 116, g2Count: 0, g2Data: 0 } },
  { version: 10, align: [6, 28, 50], M: { ecPerBlock: 26, g1Count: 4, g1Data: 43, g2Count: 1, g2Data: 44 }, L: { ecPerBlock: 18, g1Count: 2, g1Data: 68, g2Count: 2, g2Data: 69 } },
];

const encodeUtf8Bytes = (text: string): Uint8Array => {
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(text);
  }
  const encoded = unescape(encodeURIComponent(text));
  const out = new Uint8Array(encoded.length);
  for (let i = 0; i < encoded.length; i += 1) {
    out[i] = encoded.charCodeAt(i);
  }
  return out;
};

const totalDataCodewords = (spec: VersionBlockSpec): number =>
  spec.g1Count * spec.g1Data + spec.g2Count * spec.g2Data;

const pickVersionAndEcc = (
  byteLen: number,
  preferredEcc: 'L' | 'M'
): { spec: VersionSpec; ecc: 'L' | 'M' } => {
  const order: Array<'L' | 'M'> = preferredEcc === 'M' ? ['M', 'L'] : ['L', 'M'];
  for (const ecc of order) {
    for (const spec of VERSION_SPECS) {
      const charCountBits = spec.version <= 9 ? 8 : 16;
      const capacityBits = totalDataCodewords(spec[ecc]) * 8;
      const neededBits = 4 + charCountBits + byteLen * 8;
      if (neededBits <= capacityBits) {
        return { spec, ecc };
      }
    }
  }
  return { spec: VERSION_SPECS[VERSION_SPECS.length - 1], ecc: 'L' };
};

const buildCodewords = (payload: Uint8Array, spec: VersionSpec, ecc: 'L' | 'M'): Uint8Array => {
  const blockSpec = spec[ecc];
  const dataCapacity = totalDataCodewords(blockSpec);
  const charCountBits = spec.version <= 9 ? 8 : 16;
  const maxBytes = Math.floor((dataCapacity * 8 - 4 - charCountBits) / 8);
  const clipped = payload.slice(0, Math.max(0, maxBytes));

  const bits: number[] = [];
  const pushBits = (val: number, count: number) => {
    for (let i = count - 1; i >= 0; i -= 1) {
      bits.push((val >> i) & 1);
    }
  };

  // Mode: Byte (0100)
  pushBits(0b0100, 4);
  pushBits(clipped.length, charCountBits);
  for (let i = 0; i < clipped.length; i += 1) {
    pushBits(clipped[i], 8);
  }

  // Terminator (max 4 zero bits)
  const totalBits = dataCapacity * 8;
  const terminatorLen = Math.min(4, totalBits - bits.length);
  for (let i = 0; i < terminatorLen; i += 1) bits.push(0);
  while (bits.length % 8 !== 0) bits.push(0);

  const dataBytes = new Uint8Array(dataCapacity);
  let byteIdx = 0;
  for (let i = 0; i < bits.length; i += 8) {
    let val = 0;
    for (let b = 0; b < 8; b += 1) val = (val << 1) | bits[i + b];
    dataBytes[byteIdx++] = val;
  }

  const pads = [0xec, 0x11];
  let padIdx = 0;
  while (byteIdx < dataCapacity) {
    dataBytes[byteIdx++] = pads[padIdx % 2];
    padIdx += 1;
  }

  // Split into blocks + compute Reed-Solomon EC codewords
  const dataBlocks: Uint8Array[] = [];
  const ecBlocks: Uint8Array[] = [];
  let offset = 0;
  for (let i = 0; i < blockSpec.g1Count; i += 1) {
    const blk = dataBytes.slice(offset, offset + blockSpec.g1Data);
    offset += blockSpec.g1Data;
    dataBlocks.push(blk);
    ecBlocks.push(rsRemainder(blk, blockSpec.ecPerBlock));
  }
  for (let i = 0; i < blockSpec.g2Count; i += 1) {
    const blk = dataBytes.slice(offset, offset + blockSpec.g2Data);
    offset += blockSpec.g2Data;
    dataBlocks.push(blk);
    ecBlocks.push(rsRemainder(blk, blockSpec.ecPerBlock));
  }

  // Interleave data then EC blocks
  const result: number[] = [];
  const maxDataLen = Math.max(blockSpec.g1Data, blockSpec.g2Data);
  for (let i = 0; i < maxDataLen; i += 1) {
    for (const blk of dataBlocks) {
      if (i < blk.length) result.push(blk[i]);
    }
  }
  for (let i = 0; i < blockSpec.ecPerBlock; i += 1) {
    for (const blk of ecBlocks) {
      if (i < blk.length) result.push(blk[i]);
    }
  }

  return new Uint8Array(result);
};

/* ------------------------- Matris & Maske Yerleşimi ------------------------- */

const buildFormatBits = (ecc: 'L' | 'M', maskPattern: number): number => {
  // ECC indicator: L = 01, M = 00
  const eccBits = ecc === 'L' ? 0b01 : 0b00;
  const data = (eccBits << 3) | (maskPattern & 0b111);
  let rem = data << 10;
  const poly = 0b10100110111;
  for (let bit = 14; bit >= 10; bit -= 1) {
    if ((rem >> bit) & 1) {
      rem ^= poly << (bit - 10);
    }
  }
  return ((data << 10) | rem) ^ 0b101010000010010;
};

const VERSION_INFO_BCH: Record<number, number> = {
  7: 0x07c94,
  8: 0x085bc,
  9: 0x09a99,
  10: 0x0a4d3,
};

const evaluatePenalty = (m: boolean[][], size: number): number => {
  let penalty = 0;

  // Rule 1: 5+ same color in a row/col
  for (let r = 0; r < size; r += 1) {
    let runRow = 1;
    let runCol = 1;
    for (let c = 1; c < size; c += 1) {
      if (m[r][c] === m[r][c - 1]) {
        runRow += 1;
        if (runRow === 5) penalty += 3;
        else if (runRow > 5) penalty += 1;
      } else {
        runRow = 1;
      }
      if (m[c][r] === m[c - 1][r]) {
        runCol += 1;
        if (runCol === 5) penalty += 3;
        else if (runCol > 5) penalty += 1;
      } else {
        runCol = 1;
      }
    }
  }

  // Rule 2: 2x2 blocks
  for (let r = 0; r < size - 1; r += 1) {
    for (let c = 0; c < size - 1; c += 1) {
      const v = m[r][c];
      if (m[r][c + 1] === v && m[r + 1][c] === v && m[r + 1][c + 1] === v) {
        penalty += 3;
      }
    }
  }

  // Rule 3: finder-like patterns 10111010000 or 00001011101
  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c <= size - 11; c += 1) {
      const rowMatchA =
        m[r][c] && !m[r][c + 1] && m[r][c + 2] && m[r][c + 3] && m[r][c + 4] && !m[r][c + 5] && m[r][c + 6] && !m[r][c + 7] && !m[r][c + 8] && !m[r][c + 9] && !m[r][c + 10];
      const rowMatchB =
        !m[r][c] && !m[r][c + 1] && !m[r][c + 2] && !m[r][c + 3] && m[r][c + 4] && !m[r][c + 5] && m[r][c + 6] && m[r][c + 7] && m[r][c + 8] && !m[r][c + 9] && m[r][c + 10];
      if (rowMatchA || rowMatchB) penalty += 40;

      const colMatchA =
        m[c][r] && !m[c + 1][r] && m[c + 2][r] && m[c + 3][r] && m[c + 4][r] && !m[c + 5][r] && m[c + 6][r] && !m[c + 7][r] && !m[c + 8][r] && !m[c + 9][r] && !m[c + 10][r];
      const colMatchB =
        !m[c][r] && !m[c + 1][r] && !m[c + 2][r] && !m[c + 3][r] && m[c + 4][r] && !m[c + 5][r] && m[c + 6][r] && m[c + 7][r] && m[c + 8][r] && !m[c + 9][r] && m[c + 10][r];
      if (colMatchA || colMatchB) penalty += 40;
    }
  }

  // Rule 4: dark/total ratio deviation from 50%
  let dark = 0;
  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      if (m[r][c]) dark += 1;
    }
  }
  const pct = (dark * 100) / (size * size);
  const k = Math.floor(Math.abs(pct - 50) / 5);
  penalty += k * 10;

  return penalty;
};

const MASK_FNS: Array<(r: number, c: number) => boolean> = [
  (r, c) => (r + c) % 2 === 0,
  (r) => r % 2 === 0,
  (_r, c) => c % 3 === 0,
  (r, c) => (r + c) % 3 === 0,
  (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
  (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
  (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
  (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0,
];

export const buildQrMatrix = (
  text: string,
  preferredEcc: 'L' | 'M' = 'M'
): { matrix: boolean[][]; version: number; ecc: 'L' | 'M' } => {
  const bytes = encodeUtf8Bytes(text);
  const { spec, ecc } = pickVersionAndEcc(bytes.length, preferredEcc);
  const codewords = buildCodewords(bytes, spec, ecc);
  const size = spec.version * 4 + 17;

  const base: boolean[][] = Array.from({ length: size }, () => Array<boolean>(size).fill(false));
  const reserved: boolean[][] = Array.from({ length: size }, () => Array<boolean>(size).fill(false));

  const setFixed = (r: number, c: number, val: boolean) => {
    if (r >= 0 && r < size && c >= 0 && c < size) {
      base[r][c] = val;
      reserved[r][c] = true;
    }
  };

  // Finder patterns + 1px white separator
  const addFinder = (row: number, col: number) => {
    for (let r = -1; r <= 7; r += 1) {
      for (let c = -1; c <= 7; c += 1) {
        if (r === -1 || r === 7 || c === -1 || c === 7) {
          setFixed(row + r, col + c, false);
        } else {
          const isBorder = r === 0 || r === 6 || c === 0 || c === 6;
          const isCenter = r >= 2 && r <= 4 && c >= 2 && c <= 4;
          setFixed(row + r, col + c, isBorder || isCenter);
        }
      }
    }
  };

  addFinder(0, 0);
  addFinder(0, size - 7);
  addFinder(size - 7, 0);

  // Alignment patterns
  const alignCoords = spec.align;
  for (const ar of alignCoords) {
    for (const ac of alignCoords) {
      const overlapsFinder =
        (ar <= 8 && ac <= 8) ||
        (ar <= 8 && ac >= size - 9) ||
        (ar >= size - 9 && ac <= 8);
      if (overlapsFinder) continue;
      for (let dr = -2; dr <= 2; dr += 1) {
        for (let dc = -2; dc <= 2; dc += 1) {
          const dark = Math.abs(dr) === 2 || Math.abs(dc) === 2 || (dr === 0 && dc === 0);
          setFixed(ar + dr, ac + dc, dark);
        }
      }
    }
  }

  // Timing patterns
  for (let i = 8; i < size - 8; i += 1) {
    setFixed(6, i, i % 2 === 0);
    setFixed(i, 6, i % 2 === 0);
  }

  // Dark module
  setFixed(4 * spec.version + 9, 8, true);

  // Reserve format info cells
  for (let i = 0; i <= 8; i += 1) {
    if (i !== 6) {
      reserved[8][i] = true;
      reserved[i][8] = true;
    }
  }
  for (let i = size - 8; i < size; i += 1) {
    reserved[8][i] = true;
  }
  for (let i = size - 7; i < size; i += 1) {
    reserved[i][8] = true;
  }

  // Version info (V >= 7)
  const vBits = VERSION_INFO_BCH[spec.version];
  if (vBits !== undefined) {
    for (let i = 0; i < 18; i += 1) {
      const bit = ((vBits >> i) & 1) === 1;
      const r = Math.floor(i / 3);
      const c = size - 11 + (i % 3);
      setFixed(r, c, bit);
      setFixed(c, r, bit);
    }
  }

  // Place data bits in zig-zag order
  let bitIndex = 0;
  const totalBits = codewords.length * 8;
  let upward = true;
  for (let col = size - 1; col > 0; col -= 2) {
    if (col === 6) col -= 1;
    for (let step = 0; step < size; step += 1) {
      const row = upward ? size - 1 - step : step;
      for (let offset = 0; offset < 2; offset += 1) {
        const c = col - offset;
        if (!reserved[row][c]) {
          let bit = false;
          if (bitIndex < totalBits) {
            const byteVal = codewords[bitIndex >> 3];
            bit = ((byteVal >> (7 - (bitIndex & 7))) & 1) === 1;
            bitIndex += 1;
          }
          base[row][c] = bit;
        }
      }
    }
    upward = !upward;
  }

  // Try all 8 masks and pick lowest ISO penalty
  let bestMatrix = base;
  let bestScore = Number.POSITIVE_INFINITY;

  for (let maskIdx = 0; maskIdx < 8; maskIdx += 1) {
    const maskFn = MASK_FNS[maskIdx];
    const candidate = base.map((row, r) =>
      row.map((val, c) => (reserved[r][c] ? val : maskFn(r, c) ? !val : val))
    );

    const fmt = buildFormatBits(ecc, maskIdx);
    for (let i = 0; i < 6; i += 1) {
      const bit = ((fmt >> (14 - i)) & 1) === 1;
      candidate[8][i] = bit;
      candidate[size - 1 - i][8] = bit;
    }
    candidate[8][7] = ((fmt >> 8) & 1) === 1;
    candidate[size - 7][8] = ((fmt >> 8) & 1) === 1;
    candidate[8][8] = ((fmt >> 7) & 1) === 1;
    candidate[8][size - 8] = ((fmt >> 7) & 1) === 1;
    candidate[7][8] = ((fmt >> 6) & 1) === 1;
    candidate[8][size - 7] = ((fmt >> 6) & 1) === 1;
    for (let i = 0; i < 6; i += 1) {
      const bit = ((fmt >> (5 - i)) & 1) === 1;
      candidate[5 - i][8] = bit;
      candidate[8][size - 6 + i] = bit;
    }

    const score = evaluatePenalty(candidate, size);
    if (score < bestScore) {
      bestScore = score;
      bestMatrix = candidate;
    }
  }

  return { matrix: bestMatrix, version: spec.version, ecc };
};

const escapeXml = (str: string): string =>
  str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

/**
 * Verilen metni veya URL'yi gerçek ISO/IEC 18004 uyumlu, taranabilir SVG QR koda dönüştürür.
 */
export const generateQrSvg = (text: string, options: QRCodeOptions = {}): string => {
  const safeSize = Math.max(40, Math.min(2000, Math.round(options.size ?? 200)));
  const color = escapeXml(options.color ?? '#1e293b');
  const bgColor = escapeXml(options.backgroundColor ?? '#ffffff');
  const margin = Math.max(2, options.margin ?? 4);
  const title = escapeXml(options.title ?? text);

  const { matrix } = buildQrMatrix(text, options.ecc ?? 'M');
  const modulesCount = matrix.length;
  const totalGrid = modulesCount + margin * 2;
  const moduleSize = safeSize / totalGrid;

  const rects: string[] = [];
  for (let r = 0; r < modulesCount; r += 1) {
    for (let c = 0; c < modulesCount; c += 1) {
      if (matrix[r][c]) {
        const x = (c + margin) * moduleSize;
        const y = (r + margin) * moduleSize;
        rects.push(
          `<rect x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${(moduleSize + 0.08).toFixed(2)}" height="${(moduleSize + 0.08).toFixed(2)}" fill="${color}" />`
        );
      }
    }
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${safeSize} ${safeSize}" width="${safeSize}" height="${safeSize}">
  <title>${title}</title>
  <rect width="100%" height="100%" fill="${bgColor}" rx="8" />
  <g>
    ${rects.join('\n    ')}
  </g>
</svg>`;
};
