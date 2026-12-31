/* Deneme için küçük bir Obsidian: bellekteki kasa ve ekranın kullandığı uçlar. */
import moment_ from 'moment';
import DOMPurify from 'dompurify';
export const moment = moment_;
export const normalizePath = (p: string) => p.replace(/\\/g, '/').replace(/\/+/g, '/').replace(/^\/|\/$/g, '') || '/';
export class TFolder { children: any[] = []; parent: any = null; constructor(public path: string) {} get name() { return this.path.split('/').pop()!; } }
export class TFile { parent: any = null; stat = { ctime: Date.now(), mtime: Date.now(), size: 0 }; constructor(public path: string) {} get name() { return this.path.split('/').pop()!; } get extension() { return this.name.split('.').pop()!; } get basename() { return this.name.replace(/\.[^.]+$/, ''); } }
class Olay { l: Record<string, any[]> = {}; on(n: string, f: any) { (this.l[n] ??= []).push(f); return { n, f }; } trigger(n: string, ...a: any[]) { (this.l[n] ?? []).forEach((f) => f(...a)); } }
export class Vault extends Olay {
	m = new Map<string, any>([['/', new TFolder('/')]]); d = new Map<string, string>();
	configDir = '.obsidian'; yf = new Map<string, string>();
	adapter = { exists: async (p: string) => this.yf.has(p), read: async (p: string) => this.yf.get(p)!, mkdir: async (p: string) => { this.yf.set(p, ''); }, write: async (p: string, s: string) => { if (!this.yf.has(p.split('/').slice(0, -1).join('/'))) throw Error('klasör yok ' + p); this.yf.set(p, s); } };
	getRoot() { return this.m.get('/'); }
	getAbstractFileByPath(p: string) { return this.m.get(p) ?? null; }
	getFileByPath(p: string) { const f = this.m.get(p); return f instanceof TFile ? f : null; }
	getFolderByPath(p: string) { const f = this.m.get(p); return f instanceof TFolder ? f : null; }
	getFiles() { return [...this.m.values()].filter((f) => f instanceof TFile); }
	getMarkdownFiles() { return [...this.m.values()].filter((f) => f instanceof TFile && f.extension === 'md'); }
	getResourcePath(f: TFile) { return 'resim/w_folder.webp?' + encodeURIComponent(f.path); }
	private ko(f: any) { const u = f.path.split('/').slice(0, -1).join('/') || '/'; const p = this.m.get(u); if (!p) throw Error('üst klasör yok: ' + u); f.parent = p; p.children.push(f); this.m.set(f.path, f); }
	async createFolder(p: string) { if (this.m.has(p)) throw Error('Folder already exists.'); this.ko(new TFolder(p)); }
	async create(p: string, s: string) { await 0; if (this.m.has(p)) throw Error('File already exists.'); const f = new TFile(p); this.ko(f); this.d.set(p, s); this.trigger('create', f); return f; }
	async cachedRead(f: TFile) { return this.d.get(f.path) ?? ''; }
	async process(f: TFile, is: (s: string) => string) { const y = is(this.d.get(f.path)!); this.d.set(f.path, y); f.stat.mtime = Date.now(); this.trigger('modify', f); return y; }
}
export const app: any = { vault: new Vault(), loadLocalStorage: (k: string) => ((globalThis as any).DEPO ??= {})[k] ?? null, saveLocalStorage: (k: string, v: string | null) => { const d = ((globalThis as any).DEPO ??= {}); if (v === null) delete d[k]; else d[k] = v; }, plugins: { manifests: {} as Record<string, unknown>, enabledPlugins: new Set<string>() }, commands: { executeCommandById(k: string) { (globalThis as any).KOMUT = k; return true; } }, customCss: { theme: '', setTheme(a: string) { this.theme = a; } }, metadataCache: Object.assign(new Olay(), { getFileCache(f: TFile) { const m = /^---\n([\s\S]*?)\n---/.exec(app.vault.d.get(f.path) ?? ''); return { frontmatter: m ? Object.fromEntries(m[1]!.split('\n').map((x) => { const [k, ...v] = x.split(':'); const s = v.join(':').trim(); return [k, /^\d+$/.test(s) ? +s : s]; })) : undefined }; }, getFirstLinkpathDest: () => null }),
	fileManager: { async processFrontMatter(f: TFile, is: any) { await app.vault.process(f, (s: string) => { const m = /^---\n([\s\S]*?)\n---\n?/.exec(s), o: any = app.metadataCache.getFileCache(f).frontmatter ?? {}; is(o); return `---\n${Object.entries(o).map(([k, v]) => `${k}: ${v}`).join('\n')}\n---\n` + (m ? s.slice(m[0].length) : s); }); } },
	internalPlugins: { getPluginById: () => ({ instance: { options: { folder: 'Günlük', format: 'YYYY-MM-DD' } } }) },
	workspace: Object.assign(new Olay(), { acilan: [] as string[], yaprak: null as any, leftSplit: { collapse() { (globalThis as any).PANEL = 'kapandı'; } }, containerEl: document.body, getActiveViewOfType: () => null, onLayoutReady: (f: any) => f(), getLeavesOfType() { return [app.workspace.yaprak, (globalThis as any).YAPRAK2].filter(Boolean); }, async revealLeaf() {}, getLeaf() { const y: any = { async openFile(f: TFile) { app.workspace.acilan.push(f.path); }, async setViewState({ type }: any) { app.workspace.yaprak = y; y.view = (globalThis as any).KAYIT[type](y); await y.view.onOpen(); } }; return y; } }) };
