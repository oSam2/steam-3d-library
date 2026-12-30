export interface BoxDimensions {
	/** Width in mm */
	width: number;
	/** Height in mm */
	height: number;
	/** Depth (thickness) in mm */
	depth: number;
}

export interface SteamFallbackAssets {
	front: string;
	frontAlt: string;
	back: string;
	backAlt: string;
	logo: string;
}

export interface SteamStoreDetails {
	name: string;
	shortDescription: string;
	headerImage: string;
	screenshots: string[];
	badges: string[];
	developers: string;
	publishers: string;
	releaseDate: string;
	minRequirements: string;
}

export interface PluginSettings {
	always3DShelf: boolean;
	hoverAutoSpin: boolean;
	shelfTilt: 'left' | 'right';
}

export const MODERN_CASE_DIMENSIONS: BoxDimensions = {
	width: 135,
	height: 190,
	depth: 15,
};

const SETTINGS_STORAGE_KEY = 'bigbox_viewer_settings_v1';
const storeDetailsCache = new Map<string, SteamStoreDetails | null>();

function getSteamLanguage(): string {
	const lang = (navigator.language || 'en').toLowerCase();
	if (lang.startsWith('pt-br') || lang === 'pt') return 'brazilian';
	if (lang.startsWith('pt')) return 'portuguese';
	if (lang.startsWith('es')) return 'spanish';
	if (lang.startsWith('fr')) return 'french';
	if (lang.startsWith('de')) return 'german';
	if (lang.startsWith('it')) return 'italian';
	if (lang.startsWith('ja')) return 'japanese';
	if (lang.startsWith('ko')) return 'koreana';
	if (lang.startsWith('ru')) return 'russian';
	if (lang.startsWith('zh-cn')) return 'schinese';
	if (lang.startsWith('zh')) return 'tchinese';
	return 'english';
}

