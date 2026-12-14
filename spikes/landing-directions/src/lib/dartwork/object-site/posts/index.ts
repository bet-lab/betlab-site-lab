// The bodies of the blog's posts, by the post's address. Each is the company's own text reduced to
// plain tags by a script outside the repository: text, tables, figures and MathML, with no class,
// style or script. In a body, {site}/… is a page of this site and {media}/… a picture of the post.
import agentSkills from './agent-skills-mental-model.js';
import clearWriting from './a-mental-model-for-clear-writing.js';
import tokenCompounding from './human-bottleneck-in-token-compounding.js';

export const BODIES: Record<string, string> = {
	'agent-skills-mental-model': agentSkills,
	'a-mental-model-for-clear-writing': clearWriting,
	'human-bottleneck-in-token-compounding': tokenCompounding
};
