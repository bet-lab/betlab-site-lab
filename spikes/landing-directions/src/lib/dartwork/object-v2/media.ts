// Relative on purpose: the page is served from /dartwork/object-v2/ under any base path.
export const MEDIA = '../media/object-v2';

export const plateSrc = (id: string, kind: 'lit' | 'dark', width: number) =>
	`${MEDIA}/${id}-${kind}-${width}.webp`;

/** Every plate has the same pixel shape. */
export const PLATE_W = 2864;
export const PLATE_H = 1618;
