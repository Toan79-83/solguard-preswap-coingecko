(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.QRCodeSVG = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // ISO/IEC 18004 Version 1..12 specs for Error Correction Level M (ecLevel = 0b00)
  // [version, totalCodewords, ecPerBlock, g1Blocks, g1Data, g2Blocks, g2Data, alignCoords]
  const VERSION_SPECS_M = [
    null,
    [1, 26, 10, 1, 16, 0, 0, []],
    [2, 44, 16, 1, 28, 0, 0, [6, 18]],
    [3, 70, 26, 1, 44, 0, 0, [6, 22]],
    [4, 100, 18, 2, 32, 0, 0, [6, 26]],
    [5, 134, 24, 2, 43, 0, 0, [6, 30]],
    [6, 172, 16, 4, 27, 0, 0, [6, 34]],
    [7, 196, 18, 4, 31, 0, 0, [6, 22, 38]],
    [8, 242, 22, 2, 38, 2, 39, [6, 24, 42]],
    [9, 292, 22, 3, 36, 2, 37, [6, 26, 46]],
    [10, 346, 26, 4, 43, 1, 44, [6, 28, 50]],
    [11, 404, 30, 1, 50, 4, 51, [6, 30, 54]],
    [12, 466, 22, 6, 36, 2, 37, [6, 32, 58]]
  ];

  // GF(256) with primitive polynomial 0x11d (x^8 + x^4 + x^3 + x^2 + 1)
  const GF_EXP = new Uint8Array(512);
  const GF_LOG = new Uint8Array(256);
  (function initGF() {
    let x = 1;
    for (let i = 0; i < 255; i++) {
      GF_EXP[i] = x;
      GF_LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d;
    }
    for (let i = 255; i < 512; i++) {
      GF_EXP[i] = GF_EXP[i - 255];
    }
  })();

  function gfMul(a, b) {
    if (a === 0 || b === 0) return 0;
    return GF_EXP[GF_LOG[a] + GF_LOG[b]];
  }

  function rsGeneratorPoly(degree) {
    let poly = [1];
    for (let i = 0; i < degree; i++) {
      const next = new Array(poly.length + 1).fill(0);
      const factor = GF_EXP[i];
      for (let j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], factor);
      }
      poly = next;
    }
    return poly;
  }

  function rsEncode(dataBytes, ecCount) {
    const gen = rsGeneratorPoly(ecCount);
    const res = new Uint8Array(dataBytes.length + ecCount);
    res.set(dataBytes, 0);
    for (let i = 0; i < dataBytes.length; i++) {
      const coef = res[i];
      if (coef !== 0) {
        for (let j = 1; j < gen.length; j++) {
          res[i + j] ^= gfMul(gen[j], coef);
        }
      }
    }
    return res.slice(dataBytes.length);
  }

  function utf8Bytes(str) {
    if (typeof TextEncoder !== 'undefined') {
      return Array.from(new TextEncoder().encode(str));
    }
    const bytes = [];
    for (let i = 0; i < str.length; i++) {
      let c = str.charCodeAt(i);
      if (c < 0x80) bytes.push(c);
      else if (c < 0x800) {
        bytes.push(0xc0 | (c >> 6), 0x80 | (c & 0x3f));
      } else {
        bytes.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
      }
    }
    return bytes;
  }

  function selectVersion(byteLen) {
    for (let v = 1; v < VERSION_SPECS_M.length; v++) {
      const spec = VERSION_SPECS_M[v];
      const dataCap = spec[3] * spec[4] + spec[5] * spec[6];
      const countBits = v <= 9 ? 8 : 16;
      const totalBitsNeeded = 4 + countBits + byteLen * 8;
      if (totalBitsNeeded <= dataCap * 8) {
        return spec;
      }
    }
    throw new Error('Data too long for QR Version 1..12 (Level M)');
  }

  function buildDataCodewords(bytes, spec) {
    const version = spec[0];
    const dataCap = spec[3] * spec[4] + spec[5] * spec[6];
    const countBits = version <= 9 ? 8 : 16;

    const bits = [];
    function pushBits(val, len) {
      for (let i = len - 1; i >= 0; i--) {
        bits.push((val >>> i) & 1);
      }
    }

    // Mode 0100 = Byte
    pushBits(0b0100, 4);
    pushBits(bytes.length, countBits);
    for (const b of bytes) pushBits(b, 8);

    // Terminator up to 4 zero bits
    const maxBits = dataCap * 8;
    const termLen = Math.min(4, maxBits - bits.length);
    pushBits(0, termLen);

    // Pad to byte boundary
    while (bits.length % 8 !== 0) bits.push(0);

    // Convert to bytes and add pad bytes 0xEC, 0x11
    const codewords = [];
    for (let i = 0; i < bits.length; i += 8) {
      let byte = 0;
      for (let j = 0; j < 8; j++) byte = (byte << 1) | bits[i + j];
      codewords.push(byte);
    }
    const pads = [0xec, 0x11];
    let pIdx = 0;
    while (codewords.length < dataCap) {
      codewords.push(pads[pIdx % 2]);
      pIdx++;
    }
    return codewords;
  }

  function interleaveBlocks(dataCodewords, spec) {
    const [, , ecPerBlock, g1Blocks, g1Data, g2Blocks, g2Data] = spec;
    const dataBlocks = [];
    const ecBlocks = [];
    let offset = 0;

    for (let i = 0; i < g1Blocks; i++) {
      const blk = dataCodewords.slice(offset, offset + g1Data);
      offset += g1Data;
      dataBlocks.push(blk);
      ecBlocks.push(Array.from(rsEncode(blk, ecPerBlock)));
    }
    for (let i = 0; i < g2Blocks; i++) {
      const blk = dataCodewords.slice(offset, offset + g2Data);
      offset += g2Data;
      dataBlocks.push(blk);
      ecBlocks.push(Array.from(rsEncode(blk, ecPerBlock)));
    }

    const result = [];
    const maxDataLen = Math.max(g1Data, g2Data);
    for (let i = 0; i < maxDataLen; i++) {
      for (const blk of dataBlocks) {
        if (i < blk.length) result.push(blk[i]);
      }
    }
    for (let i = 0; i < ecPerBlock; i++) {
      for (const ec of ecBlocks) {
        result.push(ec[i]);
      }
    }
    return result;
  }

  function computeFormatBits(maskPattern) {
    // EC Level M = 00
    const data = (0b00 << 3) | (maskPattern & 0b111);
    let rem = data << 10;
    const gen = 0x537;
    for (let i = 14; i >= 10; i--) {
      if ((rem >>> i) & 1) rem ^= gen << (i - 10);
    }
    return ((data << 10) | rem) ^ 0x5412;
  }

  function computeVersionBits(version) {
    let rem = version << 12;
    const gen = 0x1f25;
    for (let i = 17; i >= 12; i--) {
      if ((rem >>> i) & 1) rem ^= gen << (i - 12);
    }
    return (version << 12) | rem;
  }

  function createMatrix(version, alignCoords) {
    const size = 17 + version * 4;
    const modules = Array.from({ length: size }, () => new Uint8Array(size));
    const isFunc = Array.from({ length: size }, () => new Uint8Array(size));

    function setFunc(r, c, dark) {
      if (r >= 0 && r < size && c >= 0 && c < size) {
        modules[r][c] = dark ? 1 : 0;
        isFunc[r][c] = 1;
      }
    }

    function drawFinder(top, left) {
      for (let dr = -1; dr <= 7; dr++) {
        for (let dc = -1; dc <= 7; dc++) {
          const r = top + dr;
          const c = left + dc;
          if (r < 0 || r >= size || c < 0 || c >= size) continue;
          const inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
          const isBorder = dr === 0 || dr === 6 || dc === 0 || dc === 6;
          const isInner = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
          setFunc(r, c, inOuter && (isBorder || isInner));
        }
      }
    }

    drawFinder(0, 0);
    drawFinder(0, size - 7);
    drawFinder(size - 7, 0);

    // Timing patterns
    for (let i = 8; i < size - 8; i++) {
      setFunc(6, i, i % 2 === 0);
      setFunc(i, 6, i % 2 === 0);
    }

    // Alignment patterns
    for (let i = 0; i < alignCoords.length; i++) {
      for (let j = 0; j < alignCoords.length; j++) {
        const cr = alignCoords[i];
        const cc = alignCoords[j];
        // Skip the 3 corners overlapping finder patterns
        const onTopLeft = i === 0 && j === 0;
        const onTopRight = i === 0 && j === alignCoords.length - 1;
        const onBotLeft = i === alignCoords.length - 1 && j === 0;
        if (onTopLeft || onTopRight || onBotLeft) continue;

        for (let dr = -2; dr <= 2; dr++) {
          for (let dc = -2; dc <= 2; dc++) {
            const dist = Math.max(Math.abs(dr), Math.abs(dc));
            setFunc(cr + dr, cc + dc, dist === 2 || dist === 0);
          }
        }
      }
    }

    // Reserve format info modules
    for (let i = 0; i < 9; i++) {
      if (i !== 6) {
        setFunc(8, i, 0);
        setFunc(i, 8, 0);
      }
    }
    for (let i = 0; i < 8; i++) {
      setFunc(8, size - 1 - i, 0);
      if (i < 7) setFunc(size - 1 - i, 8, 0);
    }
    // Dark module
    setFunc(size - 8, 8, 1);

    // Version info for v >= 7
    if (version >= 7) {
      const vBits = computeVersionBits(version);
      for (let i = 0; i < 18; i++) {
        const bit = (vBits >>> i) & 1;
        const a = Math.floor(i / 3);
        const b = i % 3;
        setFunc(a, size - 11 + b, bit);
        setFunc(size - 11 + b, a, bit);
      }
    }

    return { size, modules, isFunc };
  }

  function placeData(matrix, fullCodewords) {
    const { size, modules, isFunc } = matrix;
    let bitIdx = 0;
    const totalBits = fullCodewords.length * 8;
    let upward = true;

    for (let right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5; // Skip vertical timing column
      for (let step = 0; step < size; step++) {
        const r = upward ? size - 1 - step : step;
        for (let colOff = 0; colOff < 2; colOff++) {
          const c = right - colOff;
          if (!isFunc[r][c]) {
            let bit = 0;
            if (bitIdx < totalBits) {
              const byte = fullCodewords[bitIdx >>> 3];
              bit = (byte >>> (7 - (bitIdx & 7))) & 1;
              bitIdx++;
            }
            modules[r][c] = bit;
          }
        }
      }
      upward = !upward;
    }
  }

  function maskCondition(maskId, r, c) {
    switch (maskId) {
      case 0: return (r + c) % 2 === 0;
      case 1: return r % 2 === 0;
      case 2: return c % 3 === 0;
      case 3: return (r + c) % 3 === 0;
      case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
      case 5: return ((r * c) % 2) + ((r * c) % 3) === 0;
      case 6: return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
      case 7: return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
      default: return false;
    }
  }

  function applyFormatInfo(modules, size, maskId) {
    const fmt = computeFormatBits(maskId);
    // Top-left horizontal: b14..b9 at (8,0..5), b8 at (8,7), b7 at (8,8)
    for (let i = 0; i <= 5; i++) {
      modules[8][i] = (fmt >>> (14 - i)) & 1;
    }
    modules[8][7] = (fmt >>> 8) & 1;
    modules[8][8] = (fmt >>> 7) & 1;
    // Top-left vertical: b6 at (7,8), b5..b0 at (5..0,8)
    modules[7][8] = (fmt >>> 6) & 1;
    for (let i = 0; i <= 5; i++) {
      modules[5 - i][8] = (fmt >>> (5 - i)) & 1;
    }
    // Bottom-left vertical: b14..b8 at (size-1..size-7, 8)
    for (let i = 0; i <= 6; i++) {
      modules[size - 1 - i][8] = (fmt >>> (14 - i)) & 1;
    }
    // Top-right horizontal: b7..b0 at (8, size-8..size-1)
    for (let i = 0; i <= 7; i++) {
      modules[8][size - 8 + i] = (fmt >>> (7 - i)) & 1;
    }
  }

  function computePenalty(modules, size) {
    let penalty = 0;

    // Rule 1: 5+ same-color modules in row/col
    for (let r = 0; r < size; r++) {
      let runColor = modules[r][0];
      let runLen = 1;
      for (let c = 1; c < size; c++) {
        if (modules[r][c] === runColor) {
          runLen++;
        } else {
          if (runLen >= 5) penalty += 3 + (runLen - 5);
          runColor = modules[r][c];
          runLen = 1;
        }
      }
      if (runLen >= 5) penalty += 3 + (runLen - 5);
    }
    for (let c = 0; c < size; c++) {
      let runColor = modules[0][c];
      let runLen = 1;
      for (let r = 1; r < size; r++) {
        if (modules[r][c] === runColor) {
          runLen++;
        } else {
          if (runLen >= 5) penalty += 3 + (runLen - 5);
          runColor = modules[r][c];
          runLen = 1;
        }
      }
      if (runLen >= 5) penalty += 3 + (runLen - 5);
    }

    // Rule 2: 2x2 blocks
    for (let r = 0; r < size - 1; r++) {
      for (let c = 0; c < size - 1; c++) {
        const v = modules[r][c];
        if (v === modules[r][c + 1] && v === modules[r + 1][c] && v === modules[r + 1][c + 1]) {
          penalty += 3;
        }
      }
    }

    // Rule 3: 1:1:3:1:1 finder-like patterns
    function checkLine(getter) {
      let count = 0;
      for (let i = 0; i <= size - 11; i++) {
        const p1 =
          getter(i) === 1 && getter(i + 1) === 0 && getter(i + 2) === 1 &&
          getter(i + 3) === 1 && getter(i + 4) === 1 && getter(i + 5) === 0 &&
          getter(i + 6) === 1 && getter(i + 7) === 0 && getter(i + 8) === 0 &&
          getter(i + 9) === 0 && getter(i + 10) === 0;
        const p2 =
          getter(i) === 0 && getter(i + 1) === 0 && getter(i + 2) === 0 &&
          getter(i + 3) === 0 && getter(i + 4) === 1 && getter(i + 5) === 0 &&
          getter(i + 6) === 1 && getter(i + 7) === 1 && getter(i + 8) === 1 &&
          getter(i + 9) === 0 && getter(i + 10) === 1;
        if (p1 || p2) count += 40;
      }
      return count;
    }
    for (let r = 0; r < size; r++) penalty += checkLine((c) => modules[r][c]);
    for (let c = 0; c < size; c++) penalty += checkLine((r) => modules[r][c]);

    // Rule 4: dark ratio
    let dark = 0;
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (modules[r][c]) dark++;
      }
    }
    const pct = (dark * 100) / (size * size);
    const k = Math.floor(Math.abs(pct - 50) / 5);
    penalty += k * 10;

    return penalty;
  }

  function encodeMatrix(text) {
    const bytes = utf8Bytes(String(text));
    const spec = selectVersion(bytes.length);
    const version = spec[0];
    const dataCw = buildDataCodewords(bytes, spec);
    const fullCw = interleaveBlocks(dataCw, spec);

    const baseMatrix = createMatrix(version, spec[7]);
    placeData(baseMatrix, fullCw);

    let bestMask = 0;
    let bestPenalty = Infinity;
    let bestModules = null;

    for (let maskId = 0; maskId < 8; maskId++) {
      const clone = baseMatrix.modules.map((row) => new Uint8Array(row));
      for (let r = 0; r < baseMatrix.size; r++) {
        for (let c = 0; c < baseMatrix.size; c++) {
          if (!baseMatrix.isFunc[r][c] && maskCondition(maskId, r, c)) {
            clone[r][c] ^= 1;
          }
        }
      }
      applyFormatInfo(clone, baseMatrix.size, maskId);
      const pen = computePenalty(clone, baseMatrix.size);
      if (pen < bestPenalty) {
        bestPenalty = pen;
        bestMask = maskId;
        bestModules = clone;
      }
    }

    return {
      version,
      size: baseMatrix.size,
      mask: bestMask,
      modules: bestModules
    };
  }

  function toSVG(text, opts) {
    const options = opts || {};
    const margin = typeof options.margin === 'number' ? options.margin : 3;
    const darkColor = options.darkColor || '#0f172a';
    const lightColor = options.lightColor || '#ffffff';
    const qr = encodeMatrix(text);
    const total = qr.size + margin * 2;

    const rects = [];
    for (let r = 0; r < qr.size; r++) {
      let runStart = -1;
      for (let c = 0; c <= qr.size; c++) {
        const isDark = c < qr.size && qr.modules[r][c] === 1;
        if (isDark && runStart === -1) {
          runStart = c;
        } else if (!isDark && runStart !== -1) {
          rects.push(`<rect x="${runStart + margin}" y="${r + margin}" width="${c - runStart}" height="1"/>`);
          runStart = -1;
        }
      }
    }

    return (
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" shape-rendering="crispEdges" role="img" aria-label="Solana Pay QR Code">` +
      `<rect width="${total}" height="${total}" fill="${lightColor}"/>` +
      `<g fill="${darkColor}">${rects.join('')}</g>` +
      `</svg>`
    );
  }

  return {
    encodeMatrix,
    toSVG,
    computeFormatBits,
    computeVersionBits
  };
});
