// A style canvas, or one piece of it, as a request target and as the name the owner and an agent
// use for it: "taste:<canvas>" / "taste:<canvas>/<piece id>" in a board's requests (the server
// checks the same form, serve/board-api.mjs), "<canvas>" / "<canvas>/<piece id>" on screen.

export const TASTE_TARGET = /^taste:([a-z0-9][a-z0-9-]{0,63})(?:\/([A-Za-z0-9][A-Za-z0-9_-]{0,63}))?$/;

export type TasteRef = { canvas: string; piece?: string };

export const tasteTarget = (r: TasteRef) => `taste:${r.canvas}${r.piece ? `/${r.piece}` : ''}`;

export function parseTasteTarget(id: string): TasteRef | undefined {
	const m = TASTE_TARGET.exec(id);
	return m ? { canvas: m[1], piece: m[2] } : undefined;
}

/** The name on screen: "<canvas>/<piece>", e.g. "site/hero". */
export const tasteHandle = (r: TasteRef) => `${r.canvas}${r.piece ? `/${r.piece}` : ''}`;

/** The 스타일 참고 page's address for it, from a project's root ('../' on a board). */
export const tasteHref = (r: TasteRef, projectRoot: string) =>
	`${projectRoot}taste/?ref=${encodeURIComponent(r.canvas)}${r.piece ? `&piece=${encodeURIComponent(r.piece)}` : ''}`;
