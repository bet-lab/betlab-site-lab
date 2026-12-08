import type { HubHere } from '#lib/hub/projects.js';
import type { Component, Snippet } from 'svelte';
import type { LayoutLoad } from './$types';

export const prerender = true;
export const trailingSlash = 'always';

type Hub = { Shell: Component<{ here: HubHere; children: Snippet }>; here: HubHere };

// A working page the hub's registry lists (/<kind>/<project>/<page>/) goes in the hub's frame. The
// registry and the frame are loaded only then, so a study page carries neither.
export const load: LayoutLoad = async ({ route }): Promise<{ hub: Hub | null }> => {
	const m = route.id?.match(/^\/([\w-]+)\/([\w-]+)\/([\w-]+)$/);
	if (!m) return { hub: null };
	const { hubPageAt } = await import('#lib/hub/projects.js');
	const here = hubPageAt(m[1], m[2], m[3]);
	if (!here) return { hub: null };
	const { default: Shell } = await import('#lib/hub/HubShell.svelte');
	return { hub: { Shell, here } };
};
