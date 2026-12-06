import { describe, expect, it, vi } from 'vitest';
import { App, MarkdownView, Notice } from 'obsidian-test-mocks/obsidian';
import PropertiesPdfExportPlugin from '../src/main';
import { DEFAULT_SETTINGS } from '../src/header';
import manifest from '../manifest.json';

function setup() {
	const plugin = new PropertiesPdfExportPlugin(App.createConfigured__({files:{'a.md':'# Hello'}}) as never, manifest as never);
	const el = document.createElement('div');
	el.append(document.createElement('p'));
	const ctx = { sourcePath:'a.md',docId:'one',frontmatter:{author:'Ada'}, getSectionInfo:()=>({lineStart:0,lineEnd:4,text:'---\nauthor: Ada\n---\n# Hello'}),addChild:()=>{} };
	return {plugin,el,ctx};
}
describe('render lifecycle', () => {
	it('loads default settings', async()=>{const {plugin}=setup();await plugin.loadSettings();expect(plugin.settings).toEqual(DEFAULT_SETTINGS);});
	it('adds one header across repeated calls', async()=>{const {plugin,el,ctx}=setup();await plugin.process(el,ctx);await plugin.process(el,ctx);expect(el.querySelectorAll('.ppe-header')).toHaveLength(1);});
	it('does not add a later section header', async()=>{const {plugin,el,ctx}=setup();ctx.getSectionInfo=()=>({lineStart:5,lineEnd:6,text:''});await plugin.process(el,ctx);expect(el.querySelector('.ppe-header')).toBeNull();});
	it('handles unknown section', async()=>{const {plugin,el,ctx}=setup();ctx.getSectionInfo=()=>null as never;await plugin.process(el,ctx);expect(el.querySelector('.ppe-header')).toBeNull();});
	it('removes an existing disabled header', async()=>{const {plugin,el,ctx}=setup();await plugin.process(el,ctx);plugin.settings.enabled=false;await plugin.process(el,ctx);expect(el.querySelector('.ppe-header')).toBeNull();});
	it('uses source context values', async()=>{const {plugin,el,ctx}=setup();ctx.sourcePath='Other/a.md';ctx.frontmatter.author='Grace';await plugin.process(el,ctx);expect(el.querySelector('dd')?.textContent).toBe('Grace');});
	it('skips rendering after plugin unload', async()=>{const {plugin,el,ctx}=setup();plugin.onunload();await plugin.process(el,ctx);expect(el.querySelector('.ppe-header')).toBeNull();});
	it('handles missing getSectionInfo without throwing', async () => {
		const { plugin, el, ctx } = setup();
		const print = document.createElement('div');
		print.className = 'print';
		const root = document.createElement('div');
		root.className = 'markdown-preview-view';
		print.append(root);
		root.append(el);
		const partialCtx = { ...ctx, getSectionInfo: undefined as never };
		await plugin.process(el, partialCtx);
		expect(root.querySelectorAll('.ppe-header')).toHaveLength(1);
	});
	it('removes rendered headers from open MarkdownViews on unload', () => {
		const { plugin } = setup();
		const containerEl = document.createElement('div');
		const header = document.createElement('section');
		header.className = 'ppe-header';
		containerEl.append(header);
		const view = Object.create(MarkdownView.prototype) as MarkdownView;
		Object.defineProperty(view, 'containerEl', { value: containerEl });
		Object.defineProperty(view, 'previewMode', { value: { rerender: vi.fn() } });
		vi.spyOn(plugin.app.workspace, 'iterateAllLeaves').mockImplementation((cb) => {
			cb({ view } as never);
		});
		plugin.onunload();
		expect(containerEl.querySelector('.ppe-header')).toBeNull();
	});
	it('warns when toggling preview on while PDF headers are disabled', async () => {
		const { plugin } = setup();
		const notices: string[] = [];
		const spy = vi.spyOn(Notice.prototype as unknown as { constructor__(): void }, 'constructor__').mockImplementation(function (this: Notice) {
			notices.push(this.messageEl.textContent ?? '');
		});
		let commandCallback: (() => Promise<void>) | undefined;
		vi.spyOn(plugin, 'addCommand').mockImplementation((cmd) => {
			if (cmd.id === 'toggle-header-preview') commandCallback = cmd.callback as () => Promise<void>;
			return cmd;
		});
		await plugin.onload();
		plugin.settings.enabled = false;
		plugin.settings.preview = false;
		await commandCallback?.();
		spy.mockRestore();
		expect(notices.some(n => n.includes('Include properties in PDF'))).toBe(true);
		plugin.onunload();
	});
	it('switches header layout between table and compact via command', async () => {
		const { plugin } = setup();
		const notices: string[] = [];
		const spy = vi.spyOn(Notice.prototype as unknown as { constructor__(): void }, 'constructor__').mockImplementation(function (this: Notice) {
			notices.push(this.messageEl.textContent ?? '');
		});
		const saved = vi.spyOn(plugin, 'saveData');
		let switchCallback: (() => Promise<unknown>) | undefined;
		vi.spyOn(plugin, 'addCommand').mockImplementation((cmd) => {
			if (cmd.id === 'switch-header-layout') switchCallback = cmd.callback as () => Promise<unknown>;
			return cmd;
		});
		await plugin.onload();
		expect(plugin.settings.layout).toBe('table');
		await switchCallback?.();
		expect(plugin.settings.layout).toBe('compact');
		expect(saved).toHaveBeenLastCalledWith(expect.objectContaining({ layout: 'compact' }));
		await switchCallback?.();
		expect(plugin.settings.layout).toBe('table');
		expect(saved).toHaveBeenLastCalledWith(expect.objectContaining({ layout: 'table' }));
		spy.mockRestore();
		expect(notices).toContain('Header layout set to Compact.');
		expect(notices).toContain('Header layout set to Table.');
		plugin.onunload();
	});
});

describe('print ownership', () => {
	it('prints once with null section information outside frontmatter', async () => {
		const {plugin,el,ctx}=setup();
		const print=document.createElement('div'); print.className='print';
		const root=document.createElement('div'); root.className='markdown-preview-view'; print.append(root);
		el.className='mod-frontmatter mod-ui'; root.append(el);
		ctx.getSectionInfo=()=>null as never;
		await plugin.process(el,ctx); await plugin.process(root,ctx);
		expect(root.querySelectorAll('.ppe-header')).toHaveLength(1);
		expect(root.firstElementChild?.classList.contains('ppe-header')).toBe(true);
		expect(el.querySelector('.ppe-header')).toBeNull();
	});
	it('uses the first content section after hidden frontmatter with no section info', async () => {
		const {plugin,el,ctx}=setup(); const root=document.createElement('div'); root.className='markdown-preview-sizer'; root.append(el);
		el.className='mod-frontmatter mod-ui'; ctx.getSectionInfo=()=>null as never;
		await plugin.process(el,ctx); expect(el.querySelector('.ppe-header')).toBeNull();
		const first=document.createElement('div');root.append(first);await plugin.process(first,ctx);
		expect(first.querySelector('.ppe-header')).not.toBeNull();
		const later=document.createElement('div');root.append(later); await plugin.process(later,ctx);
		expect(root.querySelectorAll('.ppe-header')).toHaveLength(1);
	});
});
