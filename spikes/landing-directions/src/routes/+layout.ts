import type { HubHere } from '#lib/hub/projects.js';
import { isListed } from '#lib/hub/registry.js';
import type { Component, Snippet } from 'svelte';
import type { LayoutLoad } from './$types';

export const prerender = true;
export const trailingSlash = 'always';

type Hub = { Shell: Component<{ here: HubHere; children: Snippet }>; here: HubHere };

// A working page the hub's registry lists (/<kind>/<project>/<page>/) goes in the hub's frame. The
// registry is plain data; the frame and the map it reads are loaded only for a listed page, so a
// study page waits for neither.
export const load: LayoutLoad = async ({ route }): Promise<{ hub: Hub | null }> => {
	const m = route.id?.match(/^\/([\w-]+)\/([\w-]+)\/([\w-]+)$/);
	if (!m || !isListed(m[1], m[2], m[3])) return { hub: null };
	const [{ hubPageAt }, { default: Shell }] = await Promise.all([import('#lib/hub/projects.js'), import('#lib/hub/HubShell.svelte')]);
	const here = hubPageAt(m[1], m[2], m[3]);
	return { hub: here ? { Shell, here } : null };
};
