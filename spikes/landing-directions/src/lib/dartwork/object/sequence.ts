import { FRAME_COUNT, frameUrl, type Orientation } from './media.js';

/**
 * A scroll-bound frame sequence on a 2D canvas. Frames load in the background; a position that is
 * not loaded yet falls back to the nearest loaded frame below it, so the canvas never goes blank.
 * Fractional positions blend the two neighbouring frames.
 */
export class Sequence {
	private frames: (HTMLImageElement | undefined)[] = new Array(FRAME_COUNT);
	private ctx: CanvasRenderingContext2D | null;
	private drawn = -1;
	private cancelled = false;
	orientation: Orientation;

	constructor(
		private canvas: HTMLCanvasElement,
		orientation: Orientation
	) {
		this.orientation = orientation;
		this.ctx = canvas.getContext('2d', { alpha: false });
	}

	/** Loads every frame, a few at a time, in the order the scroll will need them. */
	load(onFirst?: () => void): void {
		const orientation = this.orientation;
		let next = 0;
		const pump = () => {
			if (this.cancelled || next >= FRAME_COUNT) return;
			const index = next++;
			const img = new Image();
			img.decoding = 'async';
			img.src = frameUrl(orientation, index);
			const done = () => {
				if (this.cancelled) return;
				if (img.naturalWidth > 0) {
					this.frames[index] = img;
					if (index === 0) onFirst?.();
					// A frame the canvas is showing a stand-in for has arrived: draw again.
					if (Math.abs(this.drawn - index) < 1.5 || index < this.drawn) this.drawn = -1;
				}
				pump();
			};
			img.decode().then(done, done);
		};
		for (let i = 0; i < 6; i++) pump();
	}

	private nearest(index: number): HTMLImageElement | undefined {
		for (let i = Math.min(index, FRAME_COUNT - 1); i >= 0; i--) {
			const frame = this.frames[i];
			if (frame) return frame;
		}
		return undefined;
	}

	/** Draws the frame at `position` (0 … FRAME_COUNT − 1, fractional). Returns false if nothing is loaded. */
	draw(position: number): boolean {
		const ctx = this.ctx;
		if (!ctx) return false;
		const clamped = Math.max(0, Math.min(FRAME_COUNT - 1, position));
		if (Math.abs(clamped - this.drawn) < 0.004) return true;
		const base = Math.floor(clamped);
		const a = this.nearest(base);
		if (!a) return false;
		const { width, height } = this.canvas;
		ctx.globalAlpha = 1;
		ctx.drawImage(a, 0, 0, width, height);
		const mix = clamped - base;
		const b = mix > 0.01 ? this.frames[base + 1] : undefined;
		if (b && this.frames[base] === a) {
			ctx.globalAlpha = mix;
			ctx.drawImage(b, 0, 0, width, height);
			ctx.globalAlpha = 1;
		}
		this.drawn = clamped;
		return true;
	}

	dispose(): void {
		this.cancelled = true;
		for (const frame of this.frames) if (frame) frame.src = '';
		this.frames = [];
		this.ctx = null;
	}
}
