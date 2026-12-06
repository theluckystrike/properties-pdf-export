import { describe, expect, it } from 'vitest';
import { Setting } from 'obsidian';
import { App } from 'obsidian-test-mocks/obsidian';
import {
	PRO_BRAT_CTA_TEXT,
	PRO_MONTHLY_CHECKOUT_URL,
	PRO_SPONSOR_CHECKOUT_URL,
	PRO_VALUE_ACTIVATION_NOTE,
	PRO_VALUE_CTA_PRIMARY_ARIA_LABEL,
	PRO_VALUE_CTA_PRIMARY_TEXT,
	PRO_VALUE_CTA_TEXT,
	PRO_VALUE_HEADLINE,
	PRO_VALUE_MONTHLY_CTA_ARIA_LABEL,
	PRO_VALUE_MONTHLY_CTA_TEXT,
} from '../src/license/github-obsidian';
import PropertiesPdfExportPlugin from '../src/main';
import { PropertiesPdfExportSettingTab } from '../src/settings';
import manifest from '../manifest.json';

function fakePro(active: boolean) {
	return {
		isPro: () => active,
		hasToken: () => active,
		isChecking: () => false,
		getState: () => ({ status: active ? 'pro' : 'signed-out', lastAttemptAt: 0 }),
		onChange: () => () => undefined,
	};
}

describe('ProValueCard in settings', () => {
	it('renders the Pro value card with lifetime CTA, plugin features and activation note when free and hides it when Pro', () => {
		const app = App.createConfigured__({ files: { 'a.md': '' } });
		const plugin = new PropertiesPdfExportPlugin(app as never, manifest as never);
		const tab = new PropertiesPdfExportSettingTab(app as never, plugin);
		const row = tab.getSettingDefinitions().find((item) => 'name' in item && item.name === 'Pro catalog value');
		expect(row).toBeDefined();
		if (!row || !('render' in row) || !row.render || !('visible' in row) || !row.visible) throw new Error('Missing Pro value card row');
		expect(row.visible()).toBe(true);
		const setting = new Setting(document.createElement('div'));
		row.render(setting, {} as never);
		expect(setting.settingEl.textContent).toContain(PRO_VALUE_HEADLINE);
		expect(setting.settingEl.textContent).toContain(PRO_VALUE_ACTIVATION_NOTE);

		const primaryLink = setting.settingEl.querySelector<HTMLAnchorElement>('a.pf-pro-value-card-cta-primary');
		expect(primaryLink?.getAttribute('href')).toBe(PRO_SPONSOR_CHECKOUT_URL);
		expect(primaryLink?.getAttribute('href')).toContain('tier_id=690565');
		expect(primaryLink?.getAttribute('href')).toContain('frequency=one-time');
		expect(primaryLink?.textContent).toBe(PRO_VALUE_CTA_PRIMARY_TEXT);
		expect(primaryLink?.getAttribute('aria-label')).toBe(PRO_VALUE_CTA_PRIMARY_ARIA_LABEL);

		const monthlyLink = setting.settingEl.querySelector<HTMLAnchorElement>('a.pf-pro-value-card-cta-monthly');
		expect(monthlyLink?.getAttribute('href')).toBe(PRO_MONTHLY_CHECKOUT_URL);
		expect(monthlyLink?.getAttribute('href')).toContain('tier_id=690564');
		expect(monthlyLink?.getAttribute('href')).toContain('frequency=recurring');
		expect(monthlyLink?.textContent).toBe(PRO_VALUE_MONTHLY_CTA_TEXT);
		expect(monthlyLink?.getAttribute('aria-label')).toBe(PRO_VALUE_MONTHLY_CTA_ARIA_LABEL);

		const compareLink = setting.settingEl.querySelector<HTMLAnchorElement>('a.pf-pro-value-card-cta');
		expect(compareLink?.getAttribute('href')).toBe('https://notemods.com/pro/go?p=properties-pdf-export&s=settings');
		expect(compareLink?.textContent).toBe(PRO_VALUE_CTA_TEXT);

		const bratLink = setting.settingEl.querySelector<HTMLAnchorElement>('a.pf-pro-value-card-brat');
		expect(bratLink?.textContent).toBe(PRO_BRAT_CTA_TEXT);

		const features = setting.settingEl.querySelectorAll('ul.pf-pro-value-card-features li');
		expect(features).toHaveLength(3);

		plugin.pro = fakePro(true) as never;
		expect(row.visible()).toBe(false);
	});
});
