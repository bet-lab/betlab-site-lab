// The frame of a member's picture on this site (#lib/people-kit/frame/ draws it and says when it comes in), in the
// paper's colours (frame.css), resting while the site's phone menu, a panel of its head line or Contact's panel is open.
import { frameWith } from '#lib/people-kit/frame/frame.js';
import './frame.css';

export const frame = frameWith({
	whole: '#e3-menu, #e3-research, #e3-publications, #e3-software',
	contact: 'e3-contact'
});
