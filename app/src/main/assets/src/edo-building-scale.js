// The original rider table draws a 68.5 px stopped rider at the player
// plane on the 320 x 240 raster. Scenery projects at 0.5 px per unit there.
// Use that rendered figure as the eye-level reference for every entrance.
export const EDO_DOOR_CLEAR_HEIGHT=176;
export const EDO_GROUND_FLOOR_HEIGHT=280;
export const EDO_STOREY_PITCH=198;
export const edoFloorHeight=floor=>floor>0?EDO_GROUND_FLOOR_HEIGHT+(floor-1)*EDO_STOREY_PITCH:0;
