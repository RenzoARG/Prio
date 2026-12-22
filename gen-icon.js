const fs = require('fs');
const zlib = require('zlib');
const path = require('path');

function makeIcon(W, H) {
  const rgba = Buffer.alloc(W * H * 4, 0);
  const scale = W / 16;

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4;
      const cx = (x / scale) - 7.5;
      const cy = (y / scale) - 7.5;
      const inCircle = cx * cx + cy * cy <= 7.5 * 7.5;
      if (!inCircle) {
        rgba[i + 3] = 0;
        continue;
      }
      rgba[i] = 45;
      rgba[i + 1] = 45;
      rgba[i + 2] = 48;
      rgba[i + 3] = 255;

      const px = cx;
      const py = cy;
      const inP =
        (Math.abs(px + 2.5) < 1.6 && py > -4 && py < 2) ||
        (py > -3.5 && py < -2.0 && px > -2.5 && px < 0.5) ||
        (px > 0.5 && px < 2.0 && Math.abs(py + 2.75) < 1.2);
      if (inP) {
        rgba[i] = 0;
        rgba[i + 1] = 122;
        rgba[i + 2] = 255;
        rgba[i + 3] = 255;
      }
    }
  }

  const raw = Buffer.alloc(W * H * 4 + H);
  let offset = 0;
  for (let y = 0; y < H; y++) {
    raw[offset++] = 0;
    rgba.copy(raw, offset, y * W * 4, (y + 1) * W * 4);
    offset += W * 4;
  }

  function chunk(type, data) {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length, 0);
    const crcInput = Buffer.concat([Buffer.from(type, 'ascii'), data]);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(zlib.crc32(crcInput) >>> 0, 0);
    return Buffer.concat([len, crcInput, crc]);
  }

  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const idat = zlib.deflateSync(raw);
  const iend = Buffer.alloc(0);

  return Buffer.concat([
    signature,
    chunk('IHDR', ihdr),
    chunk('IDAT', idat),
    chunk('IEND', iend),
  ]);
}

const dir = path.join(__dirname, 'assets');
if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(path.join(dir, 'icon.png'), makeIcon(16, 16));
fs.writeFileSync(path.join(dir, 'icon-256.png'), makeIcon(256, 256));
console.log('Iconos creados');
