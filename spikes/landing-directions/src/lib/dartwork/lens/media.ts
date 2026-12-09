// Media lives beside the page folder; the address is relative to the page (…/lens/), so the page
// keeps working wherever the site is mounted.
export const MEDIA = '../media/lens';

export const media = (name: string): string => `${MEDIA}/${name}`;
