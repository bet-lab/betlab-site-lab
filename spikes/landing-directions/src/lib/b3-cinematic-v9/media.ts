// Direction B3 v2 — the footage: three cuts graded alike (saturation 0.55, slightly cool), read as one
// film. The opening cut is B3 v2's (static/b3-cinematic-v2/MEDIA.md); the two scene cuts are B3's own.
// All are read from their original folders. Paths are relative to the page (/b3-cinematic-v9/).

export type ClipId = 'city' | 'roofs' | 'steam';

export type Clip = {
	webm: string;
	mp4: string;
	/** First frame the loop plays: poster under the video while it loads. */
	start: string;
	/** Representative frame: the reduced-motion still. */
	poster: string;
	/** Encoded frame size (the overlays are drawn in these units). */
	w: number;
	h: number;
	duration: number;
	credit: { author: string; page: string; license: string };
};

const pexels = (author: string, page: string) => ({ author, page, license: 'Pexels License' });

function at(base: string, id: string, duration: number, credit: Clip['credit']): Clip {
	return {
		webm: `${base}${id}.webm`,
		mp4: `${base}${id}.mp4`,
		start: `${base}${id}-start.webp`,
		poster: `${base}${id}-poster.webp`,
		w: 1280,
		h: 720,
		duration,
		credit
	};
}

export const clips: Record<ClipId, Clip> = {
	city: at('../b3-cinematic-v2/media/', 'city', 18, pexels('Trent Kloter / Pexels', 'https://www.pexels.com/video/bangkok-drone-video-16919716/')),
	roofs: at(
		'../b3-cinematic/media/',
		'roofs',
		10,
		pexels('Kelly / Pexels', 'https://www.pexels.com/video/drone-4687102/')
	),
	steam: at(
		'../b3-cinematic/media/',
		'steam',
		5.1,
		pexels('Mike M / Pexels', 'https://www.pexels.com/video/smoke-coming-out-of-chimney-4783865/')
	)
};
