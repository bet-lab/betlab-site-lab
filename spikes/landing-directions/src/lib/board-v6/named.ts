// What an element, a scene or a moment of a study is called, and where it opens on its board: what CopyLink puts on one
// line, "E1v3-5 건물 아래 열린 땅속 — https://…/board/?v=library&sel=e1-points-v3:5".
import { elementById, type BoardEl } from '../board/studies.js';
import { lengthOf, sceneAt, type Scene } from '../compare/scenes.js';
import { elementHref } from './facets.js';
import { pinId, targetLabel } from './flow.js';

export type Named = { name: string; title: string; href: string };

/** An element, by its number. */
export const elementNamed = (e: BoardEl): Named => ({ name: e.handle, title: e.title, href: elementHref(e.id) });

/** A place of a study's page, by how far down it is in screens of its desktop page ("E3v2@5.65"), with the scene its address opens at. */
export function placeNamed(slug: string, at: number): Named {
	const id = pinId(slug, at, false);
	const place = id.split('@')[1];
	return { name: targetLabel(id), title: sceneAt(slug, Number(place) / lengthOf(slug))?.title ?? '', href: `?v=studies&s=${encodeURIComponent(slug)}&at=${place}` };
}

/** A scene of a version's page: by its number where it is an element of that version, else by its place. */
export function sceneNamed(slug: string, scene: Scene): Named {
	const el = elementById.get(scene.id);
	return el?.study === slug ? elementNamed(el) : placeNamed(slug, scene.at * lengthOf(slug));
}
