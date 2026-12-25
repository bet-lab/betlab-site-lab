// The page's pictures: the old house, only ever seen through the tracing paper (`before`), and the same house renewed
// (`after`, and `after-l` for a large and fine screen); the hall where that house hangs on the wall (`hall`, `hall-l`), and a
// piece of its floor to lay on beside it (`floor`). A phone has its own part of each (`p/`).
import { asset } from '$app/paths';

/** `asset` is typed by the app's own files; these are built from data. */
const file = asset as unknown as (path: string) => string;
export const media = (name: string) => file(`sites/gr-cnu/e1-drawn-v2/media/scholarship/${name}.webp`);
