// How the words of the scenes are put: what stays on one line, how an hour and a sum of money are written, and
// what a scene has to say.
import type { Text } from '#lib/site/topics.js';
import type { Numbers } from './scene.js';

/** keeps a number and its unit on one line, a T-shirt, and words that are joined by a low line; a per cent sign stands close to its
 *  number, and what follows it or a bracket in Korean stays with them */
export const tie = (t: string) => t.replace(/_/g, '\u00a0').replace(/\b([A-Z])-(?=[a-z])/g, '$1-\u2060').replace(/(\d)[ \u00a0]%/g, '$1%').replace(/([%²)])(?=[가-힣])/g, '$1\u2060').replace(/(\d) (?=W\b|kWh?\b|MWh|°C|won\b|mm\b|m\b|m²|h\b|of \d|가운데|중 |hours?\b|days?\b|times\b|million)/g, '$1\u00a0');

/** the same for a title and its sentences, where no line should end on an article, a short preposition or an “and” */
export const hold = (t: string) => tie(t).replace(/\b(a|an|the|no|to|in|on|by|of|at|for|with|from|than|and|but|or) (?=[a-z\d₩−])/gi, '$1\u00a0');

export type SceneWords = {
	head: Record<'en' | 'ko', string[]>;
	/** the same title in short lines, for where it stands in a column */
	column?: Record<'en' | 'ko', string[]>;
	say: (n: Numbers) => Text;
	set: Text;
	/** what the row of its `picks` is about, where it has one */
	picks?: Text;
	/** what the control is at, and the state the picture is in, where it has several */
	value: (v: number, pick: number) => Text;
	mark: (v: number, pick: number) => Text;
	in: Record<string, Text | ((n: Numbers) => Text)>;
	how: Text;
};

export const same = (s: string): Text => ({ en: s, ko: s });
export const deg = (v: number) => `${v < 0 ? '−' : ''}${Math.abs(v)} °C`;
export const clock = (h: number) => {
	const m = Math.round((((h % 24) + 24) % 24) * 60) % 1440;
	return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};
/** a full hour as it is said, from this day's midnight on */
export const oclock = (h: number): Text => {
	const t = h % 24, n = t % 12 || 12;
	return { en: t ? `${n} ${t < 12 ? 'am' : 'pm'}` : 'midnight', ko: t ? `${t < 6 ? '새벽' : t < 12 ? '아침' : t < 18 ? '오후' : t < 21 ? '저녁' : '밤'}\u00a0${n}시` : '자정' };
};
export const won = (v: number) => v.toLocaleString('en-US');

/** the control's own button */
export const play = { en: ['Play', 'Pause'], ko: ['재생', '멈춤'] } as const;
