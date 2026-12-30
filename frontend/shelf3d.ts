import {
	fetchSteamStoreDetails,
	getLocalSteamAppName,
	getPluginSettings,
	getSteamFallbackAssets,
	SteamStoreDetails,
} from './bigbox';
import { SHELF_3D_CSS } from './shelf3d.styles';

const STYLE_ID = 'bigbox-inline-3d-styles';
const PROCESSED_ATTR = 'data-bigbox-inline';

const REST_ROT_X = 4;
const TILT_DEG = 22;
const BOX_SCALE = 0.94;

function getRestRotY(): number {
	return getPluginSettings().shelfTilt === 'left' ? TILT_DEG : -TILT_DEG;
}

export type ExpandModalHandler = (appId: string, title?: string, coverUrl?: string) => void;

type ShelfController = {
	syncMode: (forceRemount?: boolean) => void;
	cleanup: () => void;
};

const activeControllers = new Set<ShelfController>();

export function notifyShelfModeChanged(forceRemount = false) {
	activeControllers.forEach((ctrl) => ctrl.syncMode(forceRemount));
}

function extractAppIdFromImg(img: HTMLImageElement): string | null {
	const src = img.currentSrc || img.src || '';
	if (!src) return null;

	const libraryMatch =
		src.match(/\/(?:librarycache|apps)\/(\d+)\//i) ||
		src.match(/\/assets\/(\d+)[/_]/i) ||
		src.match(/\/(\d+)_library/i);

	if (libraryMatch) return libraryMatch[1];

	const ancestor = img.closest('[data-appid]') as HTMLElement | null;
	if (ancestor?.dataset?.appid) return ancestor.dataset.appid;

	return null;
}

function isLibraryGridCover(img: HTMLImageElement): boolean {
	const src = img.currentSrc || img.src || '';
	if (
		src.includes('library_600x900') ||
		src.includes('library_capsule') ||
		src.includes('_p.jpg') ||
		src.includes('_p.png')
	) {
		return true;
	}
	const rect = img.getBoundingClientRect();
	return rect.width >= 60 && rect.height >= 90 && rect.height > rect.width * 1.15;
}

function createProceduralSpine(
	doc: Document,
	_coverUrl: string,
	boxHeight: number,
	boxDepth: number,
	_gameName?: string,
	developer?: string
): HTMLElement {
	const spine = doc.createElement('div');
	spine.className = 'bigbox-inline-spine';
	Object.assign(spine.style, {
		position: 'relative',
		overflow: 'hidden',
		backgroundColor: '#161a22',
		backgroundImage:
			'linear-gradient(90deg, rgba(0,0,0,0.35) 0%, rgba(255,255,255,0.05) 30%, rgba(255,255,255,0.02) 70%, rgba(0,0,0,0.35) 100%), url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'64\' height=\'64\'%3E%3Cfilter id=\'n\'%3E%3CfeTurbulence type=\'fractalNoise\' baseFrequency=\'0.9\' numOctaves=\'2\' stitchTiles=\'stitch\'/%3E%3C/filter%3E%3Crect width=\'100%25\' height=\'100%25\' filter=\'url(%23n)\' opacity=\'0.05\'/%3E%3C/svg%3E")',
	});

	const badge = doc.createElement('div');
	badge.textContent = 'PC';
	Object.assign(badge.style, {
		position: 'absolute',
		top: '6px',
		zIndex: '2',
		fontSize: `${Math.max(5, Math.round(boxDepth * 0.24))}px`,
		fontWeight: '800',
		color: 'rgba(255,255,255,0.68)',
		border: '1px solid rgba(255,255,255,0.3)',
		padding: '1px 2px',
		borderRadius: '2px',
	});
	spine.appendChild(badge);

	if (developer) {
		const dev = doc.createElement('span');
		dev.textContent = developer.split(',')[0].trim();
		const maxLenPx = boxHeight * 0.55;
		const baseFont = Math.max(6, boxDepth * 0.34);
		const fitFont = maxLenPx / Math.max(1, dev.textContent.length * 0.58);
		const fontSize = Math.max(5, Math.min(baseFont, fitFont));
		Object.assign(dev.style, {
			position: 'absolute',
			bottom: '10px',
			zIndex: '2',
			fontSize: `${fontSize.toFixed(1)}px`,
			fontWeight: '700',
			letterSpacing: '0.4px',
			color: 'rgba(240,244,248,0.82)',
			textShadow: '0 1px 3px rgba(0,0,0,0.85)',
			writingMode: 'vertical-rl',
			textOrientation: 'mixed',
			whiteSpace: 'nowrap',
			maxHeight: `${Math.round(boxHeight * 0.65)}px`,
			overflow: 'hidden',
			textOverflow: 'ellipsis',
		});
		spine.appendChild(dev);
	}

	return spine;
}

function renderProceduralBackInto(
	doc: Document,
	backFace: HTMLElement,
	details: SteamStoreDetails,
	boxWidth: number,
	boxHeight: number
) {
	// Render at a fixed 440px-tall reference layout and scale uniformly to the exact inner face area
	const refH = 440;
	const innerH = Math.max(1, boxHeight - 8);
	const innerW = Math.max(1, boxWidth - 6);
	const scale = innerH / refH;
	const refW = innerW / Math.max(0.1, scale);

	backFace.innerHTML = '';

	const outer = doc.createElement('div');
	Object.assign(outer.style, {
		width: '100%',
		height: '100%',
		overflow: 'hidden',
		borderRadius: '2px 0 0 2px',
		position: 'relative',
		backgroundColor: '#0b0e14',
	});

	const wrap = doc.createElement('div');
	Object.assign(wrap.style, {
		width: `${refW}px`,
		height: `${refH}px`,
		transform: `scale(${scale})`,
		transformOrigin: 'top left',
		background: 'linear-gradient(180deg, #161a22 0%, #0f131a 65%, #0b0e14 100%)',
		overflow: 'hidden',
		display: 'flex',
		flexDirection: 'column',
		color: '#d6dde6',
		fontFamily: 'system-ui, -apple-system, sans-serif',
		boxSizing: 'border-box',
	});

	// Top header banner
	const top = doc.createElement('div');
	Object.assign(top.style, {
		position: 'relative',
		width: '100%',
		height: '33%',
		flexShrink: '0',
		overflow: 'hidden',
	});
	if (details.headerImage) {
		const hImg = doc.createElement('img');
		hImg.src = details.headerImage;
		hImg.draggable = false;
		Object.assign(hImg.style, { width: '100%', height: '100%', objectFit: 'cover', display: 'block' });
		top.appendChild(hImg);
	}
	const fade = doc.createElement('div');
	Object.assign(fade.style, {
		position: 'absolute',
		inset: '0',
		background: 'linear-gradient(180deg, transparent 55%, #131720 100%)',
	});
	top.appendChild(fade);
	wrap.appendChild(top);

	// Body
	const body = doc.createElement('div');
	Object.assign(body.style, {
		flex: '1',
		padding: '8px 12px',
		display: 'flex',
		flexDirection: 'column',
		gap: '6px',
		overflow: 'hidden',
	});

	const titleEl = doc.createElement('div');
	titleEl.textContent = details.name;
	Object.assign(titleEl.style, {
		fontSize: '10.5px',
		fontWeight: '800',
		color: '#f2f6fa',
		textTransform: 'uppercase',
		lineHeight: '1.15',
		whiteSpace: 'nowrap',
		overflow: 'hidden',
		textOverflow: 'ellipsis',
	});
	body.appendChild(titleEl);

	if (details.shortDescription) {
		const desc = doc.createElement('div');
		desc.textContent = details.shortDescription;
		Object.assign(desc.style, {
			fontSize: '8px',
			lineHeight: '1.3',
			color: '#c2cbd6',
			display: '-webkit-box',
			webkitLineClamp: '7',
			webkitBoxOrient: 'vertical',
			overflow: 'hidden',
		});
		body.appendChild(desc);
	}

	if (details.badges.length > 0) {
		const badgeRow = doc.createElement('div');
		Object.assign(badgeRow.style, {
			display: 'flex',
			flexWrap: 'wrap',
			gap: '4px',
			marginTop: 'auto',
		});
		for (const badge of details.badges.slice(0, 3)) {
			const chip = doc.createElement('span');
			chip.textContent = badge;
			Object.assign(chip.style, {
				fontSize: '6.5px',
				fontWeight: '600',
				color: '#d0dae6',
				backgroundColor: 'rgba(255,255,255,0.08)',
				border: '1px solid rgba(255,255,255,0.14)',
				borderRadius: '2px',
				padding: '1.5px 5px',
				whiteSpace: 'nowrap',
			});
			badgeRow.appendChild(chip);
		}
		body.appendChild(badgeRow);
	}

	if (details.screenshots.length > 0) {
		const grid = doc.createElement('div');
		Object.assign(grid.style, {
			display: 'grid',
			gridTemplateColumns: details.screenshots.length > 1 ? '1fr 1fr' : '1fr',
			gap: '6px',
			marginTop: details.badges.length > 0 ? '0' : 'auto',
		});
		for (const shot of details.screenshots) {
			const frame = doc.createElement('div');
			Object.assign(frame.style, {
				border: '1px solid rgba(255,255,255,0.25)',
				borderRadius: '2px',
				overflow: 'hidden',
				aspectRatio: '16 / 9',
			});
			const sImg = doc.createElement('img');
			sImg.src = shot;
			sImg.draggable = false;
			Object.assign(sImg.style, { width: '100%', height: '100%', objectFit: 'cover', display: 'block' });
			frame.appendChild(sImg);
			grid.appendChild(frame);
		}
		body.appendChild(grid);
	}
	wrap.appendChild(body);

	// Footer
	const footer = doc.createElement('div');
	Object.assign(footer.style, {
		padding: '6px 12px',
		backgroundColor: 'rgba(0,0,0,0.45)',
		borderTop: '1px solid rgba(255,255,255,0.08)',
		display: 'flex',
		flexDirection: 'column',
		gap: '4px',
	});

	if (details.minRequirements) {
		const reqEl = doc.createElement('div');
		Object.assign(reqEl.style, {
			fontSize: '6.2px',
			lineHeight: '1.25',
			color: '#9aa4b0',
			display: '-webkit-box',
			webkitLineClamp: '3',
			webkitBoxOrient: 'vertical',
			overflow: 'hidden',
		});
		const reqLabel = doc.createElement('strong');
		reqLabel.textContent = 'SYSTEM REQUIREMENTS: ';
		reqLabel.style.color = '#cfd8e3';
		reqEl.appendChild(reqLabel);
		reqEl.appendChild(doc.createTextNode(details.minRequirements));
		footer.appendChild(reqEl);
	}

	const creditsRow = doc.createElement('div');
	Object.assign(creditsRow.style, {
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'space-between',
		fontSize: '6.2px',
		color: '#8893a0',
	});
	const devSpan = doc.createElement('span');
	devSpan.textContent = [details.developers, details.releaseDate].filter(Boolean).join(' • ') || 'Steam PC Edition';
	Object.assign(devSpan.style, { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '72%' });
	const dvdSpan = doc.createElement('span');
	dvdSpan.textContent = 'PC DIGITAL';
	Object.assign(dvdSpan.style, {
		fontWeight: '800',
		color: '#aeb8c4',
		border: '1px solid rgba(255,255,255,0.22)',
		padding: '0 3px',
		borderRadius: '2px',
	});
	creditsRow.appendChild(devSpan);
	creditsRow.appendChild(dvdSpan);
	footer.appendChild(creditsRow);
	wrap.appendChild(footer);

	outer.appendChild(wrap);
	backFace.appendChild(outer);
}

function toggleSteamGlare(parent: HTMLElement, hide: boolean) {
	const containers = [parent, parent.parentElement].filter(Boolean) as HTMLElement[];
	for (const container of containers) {
		for (let i = 0; i < container.children.length; i++) {
			const child = container.children[i] as HTMLElement;
			if (
				child === parent ||
				child.classList.contains('bigbox-inline-scene') ||
				child.tagName === 'IMG'
			) {
				continue;
			}
			// Hide empty decorative glare divs AND small numeric Family Sharing copy badges (e.g. "2", "4")
			const trimmedText = (child.textContent || '').trim();
			const isNumericBadge = /^\d{1,2}$/.test(trimmedText);
			const hasImg = child.querySelector('img') !== null;
			if ((!trimmedText && !hasImg) || isNumericBadge) {
				if (hide) {
					child.classList.add('bigbox-hidden-glare');
				} else {
					child.classList.remove('bigbox-hidden-glare');
				}
			}
		}
	}
}

function toggleCardAncestorsTransparent(parent: HTMLElement, hide: boolean) {
	const baseRect = parent.getBoundingClientRect();
	let cur = parent.parentElement;
	let depth = 0;
	while (cur && depth < 5) {
		const r = cur.getBoundingClientRect();
		const isCardSized =
			Math.abs(r.width - baseRect.width) <= 30 && Math.abs(r.height - baseRect.height) <= 50;
		if (!isCardSized && hide) break;
		if (hide) {
			cur.classList.add('bigbox-transparent-ancestor');
		} else {
			cur.classList.remove('bigbox-transparent-ancestor');
		}
		cur = cur.parentElement;
		depth++;
	}
}

const sceneCleanups = new WeakMap<HTMLElement, () => void>();

function unmountInline3D(parent: HTMLElement, img: HTMLImageElement) {
	const cleanup = sceneCleanups.get(parent);
	if (cleanup) {
		cleanup();
		sceneCleanups.delete(parent);
	}
	const scene = parent.querySelector('.bigbox-inline-scene');
	if (scene) scene.remove();
	parent.classList.remove('bigbox-inline-active');
	parent.classList.remove('bigbox-inline-3d-mounted');
	toggleSteamGlare(parent, false);
	toggleCardAncestorsTransparent(parent, false);
	img.style.opacity = '';
}

function mountInline3D(
	doc: Document,
	parent: HTMLElement,
	img: HTMLImageElement,
	appId: string,
	persistent: boolean,
	onExpand?: ExpandModalHandler
) {
	if (parent.querySelector('.bigbox-inline-scene')) return;

	const rect = parent.getBoundingClientRect();
	if (rect.width < 40 || rect.height < 60) return;

	const w = Math.round(rect.width);
	const h = Math.round(rect.height);
	// Exact 15mm thickness proportional to standard 190mm DVD/PC case height
	const d = Math.max(12, Math.round(h * (15 / 190)));

	const halfW = w / 2;
	const halfH = h / 2;
	const halfD = d / 2;

	const fallbackCover = img.currentSrc || img.src;
	const steamAssets = getSteamFallbackAssets(appId, fallbackCover);

	parent.classList.add('bigbox-inline-3d-mounted');
	toggleSteamGlare(parent, true);
	toggleCardAncestorsTransparent(parent, true);
	img.style.opacity = '0';

	const scene = doc.createElement('div');
	scene.className = w < 130 ? 'bigbox-inline-scene bigbox-compact' : 'bigbox-inline-scene';
	scene.dataset.w = String(w);
	scene.dataset.h = String(h);
	scene.draggable = false;

	// Block Steam's native drag-to-collection behavior while rotating the 3D box
	scene.addEventListener('dragstart', (e) => {
		e.preventDefault();
		e.stopPropagation();
	});
	scene.addEventListener('mousedown', (e) => {
		if (e.button === 0) {
			e.preventDefault();
			e.stopPropagation();
		}
	});

	const closeBtn = doc.createElement('button');
	closeBtn.type = 'button';
	closeBtn.textContent = '✕';
	closeBtn.title = 'Close (Esc)';
	Object.assign(closeBtn.style, {
		position: 'absolute',
		top: '20px',
		right: '24px',
		zIndex: '20',
		background: 'rgba(23, 26, 33, 0.85)',
		color: '#c7d5e0',
		border: '1px solid rgba(255, 255, 255, 0.18)',
		borderRadius: '6px',
		fontSize: '16px',
		cursor: 'pointer',
		padding: '5px 11px',
	});

	const box = doc.createElement('div');
	box.className = 'bigbox-inline-box';

	let rotX = REST_ROT_X;
	let rotY = getRestRotY();
	let dragging = false;
	let moved = false;
	let startX = 0;
	let startY = 0;
	let lastX = 0;
	let lastY = 0;

	const applyTransform = () => {
		box.style.transform = `scale3d(${BOX_SCALE}, ${BOX_SCALE}, ${BOX_SCALE}) rotateX(${rotX}deg) rotateY(${rotY}deg)`;
	};

	const updateDynamicShadow = () => {
		const radY = (rotY * Math.PI) / 180;
		// Narrows when viewing the thin spine edge, widens when viewing front/back
		const scaleX = 0.35 + 0.65 * Math.abs(Math.cos(radY));
		const shiftX = -50 + Math.sin(radY) * 14;
		floorShadow.style.transform = `translateX(${shiftX.toFixed(1)}%) scaleX(${scaleX.toFixed(2)})`;
	};

	const makeFace = (fw: number, fh: number, transform: string) => {
		const face = doc.createElement('div');
		face.className = 'bigbox-inline-face';
		face.style.width = `${fw}px`;
		face.style.height = `${fh}px`;
		face.style.marginLeft = `-${fw / 2}px`;
		face.style.marginTop = `-${fh / 2}px`;
		face.style.transform = transform;
		return face;
	};

	const frontFace = makeFace(w, h, `translateZ(${halfD}px)`);
	frontFace.classList.add('bigbox-inline-face-front');
	const backFace = makeFace(w, h, `rotateY(180deg) translateZ(${halfD}px)`);
	const leftFace = makeFace(d, h, `rotateY(-90deg) translateZ(${halfW}px)`);
	leftFace.classList.add('bigbox-inline-face-spine');
	const rightFace = makeFace(d, h, `rotateY(90deg) translateZ(${halfW}px)`);
	rightFace.classList.add('bigbox-inline-face-spine');
	const topFace = makeFace(w, d, `rotateX(90deg) translateZ(${halfH}px)`);
	const bottomFace = makeFace(w, d, `rotateX(-90deg) translateZ(${halfH}px)`);

	let loadedStoreDetails = false;

	const applySteamProcedural = () => {
		frontFace.innerHTML = '';
		frontFace.classList.add('bigbox-case-sleeve-front');
		const fImg = doc.createElement('img');
		fImg.draggable = false;
		fImg.src = steamAssets.front;
		fImg.onerror = () => {
			if (fImg.src !== steamAssets.frontAlt) fImg.src = steamAssets.frontAlt;
		};
		frontFace.appendChild(fImg);

		backFace.innerHTML = '';
		backFace.classList.add('bigbox-case-sleeve-back');
		const bImg = doc.createElement('img');
		bImg.draggable = false;
		bImg.style.opacity = '0.72';
		bImg.src = steamAssets.back;
		bImg.onerror = () => {
			if (bImg.src !== steamAssets.backAlt && bImg.src !== steamAssets.front) {
				bImg.src = steamAssets.backAlt;
			} else if (bImg.src !== steamAssets.front) {
				bImg.src = steamAssets.front;
			}
		};
		backFace.appendChild(bImg);

		leftFace.innerHTML = '';
		leftFace.classList.add('bigbox-case-sleeve-spine');
		leftFace.appendChild(
			createProceduralSpine(doc, fallbackCover || steamAssets.front, h, d, getLocalSteamAppName(appId) || img.alt || undefined)
		);
		rightFace.innerHTML = '';
		rightFace.classList.add('bigbox-plastic-right');

		topFace.innerHTML = '';
		topFace.classList.add('bigbox-plastic-edge');
		bottomFace.innerHTML = '';
		bottomFace.classList.add('bigbox-plastic-edge');
	};

	const hydrateProceduralStoreDetails = () => {
		if (loadedStoreDetails) return;
		loadedStoreDetails = true;
		fetchSteamStoreDetails(appId).then((details) => {
			if (!details || !doc.contains(scene)) return;
			renderProceduralBackInto(doc, backFace, details, w, h);
			leftFace.innerHTML = '';
			leftFace.appendChild(
				createProceduralSpine(doc, fallbackCover || steamAssets.front, h, d, details.name, details.developers)
			);
		});
	};

	applySteamProcedural();

	box.appendChild(frontFace);
	box.appendChild(backFace);
	box.appendChild(leftFace);
	box.appendChild(rightFace);
	box.appendChild(topFace);
	box.appendChild(bottomFace);

	const hoverGlow = doc.createElement('img');
	hoverGlow.className = 'bigbox-hover-glow';
	hoverGlow.draggable = false;
	hoverGlow.src = fallbackCover || steamAssets.front;

	const floorShadow = doc.createElement('div');
	floorShadow.className = 'bigbox-floor-shadow';

	const hint = doc.createElement('div');
	hint.className = 'bigbox-inline-hint';
	hint.textContent = 'Drag to rotate 3D';

	scene.appendChild(hoverGlow);
	scene.appendChild(floorShadow);
	scene.appendChild(box);
	scene.appendChild(hint);

	const expandBtn = doc.createElement('button');
	expandBtn.type = 'button';
	expandBtn.className = 'bigbox-expand-btn';
	expandBtn.textContent = '⤢ 3D';
	expandBtn.title = 'Open 3D viewer in modal';
	expandBtn.addEventListener('pointerdown', (e) => {
		e.stopPropagation();
	});
	expandBtn.addEventListener('mousedown', (e) => {
		e.stopPropagation();
	});
	expandBtn.addEventListener('click', (e) => {
		e.preventDefault();
		e.stopPropagation();
		openNative3DModal(doc, appId, fallbackCover);
	});
	scene.appendChild(expandBtn);

	scene.addEventListener('pointerdown', (e) => {
		if (e.button !== 0) return;
		e.preventDefault();
		e.stopPropagation();
		dragging = true;
		moved = false;
		startX = e.clientX;
		startY = e.clientY;
		lastX = e.clientX;
		lastY = e.clientY;
		box.classList.remove('auto-spinning');
		parent.classList.add('bigbox-inline-active');
		scene.classList.add('dragging');
		scene.setPointerCapture(e.pointerId);
	});

	scene.addEventListener('pointermove', (e) => {
		if (!dragging) return;
		const dx = e.clientX - lastX;
		const dy = e.clientY - lastY;
		lastX = e.clientX;
		lastY = e.clientY;

		if (!moved && Math.hypot(e.clientX - startX, e.clientY - startY) > 5) {
			moved = true;
		}

		if (moved) {
			rotY += dx * 0.7;
			rotX = Math.max(-75, Math.min(75, rotX - dy * 0.55));
			applyTransform();
			updateDynamicShadow();
		}
	});

	const finishDrag = (e: PointerEvent) => {
		if (!dragging) return;
		dragging = false;
		scene.classList.remove('dragging');
		if (scene.hasPointerCapture(e.pointerId)) {
			scene.releasePointerCapture(e.pointerId);
		}
	};

	scene.addEventListener('pointerup', finishDrag);
	scene.addEventListener('pointercancel', finishDrag);

	scene.addEventListener(
		'click',
		(e) => {
			if (moved) {
				e.preventDefault();
				e.stopPropagation();
				moved = false;
			}
		},
		true
	);

	scene.addEventListener('mouseenter', () => {
		parent.classList.add('bigbox-inline-active');
		hydrateProceduralStoreDetails();
		if (!dragging) {
			if (getPluginSettings().hoverAutoSpin) {
				box.classList.add('auto-spinning');
			} else {
				// Subtle tactile lift on hover
				box.style.transform = `translateY(-2px) scale3d(0.96, 0.96, 0.96) rotateX(${rotX}deg) rotateY(${rotY}deg)`;
			}
		}
	});

	const onLeave = () => {
		box.classList.remove('auto-spinning');
		floorShadow.style.transform = '';
		if (persistent && getPluginSettings().always3DShelf) {
			// Smoothly return to static angled 3D shelf pose
			rotX = REST_ROT_X;
			rotY = getRestRotY();
			parent.classList.remove('bigbox-inline-active');
			applyTransform();
		} else {
			unmountInline3D(parent, img);
		}
	};

	const handleParentLeave = () => {
		if (!dragging) {
			onLeave();
		} else {
			const onUp = () => {
				onLeave();
				doc.removeEventListener('pointerup', onUp);
			};
			doc.addEventListener('pointerup', onUp);
		}
	};

	parent.addEventListener('mouseleave', handleParentLeave);
	sceneCleanups.set(parent, () => {
		parent.removeEventListener('mouseleave', handleParentLeave);
	});

	if (!persistent) {
		parent.classList.add('bigbox-inline-active');
	}
	parent.appendChild(scene);
	applyTransform();
}

/**
 * Opens a clean native DOM 3D modal directly in the Library window (bypassing Steam's showModal wrappers)
 * using the exact same proven 3D geometry as the shelf grid.
 */
export function openNative3DModal(doc: Document, appId: string, coverUrl?: string) {
	const existing = doc.getElementById('bigbox-native-modal');
	if (existing) existing.remove();

	const win = doc.defaultView || window;
	const steamAssets = getSteamFallbackAssets(appId, coverUrl);

	// Supersampled fixed even dimensions (135x190x15mm ratio) starting at zoom 0.68
	// so text and cover art stay razor-sharp even when zooming in deeply.
	const h = 680;
	const w = 482;
	const d = 54;
	const halfW = w / 2;
	const halfH = h / 2;
	const halfD = d / 2;

	const backdrop = doc.createElement('div');
	backdrop.id = 'bigbox-native-modal';
	Object.assign(backdrop.style, {
		position: 'fixed',
		top: '38px',
		left: '0',
		right: '0',
		bottom: '0',
		zIndex: '99999',
		background: 'radial-gradient(circle at 50% 45%, rgba(28, 42, 58, 0.96), rgba(10, 14, 20, 0.98) 75%)',
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'center',
		perspective: '1100px',
		cursor: 'grab',
		userSelect: 'none',
		touchAction: 'none',
		overflow: 'hidden',
		WebkitAppRegion: 'no-drag',
	});

	const closeBtn = doc.createElement('button');
	closeBtn.type = 'button';
	closeBtn.textContent = '✕';
	closeBtn.title = 'Close (Esc)';
	Object.assign(closeBtn.style, {
		position: 'absolute',
		top: '16px',
		right: '20px',
		zIndex: '30',
		background: 'rgba(23, 26, 33, 0.9)',
		color: '#ffffff',
		border: '1px solid rgba(255, 255, 255, 0.22)',
		borderRadius: '6px',
		fontSize: '16px',
		cursor: 'pointer',
		padding: '6px 12px',
		WebkitAppRegion: 'no-drag',
	});

	const box = doc.createElement('div');
	Object.assign(box.style, {
		position: 'relative',
		width: `${w}px`,
		height: `${h}px`,
		flexShrink: '0',
		transformStyle: 'preserve-3d',
	});

	const makeFace = (fw: number, fh: number, transform: string) => {
		const face = doc.createElement('div');
		face.className = 'bigbox-inline-face';
		face.style.width = `${fw}px`;
		face.style.height = `${fh}px`;
		face.style.marginLeft = `-${fw / 2}px`;
		face.style.marginTop = `-${fh / 2}px`;
		face.style.transform = transform;
		return face;
	};

	const frontFace = makeFace(w, h, `translateZ(${halfD}px)`);
	frontFace.classList.add('bigbox-inline-face-front', 'bigbox-case-sleeve-front');
	const fImg = doc.createElement('img');
	fImg.draggable = false;
	fImg.src = steamAssets.front;
	fImg.onerror = () => {
		if (fImg.src !== steamAssets.frontAlt) fImg.src = steamAssets.frontAlt;
	};
	frontFace.appendChild(fImg);

	const backFace = makeFace(w, h, `rotateY(180deg) translateZ(${halfD}px)`);
	backFace.classList.add('bigbox-case-sleeve-back');
	const bImg = doc.createElement('img');
	bImg.draggable = false;
	bImg.style.opacity = '0.72';
	bImg.src = steamAssets.back;
	bImg.onerror = () => {
		if (bImg.src !== steamAssets.backAlt && bImg.src !== steamAssets.front) {
			bImg.src = steamAssets.backAlt;
		} else if (bImg.src !== steamAssets.front) {
			bImg.src = steamAssets.front;
		}
	};
	backFace.appendChild(bImg);

	const leftFace = makeFace(d, h, `rotateY(-90deg) translateZ(${halfW}px)`);
	leftFace.classList.add('bigbox-inline-face-spine', 'bigbox-case-sleeve-spine');
	leftFace.appendChild(
		createProceduralSpine(doc, coverUrl || steamAssets.front, h, d, getLocalSteamAppName(appId))
	);

	const rightFace = makeFace(d, h, `rotateY(90deg) translateZ(${halfW}px)`);
	rightFace.classList.add('bigbox-inline-face-spine', 'bigbox-plastic-right');

	const topFace = makeFace(w, d, `rotateX(90deg) translateZ(${halfH}px)`);
	topFace.classList.add('bigbox-plastic-edge');

	const bottomFace = makeFace(w, d, `rotateX(-90deg) translateZ(${halfH}px)`);
	bottomFace.classList.add('bigbox-plastic-edge');

	box.appendChild(frontFace);
	box.appendChild(backFace);
	box.appendChild(leftFace);
	box.appendChild(rightFace);
	box.appendChild(topFace);
	box.appendChild(bottomFace);

	const helper = doc.createElement('div');
	helper.textContent = 'Drag to rotate • Scroll to zoom • Double-click to reset • Esc to close';
	Object.assign(helper.style, {
		position: 'absolute',
		bottom: '18px',
		left: '50%',
		transform: 'translateX(-50%)',
		fontSize: '12px',
		color: 'rgba(255, 255, 255, 0.6)',
		pointerEvents: 'none',
		whiteSpace: 'nowrap',
	});

	backdrop.appendChild(closeBtn);
	backdrop.appendChild(box);
	backdrop.appendChild(helper);

	let rotX = -10;
	let rotY = -24;
	let zoom = 0.68;
	let dragging = false;
	let lastX = 0;
	let lastY = 0;
	let velX = 0;
	let velY = 0;
	let rafId = 0;

	const applyTransform = () => {
		box.style.transform = `scale3d(${zoom}, ${zoom}, ${zoom}) rotateX(${rotX}deg) rotateY(${rotY}deg)`;
	};

	const tick = () => {
		if (!dragging) {
			if (Math.abs(velX) > 0.02 || Math.abs(velY) > 0.02) {
				rotX = Math.max(-85, Math.min(85, rotX + velY));
				rotY += velX;
				velX *= 0.92;
				velY *= 0.92;
			} else {
				rotY += 0.16;
			}
			applyTransform();
		}
		rafId = win.requestAnimationFrame(tick);
	};

	const close = () => {
		win.cancelAnimationFrame(rafId);
		doc.removeEventListener('keydown', onKeyDown);
		doc.removeEventListener('visibilitychange', onVisibilityChange);
		win.removeEventListener('pagehide', close);
		backdrop.remove();
	};

	const onVisibilityChange = () => {
		if (doc.hidden) close();
	};

	const onKeyDown = (e: KeyboardEvent) => {
		if (e.key === 'Escape') {
			close();
		}
	};

	closeBtn.addEventListener('pointerdown', (e) => {
		e.stopPropagation();
		e.preventDefault();
		close();
	});
	closeBtn.addEventListener('click', (e) => {
		e.stopPropagation();
		close();
	});

	let movedInModal = false;
	let downX = 0;
	let downY = 0;

	backdrop.addEventListener('pointerdown', (e) => {
		if (e.target === closeBtn) return;
		dragging = true;
		movedInModal = false;
		downX = e.clientX;
		downY = e.clientY;
		lastX = e.clientX;
		lastY = e.clientY;
		velX = 0;
		velY = 0;
		backdrop.style.cursor = 'grabbing';
		backdrop.setPointerCapture(e.pointerId);
	});

	backdrop.addEventListener('pointermove', (e) => {
		if (!dragging) return;
		const dx = e.clientX - lastX;
		const dy = e.clientY - lastY;
		lastX = e.clientX;
		lastY = e.clientY;
		if (!movedInModal && Math.hypot(e.clientX - downX, e.clientY - downY) > 5) {
			movedInModal = true;
		}
		velX = dx * 0.45;
		velY = -dy * 0.45;
		rotY += dx * 0.45;
		rotX = Math.max(-85, Math.min(85, rotX - dy * 0.45));
		applyTransform();
	});

	const endDrag = (e: PointerEvent) => {
		if (!dragging) return;
		dragging = false;
		backdrop.style.cursor = 'grab';
		if (backdrop.hasPointerCapture(e.pointerId)) {
			backdrop.releasePointerCapture(e.pointerId);
		}
		// Quick click on the dark backdrop outside the 3D box closes the modal
		if (!movedInModal && e.target === backdrop) {
			close();
		}
	};

	backdrop.addEventListener('pointerup', endDrag);
	backdrop.addEventListener('pointercancel', endDrag);

	backdrop.addEventListener(
		'wheel',
		(e) => {
			e.preventDefault();
			zoom = Math.max(0.38, Math.min(1.85, zoom - e.deltaY * 0.00075));
			applyTransform();
		},
		{ passive: false }
	);

	backdrop.addEventListener('dblclick', () => {
		rotX = -10;
		rotY = -24;
		zoom = 0.68;
		velX = 0;
		velY = 0;
		applyTransform();
	});

	doc.addEventListener('keydown', onKeyDown);
	doc.addEventListener('visibilitychange', onVisibilityChange);
	win.addEventListener('pagehide', close);
	doc.body.appendChild(backdrop);
	applyTransform();
	rafId = win.requestAnimationFrame(tick);

	fetchSteamStoreDetails(appId).then((details) => {
		if (!details || !doc.contains(backdrop)) return;
		renderProceduralBackInto(doc, backFace, details, w, h);
		leftFace.innerHTML = '';
		leftFace.appendChild(
			createProceduralSpine(doc, coverUrl || steamAssets.front, h, d, details.name, details.developers)
		);
	});
}

/**
 * Supports two lightweight modes:
 * - Hover-only (default): zero 3D layers at rest; promotes hovered card on demand.
 * - Always 3D Shelf: uses IntersectionObserver to keep only visible cards in a static angled 3D pose,
 *   becoming interactive on hover/drag.
 */
export function attachShelf3DToDocument(doc: Document, onExpand?: ExpandModalHandler): () => void {
	if (!doc || !doc.head || !doc.body) return () => {};

	if (!doc.getElementById(STYLE_ID)) {
		const style = doc.createElement('style');
		style.id = STYLE_ID;
		style.textContent = SHELF_3D_CSS;
		doc.head.appendChild(style);
	}

	const trackedCards = new Map<HTMLElement, { img: HTMLImageElement; appId: string }>();

	const win = doc.defaultView || window;
	const IO = win.IntersectionObserver || IntersectionObserver;
	const RO = win.ResizeObserver || ResizeObserver;

	const resizeObserver = new RO((entries) => {
		for (const entry of entries) {
			const parent = entry.target as HTMLElement;
			const info = trackedCards.get(parent);
			if (!info) continue;

			const existing = parent.querySelector('.bigbox-inline-scene') as HTMLElement | null;
			if (!existing) continue;

			const prevW = Number(existing.dataset.w || 0);
			const prevH = Number(existing.dataset.h || 0);
			const nextW = Math.round(entry.contentRect.width);
			const nextH = Math.round(entry.contentRect.height);

			if (nextW >= 40 && nextH >= 60 && (Math.abs(nextW - prevW) > 6 || Math.abs(nextH - prevH) > 6)) {
				unmountInline3D(parent, info.img);
				if (getPluginSettings().always3DShelf) {
					mountInline3D(doc, parent, info.img, info.appId, true, onExpand);
				}
			}
		}
	});

	const intersectionObserver = new IO(
		(entries) => {
			const always3D = getPluginSettings().always3DShelf;
			for (const entry of entries) {
				const parent = entry.target as HTMLElement;
				const info = trackedCards.get(parent);
				if (!info) continue;

				if (always3D && entry.isIntersecting) {
					mountInline3D(doc, parent, info.img, info.appId, true, onExpand);
				} else if (!entry.isIntersecting) {
					unmountInline3D(parent, info.img);
				}
			}
		},
		{ root: null, rootMargin: '180px' }
	);

	const isInViewport = (el: HTMLElement) => {
		const rect = el.getBoundingClientRect();
		const vh = win.innerHeight || 1080;
		return rect.width > 0 && rect.height > 0 && rect.bottom >= -180 && rect.top <= vh + 180;
	};

	const wireCover = (img: HTMLImageElement) => {
		if (img.closest('.bigbox-inline-scene') || img.closest('#bigbox-native-modal')) return;
		const parent = img.parentElement;
		if (!parent || parent.getAttribute(PROCESSED_ATTR) === '1') return;

		const appId = extractAppIdFromImg(img);
		if (!appId || !isLibraryGridCover(img)) return;

		parent.setAttribute(PROCESSED_ATTR, '1');
		parent.classList.add('bigbox-inline-host');
		trackedCards.set(parent, { img, appId });
		intersectionObserver.observe(parent);
		resizeObserver.observe(parent);

		const tryMount = () => {
			try {
				if (getPluginSettings().always3DShelf && isInViewport(parent) && doc.contains(parent)) {
					mountInline3D(doc, parent, img, appId, true, onExpand);
				}
			} catch {
				// Ignore transient layout errors while Steam is still initializing
			}
		};

		if (img.complete && img.naturalWidth > 0) {
			tryMount();
		} else {
			img.addEventListener('load', tryMount, { once: true });
		}

		parent.addEventListener('mouseenter', () => {
			try {
				if (!parent.querySelector('.bigbox-inline-scene')) {
					mountInline3D(doc, parent, img, appId, getPluginSettings().always3DShelf, onExpand);
				}
			} catch {
				// Ignore transient errors
			}
		});
	};

	const syncMode = (forceRemount = false) => {
		const always3D = getPluginSettings().always3DShelf;
		trackedCards.forEach(({ img, appId }, parent) => {
			if (!doc.contains(parent)) {
				trackedCards.delete(parent);
				return;
			}
			if (forceRemount) {
				unmountInline3D(parent, img);
			}
			if (always3D) {
				const rect = parent.getBoundingClientRect();
				const inView = rect.bottom >= -120 && rect.top <= (doc.defaultView?.innerHeight || 1080) + 120;
				if (inView) {
					mountInline3D(doc, parent, img, appId, true, onExpand);
				}
			} else {
				unmountInline3D(parent, img);
			}
		});
	};

	let scanTimer: number | null = null;
	const scan = () => {
		const imgs = doc.querySelectorAll('img');
		for (let i = 0; i < imgs.length; i++) {
			wireCover(imgs[i]);
		}
	};

	const scheduleScan = () => {
		if (scanTimer !== null) return;
		scanTimer = (doc.defaultView || window).setTimeout(() => {
			scanTimer = null;
			scan();
		}, 180);
	};

	const mutationObserver = new MutationObserver(scheduleScan);
	mutationObserver.observe(doc.body, { childList: true, subtree: true });

	scan();

	const controller: ShelfController = {
		syncMode,
		cleanup: () => {
			mutationObserver.disconnect();
			intersectionObserver.disconnect();
			resizeObserver.disconnect();
			doc.getElementById('bigbox-native-modal')?.remove();
			if (scanTimer !== null) {
				(doc.defaultView || window).clearTimeout(scanTimer);
			}
			trackedCards.forEach(({ img }, parent) => unmountInline3D(parent, img));
			trackedCards.clear();
			activeControllers.delete(controller);
		},
	};

	activeControllers.add(controller);
	return controller.cleanup;
}
