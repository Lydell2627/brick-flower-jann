/** Shared part dimensions. 1 unit = 1 stud pitch. */
export const BRICK_HEIGHT = 1.2
export const PLATE_HEIGHT = 0.4
export const STUD_RADIUS = 0.3
export const STUD_HEIGHT = 0.2

/** Edge rounding on moulded parts. */
export const BEVEL = 0.05
/** Each side is pulled in by this much, so neighbouring bricks show a fine seam. */
export const CLEARANCE = 0.01
/** Shell thickness. A stud touches the inside of this wall, which is what grips it. */
export const WALL = 0.19
/** Depth of the hollow under a plate: just enough to swallow a stud. */
export const SOCKET_DEPTH = STUD_HEIGHT + 0.02
