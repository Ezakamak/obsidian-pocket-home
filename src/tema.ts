/* Uyumlu tema: depo kökündeki theme.css eklentinin içinde de gelir, kullanıcı isterse kasasının tema klasörüne yazılır. */
import type { App } from 'obsidian';
import TEMA from 'tema';

/** Obsidian'ın belgelenmemiş tema yöneticisi. Uçları yoksa kullanıcı temayı Görünüm ayarından seçer. */
interface TemaYonetici { theme?: string; readThemes?: () => unknown; setTheme?: (ad: string) => void }
const yonetici = (app: App): TemaYonetici | undefined => (app as unknown as { customCss?: TemaYonetici }).customCss;
const klasor = (app: App): string => `${app.vault.configDir}/themes/${TEMA.manifest.name}`;

export type TemaDurum = 'yok' | 'eski' | 'secilmedi' | 'acik';
export async function temaDurum(app: App): Promise<TemaDurum> {
	const a = app.vault.adapter, f = `${klasor(app)}/theme.css`;
	if (!(await a.exists(f))) return 'yok';
	if ((await a.read(f)) !== TEMA.css) return 'eski';
	return yonetici(app)?.theme === TEMA.manifest.name ? 'acik' : 'secilmedi';
}
/** Yazar ve seçer. Seçim yapılamadıysa false döner. */
export async function temaKur(app: App): Promise<boolean> {
	const a = app.vault.adapter, k = klasor(app), y = yonetici(app);
	for (const d of [`${app.vault.configDir}/themes`, k]) if (!(await a.exists(d))) await a.mkdir(d);
	await a.write(`${k}/manifest.json`, JSON.stringify(TEMA.manifest, null, '\t') + '\n');
	await a.write(`${k}/theme.css`, TEMA.css);
	if (!y?.setTheme) return false;
	await y.readThemes?.();
	y.setTheme(TEMA.manifest.name);
	return true;
}