/* KAP2, ICERIK2: ikinci görünümün kapları (ortak.cjs ikinci()) */
export class View {}
export class ItemView extends View { containerEl = ((globalThis as any).KAP2 ?? document.querySelector('#yaprak')) as HTMLElement; contentEl = ((globalThis as any).ICERIK2 ?? document.querySelector('#icerik')) as HTMLElement; app = app; constructor(public leaf: any) { super(); } }
export const Platform = { isMobile: true };
export class Notice { constructor(m: string) { ((globalThis as any).BILDIRIM ??= []).push(m); } }
export class Plugin { app = app; manifest = { id: 'pocket-home' }; async loadData() { return (globalThis as any).VERI; } async saveData(d: any) { ((globalThis as any).KAYITLAR ??= []).push(Date.now()); (globalThis as any).VERI = JSON.parse(JSON.stringify(d)); } registerView(t: string, f: any) { ((globalThis as any).KAYIT ??= {})[t] = f; } addRibbonIcon() {} registerExtensions(l: string[], t: string) { for (const u of l) ((globalThis as any).UZANTI ??= {})[u] = t; } addCommand() {} addSettingTab(s: any) { (globalThis as any).SEKME = s; } registerEvent() {} registerInterval() {} registerDomEvent(e: any, n: string, f: any) { e.addEventListener(n, f); } }
/* AYAR113: 1.13 ve sonrası; ayarları tanımlardan Obsidian çizer */
export const requireApiVersion = (_s: string) => !!(globalThis as any).AYAR113;
export class PluginSettingTab { containerEl = document.createElement('div'); settingItems: any[] = []; private bit: (() => void)[] = []; constructor(public app: any, public p: any) {} getSettingDefinitions(): any[] { return []; } update() { this.settingItems = this.getSettingDefinitions(); this.bit.splice(0).forEach((f) => f()); const c = this.containerEl; c.replaceChildren(); for (const o of this.settingItems) { const g = o.items ? c.appendChild(document.createElement('section')) : c; if (o.items) g.dataset.bas = o.heading; for (const q of o.items ?? [o]) { const t = q.render(new Setting(g).setName(q.name), null); if (t) this.bit.push(t); } } } }
class Oge { constructor(public el: HTMLElement) {} setPlaceholder() { return this; } setValue(v: any) { (this.el as any).value = v; return this; } onChange(f: any) { this.el.oninput = () => f((this.el as any).value); return this; } setButtonText(t: string) { this.el.textContent = t; return this; } onClick(f: any) { this.el.onclick = f; return this; } addOption(k: string, a: string) { const o = document.createElement('option'); o.value = k; o.textContent = a; this.el.append(o); return this; } setIcon() { return this; } setCta() { return this; } setTooltip() { return this; } }
export class Setting { el = document.createElement('div'); settingEl = this.el; constructor(c: HTMLElement) { c.append(this.el); } setName(s: string) { this.el.dataset.ad = s; return this; } setDesc() { return this; } setHeading() { return this; } private ek(t: string, f: any) { const e = document.createElement(t); this.el.append(e); f(new Oge(e)); return this; } addText(f: any) { return this.ek('input', f); } addDropdown(f: any) { return this.ek('select', f); } addToggle(f: any) { return this.ek('input', f); } addButton(f: any) { return this.ek('button', f); } addExtraButton(f: any) { return this.ek('button', f); } }
export const debounce = (f: any, n: number) => { let t: any; return (...a: any[]) => { clearTimeout(t); t = setTimeout(() => f(...a), n); }; };
/* CANLI_CEVAP: test/veri/<kart>.js dosyalarının yanıtları. Yanıt { __durum, metin } ise durum kodu da verilir. */
export async function requestUrl({ url, ...istek }: { url: string; method?: string; body?: string; headers?: Record<string, string> }) { const g = globalThis as any; (g.ISTEK ??= []).push(url); (g.IZ ??= []).push([Date.now(), url]); let y = g.CEVAP?.(url, istek); for (const f of g.CANLI_CEVAP ?? []) if (y === undefined) y = f(url, istek); if (y instanceof Promise) y = await y; if (y === undefined) return { status: 503, text: '' }; const d = y?.__durum ? y : { __durum: 200, metin: y }, text = typeof d.metin === 'string' ? d.metin : JSON.stringify(d.metin); return { status: d.__durum, text, get arrayBuffer() { return new TextEncoder().encode(text).buffer; } }; }
const p = HTMLElement.prototype as any; p.empty = function () { this.replaceChildren(); }; p.addClass = function (...c: string[]) { this.classList.add(...c); }; p.createEl = function (t: string, o: any = {}) { const e = document.createElement(t); if (o.cls) e.className = o.cls; if (o.text) e.textContent = o.text; this.append(e); return e; }; p.createDiv = function (o: any) { return this.createEl('div', o); };
/* Obsidian'daki gibi DOMPurify, ama varsayılan (en dar) izinlerle: gerçeğinden az şey geçirir. Temizleyicinin attığı her öğe ve öznitelik hata yazılır ki ekranda eksik kalan fark edilsin. */
export const sanitizeHTMLToDom = (h: string): DocumentFragment => {
	const say = (k: ParentNode) => [...k.querySelectorAll('*')].map((e) => e.tagName.toLowerCase() + [...e.attributes].map((a) => ' ' + a.name).sort().join('')).sort().join('\n');
	const t = document.createElement('template'); t.innerHTML = h; const f = DOMPurify.sanitize(h, { RETURN_DOM_FRAGMENT: true, FORBID_TAGS: ['style'] }) as unknown as DocumentFragment, a = say(t.content).split('\n'), b = new Set(say(f).split('\n')), fark = a.filter((x) => !b.has(x));
	if (fark.length) console.error('temizleyici değiştirdi: ' + fark.slice(0, 3).join(' | '));
	return document.importNode(f, true);
};
/* Obsidian'ın öğelere eklediği yöntem */
(HTMLElement.prototype as any).setCssProps = function (this: HTMLElement, p: Record<string, string>) { for (const [k, v] of Object.entries(p)) this.style.setProperty(k, v); };
