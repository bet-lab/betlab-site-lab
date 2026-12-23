/**
 * Calls `change` each time the screen's pixel ratio changes (zoom, a move to another screen). The CSS
 * size stays the same then, so a size observer says nothing. Returns what ends the watch.
 */
export function watchRatio(change: () => void): () => void {
	// a query matches one ratio only, so each change arms the next one
	let query: MediaQueryList;
	const arm = () => {
		query = matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`);
		query.addEventListener('change', onChange);
	};
	const disarm = () => query.removeEventListener('change', onChange);
	const onChange = () => {
		disarm();
		arm();
		change();
	};
	arm();
	return disarm;
}
