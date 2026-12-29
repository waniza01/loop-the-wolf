export interface Rect { x: number; y: number; w: number; h: number }

/** The biggest box with this shape (width / height) in the middle of an area. */
export function fitInside(area: Rect, shape: number): Rect {
  const w = Math.min(area.w, area.h * shape);
  const h = w / shape;
  return { x: area.x + (area.w - w) / 2, y: area.y + (area.h - h) / 2, w, h };
}
