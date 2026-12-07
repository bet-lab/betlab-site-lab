/** Every media address of this page goes through here. The page is served at `…/miniature/`,
 *  its media one folder up, so the address stays relative wherever the site is mounted. */
export const MEDIA = '../media/miniature';

export const media = (name: string): string => `${MEDIA}/${name}`;
