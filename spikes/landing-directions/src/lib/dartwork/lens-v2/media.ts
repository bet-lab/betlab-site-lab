// Media lives beside the page folder; the address is relative to the page (…/lens-v2/), so the
// page keeps working wherever the site is mounted.
export const MEDIA = '../media/lens-v2';

export const media = (name: string): string => `${MEDIA}/${name}`;
