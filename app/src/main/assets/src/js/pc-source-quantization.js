// Browser viewport adapter for original16.16 projection coordinates. The
// C projector had exact integer shifts; JS multiply/divide can leave an
// exact source integer infinitesimally below itself (255 ->254.99999...).
// The correction is far below a source16.16 step; it does not widen faces.
export function sourceProjectionPixel(value,scale){
  if(!Number.isFinite(value)||!Number.isFinite(scale)||scale<=0)
    throw new TypeError('Need a finite projected coordinate and positive viewport scale');
  const logical=value/scale,nearest=Math.round(logical);
  return Math.abs(logical-nearest)<1e-10?(nearest||0):Math.floor(logical);
}
