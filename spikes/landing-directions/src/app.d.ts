// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces
declare global {
	namespace App {
		// interface Error {}
		// interface Locals {}
		// interface PageData {}
		interface PageState {
			/** The board: this history step opened 스펙 from a card on this tab; going back returns there. */
			specFrom?: 'studies' | 'compare';
			/** How many steps back that card is (1 on the card's own step, more after 스펙 ↔ 용어 사전). */
			specDepth?: number;
			/** The board: this history step is the live view, opened so; going back closes it, forward opens it again. */
			viewer?: { startId: string; startAt?: number; autoplay?: boolean; study?: boolean };
		}
		// interface Platform {}
	}
}

export {};