function stripHtml(html: string): string {
	return html
		.replace(/<br\s*\/?>/gi, ' • ')
		.replace(/<\/li>/gi, ' • ')
		.replace(/<[^>]+>/g, '')
		.replace(/&amp;/g, '&')
		.replace(/&quot;/g, '"')
		.replace(/&#39;/g, "'")
		.replace(/&trade;/g, '™')
		.replace(/&reg;/g, '®')
		.replace(/\s+/g, ' ')
		.replace(/(?:\s*•\s*)+/g, ' • ')
		.replace(/^•\s*|\s*•$/g, '')
		.trim();
}

function trimToCompleteSentence(text: string, maxChars: number): string {
	if (text.length <= maxChars) return text;
	const sliced = text.slice(0, maxChars);
	const lastDot = Math.max(sliced.lastIndexOf('. '), sliced.lastIndexOf('! '), sliced.lastIndexOf('? '));
	if (lastDot >= 60) {
		return sliced.slice(0, lastDot + 1).trim();
	}
	const exactEnd = Math.max(sliced.lastIndexOf('.'), sliced.lastIndexOf('!'), sliced.lastIndexOf('?'));
	if (exactEnd >= 60) {
		return sliced.slice(0, exactEnd + 1).trim();
	}
	const lastSpace = sliced.lastIndexOf(' ');
	return `${(lastSpace > 40 ? sliced.slice(0, lastSpace) : sliced).trim()}...`;
}

function extractAboutText(aboutHtml: string, shortFallback: string): string {
	if (!aboutHtml) return trimToCompleteSentence(stripHtml(shortFallback), 360);
	const cleaned = aboutHtml
		.replace(/<(?:img|video|iframe|source)[^>]*>/gi, ' ')
		.replace(/<h[1-6][^>]*>[\s\S]*?<\/h[1-6]>/gi, ' ')
		.replace(/<\/p>/gi, '\n')
		.replace(/<br\s*\/?>/gi, '\n');
	const plain = stripHtml(cleaned).replace(/\s*•\s*/g, ' ').trim();
	if (plain.length < 40) {
		return trimToCompleteSentence(stripHtml(shortFallback), 360);
	}
	return trimToCompleteSentence(plain, 360);
}

function isSafeHttpsUrl(url: unknown): url is string {
	return typeof url === 'string' && /^https:\/\//i.test(url);
}

export async function fetchSteamStoreDetails(appId: string): Promise<SteamStoreDetails | null> {
	const cleanId = appId.replace(/\D/g, '');
	if (!cleanId) return null;
	if (storeDetailsCache.has(cleanId)) {
		return storeDetailsCache.get(cleanId) ?? null;
	}

	try {
		const url = `https://store.steampowered.com/api/appdetails?appids=${cleanId}&l=${getSteamLanguage()}`;
		const resp = await fetch(url);
		if (!resp.ok) {
			storeDetailsCache.set(cleanId, null);
			return null;
		}
		const parsed = await resp.json();
		const entry = parsed?.[cleanId];
		if (!entry?.success || !entry?.data) {
			storeDetailsCache.set(cleanId, null);
			return null;
		}

		const data = entry.data;
		const screenshots: string[] = Array.isArray(data.screenshots)
			? data.screenshots
					.slice(0, 2)
					.map((s: any) => s?.path_thumbnail || s?.path_full)
					.filter(isSafeHttpsUrl)
			: [];

		const genres: string[] = Array.isArray(data.genres)
			? data.genres.slice(0, 2).map((g: any) => g?.description).filter((v: unknown): v is string => typeof v === 'string' && v.length > 0)
			: [];
		const categories: string[] = Array.isArray(data.categories)
			? data.categories.slice(0, 2).map((c: any) => c?.description).filter((v: unknown): v is string => typeof v === 'string' && v.length > 0)
			: [];
		const badges = [...genres, ...categories].slice(0, 4);

		const minReqRaw =
			typeof data.pc_requirements?.minimum === 'string' ? data.pc_requirements.minimum : '';
		const minRequirements = stripHtml(minReqRaw)
			.replace(/^(Minimum|Mínimos)\s*:?\s*•?\s*/i, '')
			.slice(0, 240);

		const details: SteamStoreDetails = {
			name: typeof data.name === 'string' && data.name ? data.name : `App ${cleanId}`,
			shortDescription: extractAboutText(
				typeof data.about_the_game === 'string' ? data.about_the_game : '',
				typeof data.short_description === 'string' ? data.short_description : ''
			),
			headerImage: isSafeHttpsUrl(data.header_image) ? data.header_image : '',
			screenshots,
			badges,
			developers: Array.isArray(data.developers) ? data.developers.join(', ') : '',
			publishers: Array.isArray(data.publishers) ? data.publishers.join(', ') : '',
			releaseDate: typeof data.release_date?.date === 'string' ? data.release_date.date : '',
			minRequirements,
		};

		storeDetailsCache.set(cleanId, details);
		return details;
	} catch {
		storeDetailsCache.set(cleanId, null);
		return null;
	}
}

export function getLocalSteamAppName(appId: string): string | undefined {
	const cleanId = Number(appId.replace(/\D/g, ''));
	if (!cleanId) return undefined;
	try {
		const overview = (window as any).appStore?.GetAppOverviewByAppID?.(cleanId);
		if (typeof overview?.display_name === 'string' && overview.display_name.trim()) {
			return overview.display_name.trim();
		}
	} catch {
		// Ignore if appStore is unavailable
	}
	return undefined;
}

export function getSteamFallbackAssets(appId: string, coverUrl?: string): SteamFallbackAssets {
	const cleanId = appId.replace(/\D/g, '');
	const base = `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${cleanId}`;
	return {
		front: `${base}/library_600x900_2x.jpg`,
		frontAlt: isSafeHttpsUrl(coverUrl) ? coverUrl : `${base}/library_600x900.jpg`,
		back: `${base}/library_hero.jpg`,
		backAlt: `${base}/header.jpg`,
		logo: `${base}/logo.png`,
	};
}

export function getPluginSettings(): PluginSettings {
	try {
		const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
		if (!raw) {
			return { always3DShelf: true, hoverAutoSpin: false, shelfTilt: 'right' };
		}
		const parsed = JSON.parse(raw);
		return {
			always3DShelf: parsed?.always3DShelf !== undefined ? Boolean(parsed.always3DShelf) : true,
			hoverAutoSpin: parsed?.hoverAutoSpin !== undefined ? Boolean(parsed.hoverAutoSpin) : false,
			shelfTilt: parsed?.shelfTilt === 'left' ? 'left' : 'right',
		};
	} catch {
		return { always3DShelf: true, hoverAutoSpin: false, shelfTilt: 'right' };
	}
}

export function savePluginSettings(next: PluginSettings): void {
	try {
		localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next));
	} catch {
		// Ignore storage quota errors
	}
}
