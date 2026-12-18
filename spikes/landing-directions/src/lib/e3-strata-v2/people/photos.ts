// The members' pictures, for this site's People pages only (the way they are given: #lib/people-kit/photos.ts).
// Record of the files: static/sites/betlab/e3-strata/MEDIA.md (this version borrows the original's media).
import { photosIn } from '#lib/people-kit/photos.js';

export { firstOf } from '#lib/people-kit/photos.js';

/** A member's picture on this site, or none. */
export const photoOf = photosIn('sites/betlab/e3-strata/media/people', ['wonjun-choi', 'habin-jo', 'suhyun-park', 'taegyu-park']);
