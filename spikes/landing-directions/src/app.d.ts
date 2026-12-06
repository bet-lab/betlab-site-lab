// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces
declare global {
	namespace App {
		// interface Error {}
		// interface Locals {}
		// interface PageData {}
		interface PageState {
			/** Board v6: this history step opened 스펙 from a card on this tab; going back returns there. */
			specFrom?: 'studies' | 'compare';
		}
		// interface Platform {}
	}
}

export {};
