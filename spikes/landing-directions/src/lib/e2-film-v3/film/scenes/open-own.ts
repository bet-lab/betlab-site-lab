// What the opening's other ways of drawing (open-thermal.ts, open-plume.ts) share: a data texture of
// this version's own, taken in through the frame's `more` textures, and a picture drawn on a 2D
// canvas for the frame to lay over itself.
import { OWN_ROOT, MEDIA_ROOT } from '../../context.js';

/**
 * The end of a `more` file's name that reaches one of this version's own files. A frame's `more`
 * files are named `<stem>-<end>` in the folder it borrows from (MEDIA_ROOT); the end steps out of
 * that folder (the `x/..` takes back the stem's part of the name) and into OWN_ROOT. The page's
 * address resolves the steps, so the file is fetched from OWN_ROOT, for the wide frame and the
 * upright one (`<stem>-p-<end>`) alike.
 */
export const own = (file: string) => {
	const up = MEDIA_ROOT.split('/').filter(Boolean);
	const to = OWN_ROOT.split('/').filter(Boolean);
	let k = 0;
	while (k < up.length && up[k] === to[k]) k++;
	return `x/${'../'.repeat(up.length - k + 1)}${to.slice(k).join('/')}/${file}`;
};

/** Whether a frame's model runs on a real context (not the one that only computes its reading). */
export const real = (gl: WebGL2RenderingContext) => typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext;

/** The pixel ratio and CSS size of the canvas a context draws to. */
export const canvasSize = (gl: WebGL2RenderingContext) => {
	const cv = gl.canvas as HTMLCanvasElement;
	const w = gl.drawingBufferWidth;
	const h = gl.drawingBufferHeight;
	const css = cv.clientWidth || w;
	return { w, h, ratio: w / css, cssW: css, cssH: cv.clientHeight || h };
};

/** A texture on a unit of its own, filled from a 2D canvas whenever `paint` is called. */
export const canvasTexture = (gl: WebGL2RenderingContext, prog: WebGLProgram, unit: number, name: string) => {
	const tex = gl.createTexture()!;
	const cv = document.createElement('canvas');
	gl.activeTexture(gl.TEXTURE0 + unit);
	gl.bindTexture(gl.TEXTURE_2D, tex);
	gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
	gl.uniform1i(gl.getUniformLocation(prog, name), unit);
	return {
		canvas: cv,
		/** Size the canvas, let `draw` paint it, and send it to the texture. */
		paint(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
			cv.width = Math.max(1, Math.round(w));
			cv.height = Math.max(1, Math.round(h));
			const c = cv.getContext('2d')!;
			c.clearRect(0, 0, cv.width, cv.height);
			draw(c);
			const was = gl.getParameter(gl.ACTIVE_TEXTURE) as number;
			gl.activeTexture(gl.TEXTURE0 + unit);
			gl.bindTexture(gl.TEXTURE_2D, tex);
			gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
			gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, cv);
			gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
			gl.activeTexture(was);
		},
		dispose() {
			gl.deleteTexture(tex);
			cv.width = cv.height = 0;
		}
	};
};

/** A texture on a unit of its own that takes what the canvas shows, whenever `copy` is called (right after the frame is drawn:
 *  later there is nothing to take). */
export const pictureOf = (gl: WebGL2RenderingContext, prog: WebGLProgram, unit: number, name: string) => {
	const tex = gl.createTexture()!;
	/** Do something with the texture on its unit, and leave the units as they were. */
	const on = (go: () => void) => {
		const was = gl.getParameter(gl.ACTIVE_TEXTURE) as number;
		gl.activeTexture(gl.TEXTURE0 + unit);
		gl.bindTexture(gl.TEXTURE_2D, tex);
		go();
		gl.activeTexture(was);
	};
	on(() => {
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, null);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
	});
	gl.uniform1i(gl.getUniformLocation(prog, name), unit);
	return {
		copy: (w: number, h: number) => on(() => gl.copyTexImage2D(gl.TEXTURE_2D, 0, gl.RGB8, 0, 0, w, h, 0)),
		dispose: () => gl.deleteTexture(tex)
	};
};
