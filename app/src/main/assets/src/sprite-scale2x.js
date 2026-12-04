// Preserve the original canvas and alpha while rounding diagonal pixel edges.
export function scaleSprite2x(data, width, height) {
  const pixels = new Uint32Array(data.buffer, data.byteOffset, width * height);
  const result = new Uint32Array(width * height * 4);
  const stride = width * 2;
  for (let y = 0; y < height; y++) {
    const row = y * width;
    const aboveRow = Math.max(0, y - 1) * width;
    const belowRow = Math.min(height - 1, y + 1) * width;
    for (let x = 0; x < width; x++) {
      const center = pixels[row + x];
      const above = pixels[aboveRow + x], below = pixels[belowRow + x];
      const left = pixels[row + Math.max(0, x - 1)];
      const right = pixels[row + Math.min(width - 1, x + 1)];
      const edge = above !== below && left !== right;
      const offset = y * 2 * stride + x * 2;
      result[offset] = edge && left === above ? left : center;
      result[offset + 1] = edge && above === right ? right : center;
      result[offset + stride] = edge && left === below ? left : center;
      result[offset + stride + 1] = edge && below === right ? right : center;
    }
  }
  return new Uint8Array(result.buffer);
}
