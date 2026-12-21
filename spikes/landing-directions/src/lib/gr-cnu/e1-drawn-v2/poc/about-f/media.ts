// Where this version's pictures are: static/sites/gr-cnu/e1-drawn-v2/media/about/f/ (not in the
// repository; what each file is stands in the media record kept beside the files). Each moving picture
// has a still of its first frame, shown before it plays, in its place when motion is reduced, and
// behind it always.
import { asset } from '$app/paths';
import { ALT } from './copy.js';

/** `asset` is typed by the app's own files; these addresses are built from data. */
const file = asset as unknown as (path: string) => string;
const at = (name: string) => file(`/sites/gr-cnu/e1-drawn-v2/media/about/f/${name}`);

export type Clip = {
	/** the moving picture, or none for a still that only drifts */
	video?: string;
	still: string;
	alt: string;
	/** where the picture is held when it is cropped: the wide screen's and the phone's */
	pos: string;
	posP: string;
};

export const CLIPS = {
	street: { video: at('v1-approach.mp4'), still: at('v1-approach.webp'), alt: ALT.street, pos: '62% 50%', posP: '64% 50%' },
	thermal: { video: at('v2-thermal.mp4'), still: at('v2-thermal.webp'), alt: ALT.thermal, pos: '50% 45%', posP: '58% 50%' },
	hands: { video: at('v3-hands.mp4'), still: at('v3-hands.webp'), alt: ALT.hands, pos: '30% 50%', posP: '34% 50%' },
	studio: { still: at('studio.webp'), alt: ALT.studio, pos: '50% 50%', posP: '48% 50%' },
	laser: { video: at('v5-laser.mp4'), still: at('v5-laser.webp'), alt: ALT.laser, pos: '38% 50%', posP: '34% 50%' }
} satisfies Record<string, Clip>;
