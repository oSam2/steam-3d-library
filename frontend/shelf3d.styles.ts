export const SHELF_3D_CSS = `
.bigbox-inline-host {
	position: relative !important;
	overflow: visible !important;
}

.bigbox-transparent-ancestor,
.bigbox-transparent-ancestor::before,
.bigbox-transparent-ancestor::after,
.bigbox-inline-host.bigbox-inline-3d-mounted,
.bigbox-inline-host.bigbox-inline-3d-mounted::before,
.bigbox-inline-host.bigbox-inline-3d-mounted::after {
	background: transparent !important;
	background-color: transparent !important;
	background-image: none !important;
	box-shadow: none !important;
	border: none !important;
	outline: none !important;
	overflow: visible !important;
}

/* Hide Steam's default diagonal glass/gloss/shine/glow overlays when 3D box is active */
.bigbox-inline-host.bigbox-inline-3d-mounted [class*="Gloss"],
.bigbox-inline-host.bigbox-inline-3d-mounted [class*="Shine"],
.bigbox-inline-host.bigbox-inline-3d-mounted [class*="HoverOverlay"],
.bigbox-inline-host.bigbox-inline-3d-mounted [class*="Glare"],
.bigbox-inline-host.bigbox-inline-3d-mounted [class*="Glow"],
.bigbox-inline-host.bigbox-inline-3d-mounted [class*="Blur"],
.bigbox-transparent-ancestor > [class*="Gloss"],
.bigbox-transparent-ancestor > [class*="Shine"],
.bigbox-transparent-ancestor > [class*="HoverOverlay"],
.bigbox-transparent-ancestor > [class*="Glare"],
.bigbox-transparent-ancestor > [class*="Glow"],
.bigbox-transparent-ancestor > [class*="Blur"],
.bigbox-transparent-ancestor > [class*="Reflection"] {
	display: none !important;
	opacity: 0 !important;
}

.bigbox-inline-host.bigbox-inline-3d-mounted > :not(.bigbox-inline-scene):not(img):not(.bigbox-hidden-glare),
.bigbox-transparent-ancestor > :not(.bigbox-inline-host):not(.bigbox-transparent-ancestor):not(.bigbox-hidden-glare) {
	z-index: 15 !important;
}

.bigbox-inline-host.bigbox-inline-active {
	z-index: 60 !important;
}

.bigbox-inline-scene {
	position: absolute;
	inset: 0;
	z-index: 0;
	isolation: isolate;
	perspective: 950px;
	display: flex;
	align-items: center;
	justify-content: center;
	cursor: grab;
	user-select: none;
	touch-action: none;
	overflow: visible;
}

.bigbox-inline-scene.dragging {
	cursor: grabbing;
	z-index: 40;
}

.bigbox-expand-btn {
	position: absolute;
	top: 6px;
	right: 6px;
	z-index: 30;
	background: rgba(16, 22, 30, 0.88);
	color: #66c0f4;
	border: 1px solid rgba(102, 192, 244, 0.5);
	border-radius: 4px;
	padding: 2px 6px;
	font-size: 11px;
	font-weight: 700;
	cursor: pointer;
	opacity: 0;
	transition: opacity 0.16s ease, background 0.16s ease, transform 0.16s ease;
	pointer-events: auto;
	box-shadow: 0 2px 8px rgba(0, 0, 0, 0.55);
}

.bigbox-inline-scene:hover .bigbox-expand-btn {
	opacity: 1;
}

.bigbox-expand-btn:hover {
	background: #1a9fff;
	color: #ffffff;
	transform: scale(1.06);
}

.bigbox-inline-scene.dragging .bigbox-expand-btn {
	opacity: 0;
}

.bigbox-inline-box {
	position: relative;
	width: 100%;
	height: 100%;
	transform-style: preserve-3d;
	transition: transform 0.22s cubic-bezier(0.22, 1, 0.36, 1);
	will-change: transform;
}

@keyframes bigbox-hover-spin {
	from {
		transform: scale3d(0.94, 0.94, 0.94) rotateX(4deg) rotateY(-22deg);
	}
	to {
		transform: scale3d(0.94, 0.94, 0.94) rotateX(4deg) rotateY(338deg);
	}
}

.bigbox-inline-box.auto-spinning {
	transition: none !important;
	animation: bigbox-hover-spin 10s linear infinite;
}

.bigbox-inline-scene.dragging .bigbox-inline-box {
	transition: none !important;
	animation: none !important;
}

.bigbox-hidden-glare {
	display: none !important;
	opacity: 0 !important;
}

.bigbox-hover-glow {
	position: absolute;
	inset: 4px;
	border-radius: 50%;
	object-fit: cover;
	width: calc(100% - 8px);
	height: calc(100% - 8px);
	filter: blur(28px) saturate(1.7) brightness(1.08);
	opacity: 0;
	transition: opacity 0.24s ease;
	pointer-events: none;
	z-index: 0;
}

.bigbox-inline-scene:hover .bigbox-hover-glow {
	opacity: 0.68;
}

.bigbox-inline-scene.dragging .bigbox-hover-glow {
	opacity: 0;
}

.bigbox-floor-shadow {
	position: absolute;
	left: 52%;
	bottom: -4px;
	width: 78%;
	height: 14px;
	border-radius: 50%;
	transform: translateX(-50%);
	background: rgba(0, 0, 0, 0.72);
	filter: blur(6px);
	transition: transform 0.22s ease, opacity 0.22s ease;
	pointer-events: none;
	z-index: 0;
}

.bigbox-inline-scene:hover .bigbox-hover-glow {
	position: absolute;
	inset: 4px;
	border-radius: 50%;
	object-fit: cover;
	width: calc(100% - 8px);
	height: calc(100% - 8px);
	filter: blur(28px) saturate(1.7) brightness(1.08);
	opacity: 0;
	transition: opacity 0.24s ease;
	pointer-events: none;
	z-index: 0;
}

.bigbox-inline-scene:hover .bigbox-hover-glow {
	opacity: 0.68;
}

.bigbox-inline-scene.dragging .bigbox-hover-glow {
	opacity: 0;
}

.bigbox-floor-shadow {
	transform: translateX(-48%) scale(1.08);
	opacity: 0.65;
}

.bigbox-inline-face,
.bigbox-inline-face *,
.bigbox-inline-face::before,
.bigbox-inline-face::after {
	backface-visibility: hidden !important;
	-webkit-backface-visibility: hidden !important;
}

.bigbox-inline-face {
	position: absolute;
	left: 50%;
	top: 50%;
	background-color: #141921;
	box-shadow: inset 0 0 14px rgba(0, 0, 0, 0.28);
	overflow: hidden;
	pointer-events: none;
}

.bigbox-inline-face-front {
	box-shadow:
		inset -1px 0 0 rgba(255, 255, 255, 0.24),
		inset 0 1px 0 rgba(255, 255, 255, 0.14),
		14px 16px 26px rgba(0, 0, 0, 0.62);
}

.bigbox-compact .bigbox-case-sleeve-front {
	padding: 2px 3px 2px 0 !important;
}

.bigbox-compact .bigbox-case-sleeve-back {
	padding: 2px 0 2px 3px !important;
}

.bigbox-compact .bigbox-case-sleeve-spine {
	padding: 2px 0 2px 0 !important;
}

.bigbox-inline-face-spine {
	box-shadow: inset 0 0 18px rgba(0, 0, 0, 0.65);
}

/* Matte polypropylene plastic texture + realistic opening seam groove (stops before the spine hinge) */
.bigbox-plastic-edge {
	background-color: #161a21 !important;
	background-image:
		linear-gradient(90deg, #181c23 0%, #181c23 4%, transparent 6%),
		linear-gradient(
			180deg,
			rgba(255, 255, 255, 0.08) 0%,
			rgba(255, 255, 255, 0.02) 34%,
			rgba(0, 0, 0, 0.85) 45%,
			rgba(0, 0, 0, 0.92) 52%,
			rgba(255, 255, 255, 0.1) 58%,
			rgba(0, 0, 0, 0.25) 70%,
			rgba(0, 0, 0, 0.55) 100%
		),
		url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='64' height='64'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.06'/%3E%3C/svg%3E") !important;
	box-shadow:
		inset 0 1px 1px rgba(255, 255, 255, 0.12),
		inset 0 -1px 2px rgba(0, 0, 0, 0.75) !important;
}

.bigbox-plastic-right {
	background-color: #161a21 !important;
	background-image:
		radial-gradient(ellipse 90% 14% at 50% 50%, rgba(0, 0, 0, 0.75) 0%, rgba(0, 0, 0, 0.25) 55%, transparent 75%),
		linear-gradient(
			90deg,
			rgba(255, 255, 255, 0.06) 0%,
			rgba(255, 255, 255, 0.02) 34%,
			rgba(0, 0, 0, 0.88) 45%,
			rgba(0, 0, 0, 0.95) 52%,
			rgba(255, 255, 255, 0.12) 58%,
			rgba(0, 0, 0, 0.22) 72%,
			rgba(0, 0, 0, 0.55) 100%
		),
		url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='64' height='64'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.06'/%3E%3C/svg%3E") !important;
	box-shadow:
		inset 1px 0 0 rgba(255, 255, 255, 0.24),
		inset -1px 0 2px rgba(0, 0, 0, 0.75) !important;
}

/* Realistic plastic DVD/PC case sleeve frame + continuous paper wrap around spine */
.bigbox-case-sleeve-front,
.bigbox-case-sleeve-back,
.bigbox-case-sleeve-spine {
	background: linear-gradient(180deg, #23272e 0%, #15181d 50%, #111419 100%) !important;
	box-sizing: border-box !important;
	box-shadow:
		inset 0 1px 1px rgba(255, 255, 255, 0.16),
		inset 0 -1px 2px rgba(0, 0, 0, 0.8) !important;
}

.bigbox-case-sleeve-front {
	padding: 4px 6px 4px 0 !important;
	border-radius: 0 4px 4px 0 !important;
}

.bigbox-case-sleeve-back {
	padding: 4px 0 4px 6px !important;
	border-radius: 4px 0 0 4px !important;
}

.bigbox-case-sleeve-spine {
	padding: 4px 0 4px 0 !important;
	border-radius: 0 !important;
}

.bigbox-case-sleeve-front img {
	border-radius: 0 2px 2px 0;
}

.bigbox-case-sleeve-back img {
	border-radius: 2px 0 0 2px;
}

.bigbox-case-sleeve-front::after,
.bigbox-case-sleeve-back::after,
.bigbox-case-sleeve-spine::after {
	content: '';
	position: absolute;
	pointer-events: none;
	z-index: 4;
	background: linear-gradient(
		118deg,
		rgba(255, 255, 255, 0.14) 0%,
		rgba(255, 255, 255, 0.03) 34%,
		transparent 52%,
		rgba(255, 255, 255, 0.05) 100%
	);
}

.bigbox-case-sleeve-front::after {
	inset: 3px 4px 3px 0;
	border-radius: 0 3px 3px 0;
	border-top: 1px solid rgba(255, 255, 255, 0.14);
	border-right: 1px solid rgba(255, 255, 255, 0.14);
	border-bottom: 1px solid rgba(255, 255, 255, 0.14);
	background:
		linear-gradient(
			90deg,
			rgba(0, 0, 0, 0.42) 0px,
			rgba(255, 255, 255, 0.2) 2px,
			rgba(0, 0, 0, 0.26) 4px,
			rgba(255, 255, 255, 0.08) 7px,
			transparent 12px
		),
		linear-gradient(
			118deg,
			rgba(255, 255, 255, 0.14) 0%,
			rgba(255, 255, 255, 0.03) 34%,
			transparent 52%,
			rgba(255, 255, 255, 0.05) 100%
		);
}

.bigbox-case-sleeve-back::after {
	inset: 3px 0 3px 4px;
	border-radius: 3px 0 0 3px;
	border-top: 1px solid rgba(255, 255, 255, 0.14);
	border-left: 1px solid rgba(255, 255, 255, 0.14);
	border-bottom: 1px solid rgba(255, 255, 255, 0.14);
	background:
		linear-gradient(
			270deg,
			rgba(0, 0, 0, 0.42) 0px,
			rgba(255, 255, 255, 0.2) 2px,
			rgba(0, 0, 0, 0.26) 4px,
			rgba(255, 255, 255, 0.08) 7px,
			transparent 12px
		),
		linear-gradient(
			118deg,
			rgba(255, 255, 255, 0.14) 0%,
			rgba(255, 255, 255, 0.03) 34%,
			transparent 52%,
			rgba(255, 255, 255, 0.05) 100%
		);
}

.bigbox-case-sleeve-spine::after {
	inset: 3px 0 3px 0;
	border-top: 1px solid rgba(255, 255, 255, 0.14);
	border-bottom: 1px solid rgba(255, 255, 255, 0.14);
}

.bigbox-inline-face img {
	width: 100%;
	height: 100%;
	object-fit: cover;
	display: block;
	pointer-events: none;
	user-select: none;
}

.bigbox-inline-spine {
	width: 100%;
	height: 100%;
	background: linear-gradient(180deg, #1f2a38 0%, #10161f 100%);
	display: flex;
	align-items: center;
	justify-content: center;
}

.bigbox-inline-spine img {
	width: auto !important;
	height: auto !important;
	object-fit: contain !important;
	transform: rotate(90deg);
	flex-shrink: 0;
}

.bigbox-inline-hint {
	position: absolute;
	bottom: 6px;
	left: 50%;
	transform: translateX(-50%);
	background: rgba(16, 22, 30, 0.85);
	color: #66c0f4;
	font-size: 10px;
	font-weight: 600;
	padding: 2px 7px;
	border-radius: 4px;
	pointer-events: none;
	white-space: nowrap;
	opacity: 0;
	transition: opacity 0.16s ease;
}

.bigbox-inline-scene:hover .bigbox-inline-hint {
	opacity: 0.9;
}

.bigbox-inline-scene.dragging .bigbox-inline-hint {
	opacity: 0;
}
`;
