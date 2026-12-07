// Computes the forms off the main thread, one request at a time, and hands the buffers over.
import { makeForm, type FormId, type FormParams } from './forms.js';

export type Request = { id: FormId; params: FormParams; tag: number };
export type Reply = {
	id: FormId;
	tag: number;
	keys: { pos: Int16Array; meta: Uint8Array; radius: number }[];
	box: { ax: number; ay: number; cx: number; cy: number };
};

self.onmessage = (event: MessageEvent<Request>) => {
	const { id, params, tag } = event.data;
	const form = makeForm(id, params);
	const reply: Reply = { id, tag, keys: form.keys, box: form.box };
	const transfer = form.keys.flatMap((k) => [k.pos.buffer, k.meta.buffer]);
	(self as unknown as { postMessage(m: Reply, t: Transferable[]): void }).postMessage(reply, transfer);
};
