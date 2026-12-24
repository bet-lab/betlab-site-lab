// What an element, a scene or a moment of a study is called, and where it opens on its board: what CopyLink puts on one
// line, "E1v3-5 건물 아래 열린 땅속 — https://…/board/?v=library&sel=e1-points-v3:5".
import { elementById, type BoardEl } from '../board/studies.js';
import { lengthOf, type Scene } from '../compare/scenes.js';
import { elementHref } from './facets.js';
import { targetLabel } from './flow.js';

export type Named = { name: string; title: string; href: string };

/** An element, by its number. */
export const elementNamed = (e: BoardEl): Named => ({ name: e.handle, title: e.title, href: elementHref(e.id) });

/** A moment of a study's page, by how far down it is ("E3v2@5.65", as a request points at one), with the scene there. */
export function momentNamed(id: string, title = ''): Named {
	const [slug, at] = id.split('@');
	return { name: targetLabel(id), title, href: `?v=studies&s=${encodeURIComponent(slug)}&at=${at}` };
}

/** A scene of a version's page: by its number where it is an element of that version, else by its place. */
export function sceneNamed(slug: string, scene: Scene): Named {
	const el = elementById.get(scene.id);
	return el?.study === slug ? elementNamed(el) : momentNamed(`${slug}@${(scene.at * lengthOf(slug)).toFixed(2)}`, scene.title);
}
