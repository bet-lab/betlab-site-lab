// Puts a line into one of the app's lists (an exported array or object of a TypeScript file) and leaves the rest of the
// file as it is, comments and all. The list is found by reading the file as TypeScript does, not by its looks.
import ts from 'typescript';

/** A text as the lists write it: in single quotes. */
export const quoted = (text) => `'${text.replace(/[\\']/g, '\\$&')}'`;

/**
 * The lines of the list a file exports as `name`: the name of each (an object's key, or the `slug` of an array's
 * object) with its place in the text, and where the list itself opens and closes.
 */
function listIn(text, name) {
	const source = ts.createSourceFile('list.ts', text, ts.ScriptTarget.Latest, true);
	let list;
	for (const node of source.statements)
		if (ts.isVariableStatement(node)) for (const d of node.declarationList.declarations) if (d.name.getText(source) === name) list = d.initializer;
	while (list && (ts.isAsExpression(list) || ts.isSatisfiesExpression(list) || ts.isParenthesizedExpression(list))) list = list.expression;
	const nameOf = (p) => (p?.name && (ts.isStringLiteralLike(p.name) || ts.isIdentifier(p.name)) ? p.name.text : undefined);
	const slugOf = (o) => {
		const slug = ts.isObjectLiteralExpression(o) ? o.properties.find((p) => nameOf(p) === 'slug') : undefined;
		return slug && ts.isPropertyAssignment(slug) && ts.isStringLiteralLike(slug.initializer) ? slug.initializer.text : undefined;
	};
	const [items, read] =
		list && ts.isArrayLiteralExpression(list) ? [list.elements, slugOf] : list && ts.isObjectLiteralExpression(list) ? [list.properties, nameOf] : [];
	if (!items) throw new Error(`no list "${name}" to put a line in`);
	return { rows: items.map((n) => ({ name: read(n), from: n.getStart(source), to: n.end })), open: list.getStart(source) + 1, close: list.end - 1 };
}

/**
 * The text with `row` (no comma at its end) put into the list `name`: after the last line that `after` picks by its
 * name (of several, the first that picks one), or first in the list when none does and `first` is set, else last.
 */
export function withRow(text, name, row, after, first = false) {
	const { rows, open, close } = listIn(text, name);
	const lineOf = (at) => text.slice(text.lastIndexOf('\n', at - 1) + 1, at);
	const indent = rows.length ? lineOf(rows[0].from).match(/^\s*/)[0] : `${lineOf(open).match(/^\s*/)[0]}\t`;
	const lastOf = (pick) => rows.findLast((r) => r.name !== undefined && pick(r.name));
	const beside = [after].flat().map(lastOf).find(Boolean) ?? (first ? undefined : rows.at(-1));
	if (!beside) {
		// (its first line can have a comment of its own above it: before that)
		const rest = text.slice(open, close);
		return `${text.slice(0, open)}\n${indent}${row}${rows.length ? ',' : ''}${/^\s*\n/.test(rest) ? rest : `\n${rest}`}${text.slice(close)}`;
	}
	// The line it goes under: with its comma, and a comment after it on the same line.
	const next = rows[rows.indexOf(beside) + 1]?.from ?? close;
	const between = text.slice(beside.to, next);
	const comma = between.match(/^\s*,/)?.[0];
	const rest = between.slice(comma?.length ?? 0);
	const same = rest.match(/^[^\S\n]*(\/\/[^\n]*|\/\*[^\n]*?\*\/)?[^\S\n]*(?=\n)/)?.[0] ?? '';
	return `${text.slice(0, beside.to)}${comma ?? ','}${same}\n${indent}${row}${comma ? ',' : ''}${rest.slice(same.length)}${text.slice(next)}`;
}
