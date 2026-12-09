// Words and facts for the page. The facts are the contact address and the two open-source
// projects; everything else is this page's own wording.

import type { Still } from './media.js';

export const EMAIL = 'contact@dartwork.io';

export const OPENING = {
	title: ['Engineering problems,', 'brought to light.'],
	body: 'dartwork is a group of specialists who solve engineering problems on contract, in five fields.',
	alt: 'A faceted crystal on a dark table. An amber light glows inside its lattice.'
};

export const FIELDS: { id: string; name: string; body: string; still: Still; alt: string }[] = [
	{
		id: 'fields',
		name: 'Molecules',
		body: 'What a material can do is decided by its structure. We work at the scale where that is set.',
		still: 'leak',
		alt: 'The crystal fully lit from inside, amber light rising out of it in thin strands.'
	},
	{
		id: 'heat',
		name: 'Heat',
		body: 'Energy does not stay where it is put. We follow where it goes, and where it is lost.',
		still: 'plume',
		alt: 'A column of warm air rising from a small glowing source, curling into eddies at the top.'
	},
	{
		id: 'inference',
		name: 'Inference',
		body: 'Many explanations fit the same measurements. We narrow them to the one the evidence supports, and say how sure we are.',
		still: 'threads',
		alt: 'Hundreds of fine threads of light drawing together into a single bright line.'
	},
	{
		id: 'learning',
		name: 'Learning',
		body: 'Scattered data has an order. We build the models that find it, and test them on what they have not seen.',
		still: 'order',
		alt: 'Loose sparks on either side of the line of light settling into even rows.'
	},
	{
		id: 'control',
		name: 'Control',
		body: 'A system left alone drifts. We design what holds it steady.',
		still: 'steady',
		alt: 'The single line of light, straight and still in the dark.'
	}
];

export const CLOSING = {
	title: 'Bring us the problem.',
	body: 'It does not have to be defined yet. We work with AI agents on the routine parts, and check the results ourselves.'
};

export const OPEN_SOURCE = [
	{ name: 'dartwork-mpl', note: 'MIT', where: 'mpl.dartwork.io', href: 'https://mpl.dartwork.io/' },
	{ name: 'Limn', note: '', where: 'github.com/dartworklabs/limn', href: 'https://github.com/dartworklabs/limn' }
];
