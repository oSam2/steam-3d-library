import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
	BoxDimensions,
	MODERN_CASE_DIMENSIONS,
	SteamFallbackAssets,
	SteamStoreDetails,
} from './bigbox';

interface BoxViewer3DProps {
	dimensions?: BoxDimensions;
	steamFallback?: SteamFallbackAssets;
	storeDetails?: SteamStoreDetails | null;
	autoRotate?: boolean;
	height?: string;
}

const MAX_BOX_PIXEL_HEIGHT = 440;
const MIN_ZOOM = 0.55;
const MAX_ZOOM = 2.6;

/**
 * Lightweight, zero-dependency 3D case viewer powered by CSS 3D Transforms.
 * Renders custom local/community textures (front, back, spine) with realistic plastic case edges,
 * falling back automatically to Steam assets when custom art is not present.
 */
export const BoxViewer3D: React.FC<BoxViewer3DProps> = ({
	dimensions = MODERN_CASE_DIMENSIONS,
	steamFallback,
	storeDetails,
	autoRotate = true,
	height = '440px',
}) => {
	const containerRef = useRef<HTMLDivElement>(null);
	const [rotation, setRotation] = useState({ x: -12, y: -28 });
	const [zoom, setZoom] = useState(1);
	const [isDragging, setIsDragging] = useState(false);
	const [logoError, setLogoError] = useState(false);

	const dragState = useRef({
		active: false,
		lastX: 0,
		lastY: 0,
		velX: 0,
		velY: 0,
	});

	useEffect(() => {
		setLogoError(false);
	}, [steamFallback?.front]);

	// Fixed even pixel dimensions (135x190x15mm ratio) so all 6 faces lock together with zero gaps;
	// zoom is applied uniformly to the entire 3D cube via scale3d.
	const size = useMemo(() => {
		const h = MAX_BOX_PIXEL_HEIGHT;
		const w = Math.round((h * (dimensions.width / dimensions.height)) / 2) * 2;
		const d = Math.max(14, Math.round((h * (dimensions.depth / dimensions.height)) / 2) * 2);
		return { w, h, d };
	}, [dimensions]);

	useEffect(() => {
		let rafId = 0;

		const tick = () => {
			const drag = dragState.current;
			if (!drag.active) {
				const hasInertia = Math.abs(drag.velX) > 0.02 || Math.abs(drag.velY) > 0.02;
				if (hasInertia) {
					setRotation((prev) => ({
						x: clamp(prev.x + drag.velY, -85, 85),
						y: prev.y + drag.velX,
					}));
					drag.velX *= 0.92;
					drag.velY *= 0.92;
				} else if (autoRotate) {
					setRotation((prev) => ({
						x: prev.x,
						y: prev.y + 0.18,
					}));
				}
			}
			rafId = requestAnimationFrame(tick);
		};

		rafId = requestAnimationFrame(tick);
		return () => cancelAnimationFrame(rafId);
	}, [autoRotate]);

	const handlePointerDown = useCallback((e: React.PointerEvent) => {
		e.currentTarget.setPointerCapture(e.pointerId);
		dragState.current = {
			active: true,
			lastX: e.clientX,
			lastY: e.clientY,
			velX: 0,
			velY: 0,
		};
		setIsDragging(true);
	}, []);

	const handlePointerMove = useCallback((e: React.PointerEvent) => {
		const drag = dragState.current;
		if (!drag.active) return;

		const dx = e.clientX - drag.lastX;
		const dy = e.clientY - drag.lastY;
		drag.lastX = e.clientX;
		drag.lastY = e.clientY;
		drag.velX = dx * 0.45;
		drag.velY = -dy * 0.45;

		setRotation((prev) => ({
			x: clamp(prev.x - dy * 0.45, -85, 85),
			y: prev.y + dx * 0.45,
		}));
	}, []);

	const handlePointerUp = useCallback((e: React.PointerEvent) => {
		if (e.currentTarget.hasPointerCapture(e.pointerId)) {
			e.currentTarget.releasePointerCapture(e.pointerId);
		}
		dragState.current.active = false;
		setIsDragging(false);
	}, []);

	const handleWheel = useCallback((e: React.WheelEvent) => {
		e.preventDefault();
		setZoom((prev) => clamp(prev - e.deltaY * 0.001, MIN_ZOOM, MAX_ZOOM));
	}, []);

	const handleDoubleClick = useCallback(() => {
		dragState.current.velX = 0;
		dragState.current.velY = 0;
		setRotation({ x: -12, y: -28 });
		setZoom(1);
	}, []);

	const halfW = size.w / 2;
	const halfH = size.h / 2;
	const halfD = size.d / 2;

	const faceBaseStyle: React.CSSProperties = {
		position: 'absolute',
		left: '50%',
		top: '50%',
		backfaceVisibility: 'hidden',
		backgroundColor: '#141921',
		boxShadow: 'inset 0 0 18px rgba(0, 0, 0, 0.25)',
		userSelect: 'none',
		pointerEvents: 'none',
		overflow: 'hidden',
	};

	const plasticFrontStyle: React.CSSProperties = {
		background: 'linear-gradient(180deg, #23272e 0%, #15181d 50%, #111419 100%)',
		boxSizing: 'border-box',
		padding: '6px 8px 6px 0',
		borderRadius: '0 5px 5px 0',
		boxShadow: 'inset 0 1px 1px rgba(255, 255, 255, 0.16), inset 0 -1px 2px rgba(0, 0, 0, 0.8)',
	};

	const plasticBackStyle: React.CSSProperties = {
		background: 'linear-gradient(180deg, #23272e 0%, #15181d 50%, #111419 100%)',
		boxSizing: 'border-box',
		padding: '6px 0 6px 8px',
		borderRadius: '5px 0 0 5px',
		boxShadow: 'inset 0 1px 1px rgba(255, 255, 255, 0.16), inset 0 -1px 2px rgba(0, 0, 0, 0.8)',
	};

	const plasticSpineStyle: React.CSSProperties = {
		background: 'linear-gradient(180deg, #23272e 0%, #15181d 50%, #111419 100%)',
		boxSizing: 'border-box',
		padding: '6px 0 6px 0',
		boxShadow: 'inset 0 1px 1px rgba(255, 255, 255, 0.16), inset 0 -1px 2px rgba(0, 0, 0, 0.8)',
	};

	const imgStyle: React.CSSProperties = {
		width: '100%',
		height: '100%',
		objectFit: 'cover',
		display: 'block',
		pointerEvents: 'none',
	};

	const sleeveOverlay = (side: 'front' | 'back' | 'spine') => (
		<div
			style={{
				position: 'absolute',
				inset: side === 'front' ? '4px 6px 4px 0' : side === 'back' ? '4px 0 4px 6px' : '4px 0 4px 0',
				borderRadius: side === 'front' ? '0 3px 3px 0' : side === 'back' ? '3px 0 0 3px' : '0',
				borderTop: '1px solid rgba(255, 255, 255, 0.15)',
				borderBottom: '1px solid rgba(255, 255, 255, 0.15)',
				borderRight: side === 'front' ? '1px solid rgba(255, 255, 255, 0.15)' : 'none',
				borderLeft: side === 'back' ? '1px solid rgba(255, 255, 255, 0.15)' : 'none',
				background:
					'linear-gradient(118deg, rgba(255, 255, 255, 0.14) 0%, rgba(255, 255, 255, 0.03) 34%, transparent 52%, rgba(255, 255, 255, 0.05) 100%)',
				backfaceVisibility: 'hidden',
				pointerEvents: 'none',
				zIndex: 4,
			}}
		/>
	);

	const renderSpineFallback = () => (
		<div
			style={{
				width: '100%',
				height: '100%',
				background: 'linear-gradient(180deg, #1b1f27 0%, #13161c 100%)',
				display: 'flex',
				flexDirection: 'column',
				alignItems: 'center',
				justifyContent: 'center',
				position: 'relative',
				overflow: 'hidden',
			}}
		>
			<div
				style={{
					position: 'absolute',
					top: '8px',
					fontSize: `${Math.max(6, Math.round(size.d * 0.24))}px`,
					fontWeight: 800,
					letterSpacing: '0.5px',
					color: 'rgba(255, 255, 255, 0.5)',
					border: '1px solid rgba(255, 255, 255, 0.25)',
					padding: '1px 3px',
					borderRadius: '2px',
				}}
			>
				PC
			</div>
			{storeDetails?.name ? (
				<span
					style={{
						fontSize: `${Math.max(
							6.5,
							Math.min(
								Math.max(8, size.d * 0.42),
								(size.h * 0.78) / Math.max(1, storeDetails.name.length * 0.58)
							)
						).toFixed(1)}px`,
						fontWeight: 700,
						letterSpacing: storeDetails.name.length > 28 ? '0.2px' : '0.6px',
						color: '#e6ecf2',
						writingMode: 'vertical-rl',
						textOrientation: 'mixed',
						whiteSpace: 'nowrap',
						maxHeight: `${Math.round(size.h * 0.82)}px`,
						overflow: 'hidden',
						textOverflow: 'ellipsis',
						textShadow: '0 1px 2px rgba(0,0,0,0.8)',
					}}
				>
					{storeDetails.name}
				</span>
			) : steamFallback?.logo && !logoError ? (
				<img
					src={steamFallback.logo}
					alt=""
					draggable={false}
					onError={() => setLogoError(true)}
					style={{
						width: `${Math.round(size.h * 0.55)}px`,
						maxHeight: `${Math.round(size.d * 0.8)}px`,
						objectFit: 'contain',
						transform: 'rotate(90deg)',
						pointerEvents: 'none',
					}}
				/>
			) : (
				<span
					style={{
						fontSize: '10px',
						fontWeight: 700,
						letterSpacing: '2px',
						color: 'rgba(255,255,255,0.45)',
						transform: 'rotate(90deg)',
						whiteSpace: 'nowrap',
					}}
				>
					STEAM PC
				</span>
			)}
		</div>
	);

	const renderProceduralBackCover = () => {
		const headerSrc = storeDetails?.headerImage || steamFallback?.back || steamFallback?.backAlt || '';
		return (
			<div
				style={{
					width: '100%',
					height: '100%',
					overflow: 'hidden',
					borderRadius: '2px 0 0 2px',
					position: 'relative',
					background: 'linear-gradient(180deg, #161a22 0%, #0f131a 65%, #0b0e14 100%)',
					display: 'flex',
					flexDirection: 'column',
					color: '#d6dde6',
					fontFamily: 'system-ui, -apple-system, sans-serif',
					boxSizing: 'border-box',
				}}
			>
					{/* Top legacy horizontal header banner */}
					<div style={{ position: 'relative', width: '100%', height: '31%', flexShrink: 0, overflow: 'hidden' }}>
						{headerSrc && (
							<img
								src={headerSrc}
								alt="Header"
								draggable={false}
								style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
							/>
						)}
						<div
							style={{
								position: 'absolute',
								inset: 0,
								background: 'linear-gradient(180deg, transparent 55%, #131720 100%)',
							}}
						/>
					</div>

					{/* Body: Synopsis + Badges + Store Screenshots */}
					<div
						style={{
							flex: 1,
							padding: '8px 12px',
							display: 'flex',
							flexDirection: 'column',
							gap: '7px',
							overflow: 'hidden',
						}}
					>
						{storeDetails?.name && (
							<div
								style={{
									fontSize: '11px',
									fontWeight: 800,
									letterSpacing: '0.5px',
									color: '#f2f6fa',
									textTransform: 'uppercase',
									lineHeight: 1.15,
								}}
							>
								{storeDetails.name}
							</div>
						)}

						{storeDetails?.shortDescription && (
							<div
								style={{
									fontSize: '8.2px',
									lineHeight: 1.35,
									color: '#c2cbd6',
									overflow: 'hidden',
								}}
							>
								{storeDetails.shortDescription}
							</div>
						)}

						{storeDetails && storeDetails.badges.length > 0 && (
							<div
								style={{
									display: 'flex',
									flexWrap: 'wrap',
									gap: '4px',
									marginTop: 'auto',
								}}
							>
								{storeDetails.badges.map((badge, idx) => (
									<span
										key={idx}
										style={{
											fontSize: '6.5px',
											fontWeight: 600,
											color: '#d0dae6',
											backgroundColor: 'rgba(255, 255, 255, 0.08)',
											border: '1px solid rgba(255, 255, 255, 0.14)',
											borderRadius: '2px',
											padding: '1.5px 5px',
											whiteSpace: 'nowrap',
										}}
									>
										{badge}
									</span>
								))}
							</div>
						)}

						{storeDetails && storeDetails.screenshots.length > 0 && (
							<div
								style={{
									display: 'grid',
									gridTemplateColumns: storeDetails.screenshots.length > 1 ? '1fr 1fr' : '1fr',
									gap: '6px',
									marginTop: storeDetails.badges.length > 0 ? '0' : 'auto',
								}}
							>
								{storeDetails.screenshots.map((shot, idx) => (
									<div
										key={idx}
										style={{
											border: '1px solid rgba(255, 255, 255, 0.25)',
											borderRadius: '2px',
											overflow: 'hidden',
											aspectRatio: '16 / 9',
											backgroundColor: '#090c10',
										}}
									>
										<img
											src={shot}
											alt=""
											draggable={false}
											style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
										/>
									</div>
								))}
							</div>
						)}
					</div>

					{/* Footer: System Requirements + Credits */}
					<div
						style={{
							padding: '6px 12px 8px',
							backgroundColor: 'rgba(0, 0, 0, 0.42)',
							borderTop: '1px solid rgba(255, 255, 255, 0.08)',
							display: 'flex',
							flexDirection: 'column',
							gap: '4px',
						}}
					>
						{storeDetails?.minRequirements && (
							<div
								style={{
									fontSize: '6.2px',
									lineHeight: 1.25,
									color: '#9aa4b0',
									display: '-webkit-box',
									WebkitLineClamp: 3,
									WebkitBoxOrient: 'vertical',
									overflow: 'hidden',
								}}
							>
								<strong style={{ color: '#cfd8e3' }}>SYSTEM REQUIREMENTS: </strong>
								{storeDetails.minRequirements}
							</div>
						)}

						<div
							style={{
								display: 'flex',
								alignItems: 'center',
								justifyContent: 'space-between',
								fontSize: '6.5px',
								color: '#7c8794',
								marginTop: '2px',
							}}
						>
							<span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '75%' }}>
								{[storeDetails?.developers, storeDetails?.releaseDate].filter(Boolean).join(' • ') || 'Steam PC Edition'}
							</span>
							<span
								style={{
									fontWeight: 800,
									color: '#aeb8c4',
									border: '1px solid rgba(255,255,255,0.22)',
									padding: '1px 4px',
									borderRadius: '2px',
								}}
							>
								PC DIGITAL
							</span>
						</div>
					</div>
			</div>
		);
	};

	return (
		<div
			ref={containerRef}
			onPointerDown={handlePointerDown}
			onPointerMove={handlePointerMove}
			onPointerUp={handlePointerUp}
			onPointerCancel={handlePointerUp}
			onWheel={handleWheel}
			onDoubleClick={handleDoubleClick}
			style={{
				width: '100%',
				height,
				display: 'flex',
				alignItems: 'center',
				justifyContent: 'center',
				perspective: '1100px',
				cursor: isDragging ? 'grabbing' : 'grab',
				touchAction: 'none',
				userSelect: 'none',
				position: 'relative',
				overflow: 'hidden',
				background: 'radial-gradient(circle at 50% 45%, rgba(42, 71, 94, 0.35), rgba(14, 18, 24, 0.9) 75%)',
				borderRadius: '6px',
			}}
		>
			<div
				style={{
					position: 'relative',
					width: 0,
					height: 0,
					transformStyle: 'preserve-3d',
					transform: `scale3d(${zoom}, ${zoom}, ${zoom}) rotateX(${rotation.x}deg) rotateY(${rotation.y}deg)`,
				}}
			>
				{/* Front */}
				<div
					style={{
						...faceBaseStyle,
						...plasticFrontStyle,
						width: `${size.w}px`,
						height: `${size.h}px`,
						marginLeft: `-${halfW}px`,
						marginTop: `-${halfH}px`,
						transform: `translateZ(${halfD}px)`,
					}}
				>
					{steamFallback ? (
						<img
							src={steamFallback.front}
							alt="Steam cover"
							draggable={false}
							style={{ ...imgStyle, objectFit: 'cover', borderRadius: '0 2px 2px 0' }}
							onError={(e) => {
								const el = e.currentTarget;
								if (el.src !== steamFallback.frontAlt) {
									el.src = steamFallback.frontAlt;
								}
							}}
						/>
					) : null}
					{sleeveOverlay('front')}
				</div>

				{/* Back */}
				<div
					style={{
						...faceBaseStyle,
						...plasticBackStyle,
						width: `${size.w}px`,
						height: `${size.h}px`,
						marginLeft: `-${halfW}px`,
						marginTop: `-${halfH}px`,
						transform: `rotateY(180deg) translateZ(${halfD}px)`,
					}}
				>
					{renderProceduralBackCover()}
					{sleeveOverlay('back')}
				</div>

				{/* Left spine */}
				<div
					style={{
						...faceBaseStyle,
						...plasticSpineStyle,
						width: `${size.d}px`,
						height: `${size.h}px`,
						marginLeft: `-${halfD}px`,
						marginTop: `-${halfH}px`,
						transform: `rotateY(-90deg) translateZ(${halfW}px)`,
					}}
				>
					{renderSpineFallback()}
					{sleeveOverlay('spine')}
				</div>

				{/* Right edge (plastic opening seam + finger notch) */}
				<div
					style={{
						...faceBaseStyle,
						width: `${size.d}px`,
						height: `${size.h}px`,
						marginLeft: `-${halfD}px`,
						marginTop: `-${halfH}px`,
						transform: `rotateY(90deg) translateZ(${halfW}px)`,
					}}
				>
					<div
						style={{
							width: '100%',
							height: '100%',
							backgroundColor: '#161a21',
							backgroundImage:
								'radial-gradient(ellipse 90% 14% at 50% 50%, rgba(0,0,0,0.75) 0%, rgba(0,0,0,0.25) 55%, transparent 75%), linear-gradient(90deg, rgba(255,255,255,0.06) 0%, rgba(255,255,255,0.02) 34%, rgba(0,0,0,0.88) 45%, rgba(0,0,0,0.95) 52%, rgba(255,255,255,0.12) 58%, rgba(0,0,0,0.22) 72%, rgba(0,0,0,0.55) 100%), url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'64\' height=\'64\'%3E%3Cfilter id=\'n\'%3E%3CfeTurbulence type=\'fractalNoise\' baseFrequency=\'0.9\' numOctaves=\'2\' stitchTiles=\'stitch\'/%3E%3C/filter%3E%3Crect width=\'100%25\' height=\'100%25\' filter=\'url(%23n)\' opacity=\'0.06\'/%3E%3C/svg%3E")',
							boxShadow: 'inset 1px 0 1px rgba(255,255,255,0.12), inset -1px 0 2px rgba(0,0,0,0.75)',
						}}
					/>
				</div>

				{/* Top (plastic seam groove) */}
				<div
					style={{
						...faceBaseStyle,
						width: `${size.w}px`,
						height: `${size.d}px`,
						marginLeft: `-${halfW}px`,
						marginTop: `-${halfD}px`,
						transform: `rotateX(90deg) translateZ(${halfH}px)`,
					}}
				>
					<div
						style={{
							width: '100%',
							height: '100%',
							backgroundColor: '#161a21',
							backgroundImage:
								'linear-gradient(180deg, rgba(255,255,255,0.08) 0%, rgba(255,255,255,0.02) 34%, rgba(0,0,0,0.85) 45%, rgba(0,0,0,0.92) 52%, rgba(255,255,255,0.1) 58%, rgba(0,0,0,0.25) 70%, rgba(0,0,0,0.55) 100%), url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'64\' height=\'64\'%3E%3Cfilter id=\'n\'%3E%3CfeTurbulence type=\'fractalNoise\' baseFrequency=\'0.9\' numOctaves=\'2\' stitchTiles=\'stitch\'/%3E%3C/filter%3E%3Crect width=\'100%25\' height=\'100%25\' filter=\'url(%23n)\' opacity=\'0.06\'/%3E%3C/svg%3E")',
							boxShadow: 'inset 0 1px 1px rgba(255,255,255,0.12), inset 0 -1px 2px rgba(0,0,0,0.75)',
						}}
					/>
				</div>

				{/* Bottom (plastic seam groove) */}
				<div
					style={{
						...faceBaseStyle,
						width: `${size.w}px`,
						height: `${size.d}px`,
						marginLeft: `-${halfW}px`,
						marginTop: `-${halfD}px`,
						transform: `rotateX(-90deg) translateZ(${halfH}px)`,
					}}
				>
					<div
						style={{
							width: '100%',
							height: '100%',
							backgroundColor: '#12161c',
							backgroundImage:
								'linear-gradient(180deg, rgba(255,255,255,0.06) 0%, rgba(255,255,255,0.02) 34%, rgba(0,0,0,0.88) 45%, rgba(0,0,0,0.95) 52%, rgba(255,255,255,0.08) 58%, rgba(0,0,0,0.3) 70%, rgba(0,0,0,0.6) 100%), url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'64\' height=\'64\'%3E%3Cfilter id=\'n\'%3E%3CfeTurbulence type=\'fractalNoise\' baseFrequency=\'0.9\' numOctaves=\'2\' stitchTiles=\'stitch\'/%3E%3C/filter%3E%3Crect width=\'100%25\' height=\'100%25\' filter=\'url(%23n)\' opacity=\'0.06\'/%3E%3C/svg%3E")',
							boxShadow: 'inset 0 1px 1px rgba(255,255,255,0.1), inset 0 -1px 2px rgba(0,0,0,0.8)',
						}}
					/>
				</div>
			</div>

			<div
				style={{
					position: 'absolute',
					bottom: '12px',
					left: '14px',
					fontSize: '11px',
					color: 'rgba(255, 255, 255, 0.6)',
					pointerEvents: 'none',
				}}
			>
				Drag to rotate • Scroll to zoom • Double-click to reset • Press F for fullscreen
			</div>
		</div>
	);
};

function clamp(value: number, min: number, max: number): number {
	return Math.max(min, Math.min(max, value));
}
