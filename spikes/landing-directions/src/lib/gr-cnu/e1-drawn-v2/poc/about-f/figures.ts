// The figures of the rooms and tools, read out of the plan's own sentences about them (PRIVATE.facilities),
// so the last scene can set each number large with its unit and the words around it small. Nothing is
// written here but the shape of those sentences: a number before ㎡, 석, 시간 or 대.
import type { Private } from '../../about/facts.js';

export type Figure = { n: string; unit: string; label: string };

const grab = (text: string, unit: string) => text.match(new RegExp(`([\\d,.]+)\\s*${unit}`))?.[1];

export function placeFigures(f: Private['facilities'], words: { area: string; studio: string; seats: string; open: string }) {
	const area = grab(f.building, '㎡');
	/** the building's name: the plan's sentence up to its first comma */
	const building = f.building.split(/,\s*/)[0];
	const studio: Figure[] = [];
	const studioArea = grab(f.studio, '㎡');
	const seats = grab(f.studio, '석');
	const hours = grab(f.studio, '시간');
	if (studioArea) studio.push({ n: studioArea, unit: '㎡', label: words.studio });
	if (seats) studio.push({ n: seats, unit: '석', label: words.seats });
	if (hours) studio.push({ n: hours, unit: '시간', label: words.open });
	/** the studio's sentence in its parts, the figures taken out: what the rooms are */
	const studioWords = f.studio
		.split(/\s*·\s*/)
		.map((s) => s.replace(/\s*[\d,.]+\s*(㎡|석|시간)\s*,?\s*/g, ' ').replace(/\s+/g, ' ').trim())
		.filter((s) => s.length > 1);
	const tools = f.fab.map((s) => {
		const m = s.match(/^(.*?)\s*(\d+)\s*대$/);
		return m ? { name: m[1], n: m[2], unit: '대' } : { name: s, n: '', unit: '' };
	});
	return {
		area: area ? { n: area, unit: '㎡', label: words.area } : null,
		building,
		studio,
		studioWords,
		tools
	};
}
