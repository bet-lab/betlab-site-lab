// The studies of the GR talent programme's public site, in board order. Each will live in its own
// route (src/routes/sites/gr-cnu/<slug>/) and its own src/lib/gr-cnu/<slug>/ folder, so the studies
// never share styling. A revision never replaces the study it revises: it gets its own `<slug>-v2`
// route and folder and is listed right after the original.
//
// None is built yet: the references come first (docs/gr-cnu/, the 참고 page), then the direction.
import type { Direction } from '#lib/board/data.js';

export const directions: Direction[] = [];
