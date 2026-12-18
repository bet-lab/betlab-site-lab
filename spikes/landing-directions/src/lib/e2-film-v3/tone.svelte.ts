// How the film is graded and how its colour is laid on: as the film was made, or one of three looks
// chosen by the address (?tone=a|b|c). Read from the address once the page is alive and on every move;
// the links of the site do not carry it on (it is for looking at the landing and a page opened with it).
export const TONES = ['a', 'b', 'c'] as const;
export type Tone = '' | (typeof TONES)[number];

export const look = $state<{ tone: Tone }>({ tone: '' });

export const readTone = () => {
	const v = new URLSearchParams(location.search).get('tone') ?? '';
	look.tone = (TONES as readonly string[]).includes(v) ? (v as Tone) : '';
};

/** The look as the shaders take it (0 as made, 1–3 the looks). */
export const toneIndex = (t: Tone) => (t === '' ? 0 : TONES.indexOf(t) + 1);
