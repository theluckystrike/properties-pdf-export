import type { Layout, PropertyRow } from './header';

/** Render with DOM text nodes so property text cannot inject HTML or load remote resources. */
export function renderHeader(container: HTMLElement, rows: PropertyRow[], layout: Layout, preview: boolean): HTMLElement {
	const header = container.createEl('section');
	header.className = `ppe-header ppe-${layout}${preview ? ' ppe-preview' : ''}`;
	header.setAttribute('role', 'region');
	header.setAttribute('aria-label', 'Note properties');
	header.setAttribute('data-layout', layout);
	header.setAttribute('data-preview', preview ? 'true' : 'false');
	header.setAttribute('data-row-count', String(rows.length));
	const title = header.createDiv();
	title.className = 'ppe-title';
	title.setAttribute('role', 'heading');
	title.setAttribute('aria-level', '2');
	title.textContent = 'Properties';
	header.append(title);
	const list = header.createEl('dl');
	list.setAttribute('aria-label', 'Property list');
	for (const row of rows) {
		const pair = list.createDiv();
		const key = pair.createEl('dt');
		key.textContent = row.key;
		const value = pair.createEl('dd');
		value.textContent = row.value;
		if (row.value.trim() === '') {
			value.setAttribute('data-empty', 'true');
			value.setAttribute('aria-label', 'Empty');
		}
		pair.append(key, value);
		list.append(pair);
	}
	header.append(list);
	return header;
}
