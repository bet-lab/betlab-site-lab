// Glyph atlas for the ground field: 4×4 cells of white marks on black, read as an alpha mask.
// Slots: 0 dot · 1 plus + · 2 cross × · 3 ring ° · 4–13 digits 0–9 · 14 minus − · 15 fine dot.
export const ATLAS_CELLS = 4;
const CELL = 64;

export const MONO = '"JetBrains Mono Variable", ui-monospace, monospace';

export function drawGlyph(
	g: CanvasRenderingContext2D,
	slot: number,
	cx: number,
	cy: number,
	cell: number
): void {
	const k = cell / CELL;
	const bar = (w: number, h: number) => g.fillRect(cx - (w * k) / 2, cy - (h * k) / 2, w * k, h * k);
	switch (slot) {
		case 0:
			g.beginPath();
			g.arc(cx, cy, 7 * k, 0, Math.PI * 2);
			g.fill();
			return;
		case 1:
			bar(30, 6);
			bar(6, 30);
			return;
		case 2:
			g.save();
			g.translate(cx, cy);
			g.rotate(Math.PI / 4);
			g.translate(-cx, -cy);
			bar(30, 6);
			bar(6, 30);
			g.restore();
			return;
		case 3:
			g.beginPath();
			g.lineWidth = 5 * k;
			g.arc(cx, cy, 10.5 * k, 0, Math.PI * 2);
			g.stroke();
			return;
		case 14:
			bar(26, 6);
			return;
		case 15:
			g.beginPath();
			g.arc(cx, cy, 4.5 * k, 0, Math.PI * 2);
			g.fill();
			return;
		default: {
			const digit = String(slot - 4);
			g.font = `500 ${Math.round(40 * k)}px ${MONO}`;
			g.textAlign = 'center';
			g.textBaseline = 'middle';
			g.fillText(digit, cx, cy + 2 * k);
		}
	}
}

export async function makeAtlas(): Promise<HTMLCanvasElement> {
	try {
		await Promise.race([
			document.fonts.load(`500 40px ${MONO}`, '0123456789'),
			new Promise((r) => setTimeout(r, 1200))
		]);
	} catch {
		// The digits fall back to the system monospace; the field still renders.
	}
	const c = document.createElement('canvas');
	c.width = c.height = CELL * ATLAS_CELLS;
	const g = c.getContext('2d');
	if (!g) return c;
	g.fillStyle = '#000';
	g.fillRect(0, 0, c.width, c.height);
	g.fillStyle = '#fff';
	g.strokeStyle = '#fff';
	for (let slot = 0; slot < ATLAS_CELLS * ATLAS_CELLS; slot++) {
		const cx = (slot % ATLAS_CELLS) * CELL + CELL / 2;
		const cy = Math.floor(slot / ATLAS_CELLS) * CELL + CELL / 2;
		drawGlyph(g, slot, cx, cy, CELL);
	}
	return c;
}
