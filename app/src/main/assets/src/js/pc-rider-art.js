// Physical texture resolution is independent of the original animation anchors.
export async function loadRiderArtwork(renderer, source, slots, get) {
  try {
    const manifest = await get('/public/assets/pc/riders-hd/manifest.json?v=0.66');
    if (manifest.scale !== 2) throw new Error('Invalid rider texture scale');
    const artwork = {enhanced: true};
    for (const mode of ['native', 'hd']) {
      const set = manifest[mode];
      const pages = await Promise.all(set.pages.map(page =>
        renderer.load('pc/riders-hd/' + page.file, true, '0.66')));
      const frames = [];
      for (const slot of slots) {
        const frame = set.frames[slot];
        if (!frame || !pages[frame.page]) throw new Error('Missing rider frame ' + slot);
        const page = pages[frame.page];
        frames[slot] = {
          texture: page.texture, indexed: true,
          width: frame.width, height: frame.height,
          uvRect: [frame.x / page.width, frame.y / page.height,
            (frame.x + frame.width) / page.width, (frame.y + frame.height) / page.height],
        };
      }
      artwork[mode] = frames;
    }
    return artwork;
  } catch (error) {
    const frames = [];
    await Promise.all(slots.map(async slot => {
      frames[slot] = await renderer.load('pc/' + source.riders.high.slots[slot].file, true);
    }));
    return {native: frames, hd: frames, enhanced: false, error: error.message};
  }
}

export function riderFrameUV(frame, mirrored = false) {
  const [left, top, right, bottom] = frame.uvRect ?? [0, 0, 1, 1];
  const start = mirrored ? right : left, end = mirrored ? left : right;
  return [[start, top], [end, top], [end, bottom], [start, bottom]];
}
