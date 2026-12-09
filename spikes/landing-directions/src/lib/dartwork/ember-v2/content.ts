// Words and facts for the page. The facts are the contact address and the two open-source
// projects; everything else is this page's own wording.

import type { Still } from './media.js';

export const EMAIL = 'contact@dartwork.io';

export const OPENING = {
	title: 'Engineering problems, solved across five fields.',
	lead: 'dartwork is a group of specialists who take on engineering problems on contract, in',
	alt: 'A faceted crystal on a dark table. An amber light glows inside its lattice.'
};

export const FIELDS: {
	id: string;
	name: string;
	body: string;
	still: Still;
	alt: string;
	side: 'left' | 'right';
}[] = [
	{
		id: 'molecules',
		name: 'Molecules',
		body: 'We design materials from the arrangement of their atoms, and simulate how a structure will behave before anyone has to make it.',
		still: 'molecules',
		alt: 'Close view of the crystal: a regular lattice of small cells, lit amber from inside.',
		side: 'right'
	},
	{
		id: 'heat',
		name: 'Heat',
		body: 'We model where heat goes in a device, a building or a process, and find where it is being lost.',
		still: 'heat',
		alt: 'A column of warm air rising from a small glowing source, curling into eddies at the top.',
		side: 'left'
	},
	{
		id: 'inference',
		name: 'Inference',
		body: 'Many explanations fit the same measurements. We narrow them to the one the evidence supports, and state how certain it is.',
		still: 'inference',
		alt: 'Hundreds of fine threads of light drawing together into a single bright line.',
		side: 'right'
	},
	{
		id: 'learning',
		name: 'Learning',
		body: 'We build models that find the order in scattered data, and test them on data they have not seen.',
		still: 'learning',
		alt: 'Loose swirling sparks on the left settle into an even grid of points on the right.',
		side: 'left'
	},
	{
		id: 'control',
		name: 'Control',
		body: 'Left alone, a system drifts. We design the controllers that hold it where it should be.',
		still: 'control',
		alt: 'A brass gyroscope spinning upright on its point on a dark table.',
		side: 'left'
	}
];

export const CLOSING = {
	title: 'Bring us the problem.',
	body: 'It does not have to be well defined yet. We work with AI agents on the routine parts, and check the results ourselves.'
};

export const OPEN_SOURCE = [
	{ name: 'dartwork-mpl', note: 'MIT', where: 'mpl.dartwork.io', href: 'https://mpl.dartwork.io/' },
	{ name: 'Limn', note: '', where: 'github.com/dartworklabs/limn', href: 'https://github.com/dartworklabs/limn' }
];
