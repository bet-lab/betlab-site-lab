// Direction B3 — the footage. One clip per scene, all Pexels License, re-encoded to 1280×720 with a
// seamless loop (the last second dissolves into the head). See static/b3-cinematic/MEDIA.md.
// Paths are relative to the page (/b3-cinematic/), so the build also works under a sub-path.

export type ClipId = 'city' | 'pipes' | 'facade' | 'roofs' | 'steam' | 'rig';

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

function local(id: string, duration: number, credit: Clip['credit']): Clip {
	return {
		webm: `media/${id}.webm`,
		mp4: `media/${id}.mp4`,
		start: `media/${id}-start.webp`,
		poster: `media/${id}-poster.webp`,
		w: 1280,
		h: 720,
		duration,
		credit
	};
}

export const clips: Record<ClipId, Clip> = {
	city: local(
		'city',
		9,
		pexels('Kelly / Pexels', 'https://www.pexels.com/video/aerial-footage-of-urban-area-in-nashville-6429643/')
	),
	pipes: local(
		'pipes',
		10,
		pexels('Teo Doulke / Pexels', 'https://www.pexels.com/video/video-of-a-abandoned-factory-10095265/')
	),
	facade: local(
		'facade',
		10,
		pexels('Nuray / Pexels', 'https://www.pexels.com/video/snowfall-against-modern-architecture-35534549/')
	),
	roofs: local('roofs', 10, pexels('Kelly / Pexels', 'https://www.pexels.com/video/drone-4687102/')),
	steam: local(
		'steam',
		5.1,
		pexels('Mike M / Pexels', 'https://www.pexels.com/video/smoke-coming-out-of-chimney-4783865/')
	),
	// Round-1 B footage, read from its original path (UC Berkeley, CC BY 3.0).
	rig: {
		webm: '../b-cinematic/media/hero-desktop.webm',
		mp4: '../b-cinematic/media/hero-desktop.mp4',
		start: '../b-cinematic/media/hero-desktop-start.webp',
		poster: '../b-cinematic/media/hero-desktop-poster.webp',
		w: 1920,
		h: 1080,
		duration: 12.1,
		credit: {
			author: 'UC Berkeley',
			license: 'CC BY 3.0',
			page: 'https://commons.wikimedia.org/wiki/File:Can_Berkeley_go_%22geothermal%22_%E2%80%93_UC_Berkeley_drills_400-foot_borehole_to_explore_geothermal_heating_on_campus.webm'
		}
	}
};
