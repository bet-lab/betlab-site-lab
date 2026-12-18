// How the film is graded and how its colour is laid on: as the film was made, or one of three looks
// chosen by the address (?tone=a|b|c). The look stands on the document as an attribute, so the page's
// CSS draws it from the first paint: a few lines in the head set it before the page is drawn (the pages
// are written out ahead of time, without the address), and the shell keeps it on every move after.
// The links of the site do not carry it on (it is for looking at the landing and a page opened with it).
export const TONES = ['a', 'b', 'c'] as const;
export type Tone = '' | (typeof TONES)[number];

/** The attribute on <html> that carries the look for the CSS. */
export const TONE_ATTR = 'data-e2-tone';

export const look = $state<{ tone: Tone }>({ tone: '' });

const toneOf = (search: string): Tone => {
	const v = new URLSearchParams(search).get('tone') ?? '';
	return (TONES as readonly string[]).includes(v) ? (v as Tone) : '';
};

export const readTone = () => {
	look.tone = toneOf(location.search);
	if (look.tone) document.documentElement.setAttribute(TONE_ATTR, look.tone);
	else document.documentElement.removeAttribute(TONE_ATTR);
};

/** Leaving the site: the document is handed back without the look. */
export const dropTone = () => document.documentElement.removeAttribute(TONE_ATTR);

/** The head's own lines: the look on the document before anything is drawn. */
export const EARLY_TONE = `<script>(function(){var t=new URLSearchParams(location.search).get('tone');if(${JSON.stringify(TONES)}.indexOf(t)>=0)document.documentElement.setAttribute('${TONE_ATTR}',t)})()</script>`;

/** The look as the shaders take it (0 as made, 1–3 the looks). */
export const toneIndex = (t: Tone) => (t === '' ? 0 : TONES.indexOf(t) + 1);
