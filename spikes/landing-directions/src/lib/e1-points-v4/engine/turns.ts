// Long work done a little at a time: while a place is being made ready the page goes on being drawn, scrolled and
// answered, also where the machine is slow.

/** how long (ms) the work goes on before the browser has its turn */
const TURN = 6;

/** What waits to be drawn or answered is, and the work goes on right after. */
const next = () =>
	new Promise<void>((go) => {
		const { port1, port2 } = new MessageChannel();
		port1.onmessage = () => {
			port1.close();
			go();
		};
		port2.postMessage(0);
	});

/** Inside a long loop: `if (turns.due()) await turns.rest();` — which fails once the work is not wanted any more (`off`). */
export class Turns {
	private since = performance.now();
	constructor(private off?: () => boolean) {}
	due() {
		return performance.now() - this.since > TURN;
	}
	async rest() {
		await next();
		if (this.off?.()) throw new DOMException('the work was called off', 'AbortError');
		this.since = performance.now();
	}
}
