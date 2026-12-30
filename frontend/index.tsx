import { definePlugin, Field, Millennium } from 'millennium';
import React, { useState } from 'react';
import { getPluginSettings, savePluginSettings } from './bigbox';
import { attachShelf3DToDocument, notifyShelfModeChanged } from './shelf3d';

const attachedWindows = new WeakSet<Document>();

function attachToPopupWindow(popupWin: Window | undefined) {
	if (!popupWin?.document || attachedWindows.has(popupWin.document)) return;
	attachedWindows.add(popupWin.document);
	attachShelf3DToDocument(popupWin.document);
}

function initSteamWindowsHook() {
	if (typeof Millennium?.AddWindowCreateHook === 'function') {
		Millennium.AddWindowCreateHook((context: any) => {
			const popupWin: Window | undefined = context?.m_popup;
			const name: string = context?.m_strName || '';
			if (popupWin && (name.includes('SP Desktop') || name.includes('Steam') || !name)) {
				attachToPopupWindow(popupWin);
			}
		});
	}

	try {
		const popupManager = (window as any).g_PopupManager;
		if (popupManager?.m_mapPopups) {
			popupManager.m_mapPopups.forEach((popup: any) => {
				const name: string = popup?.m_strName || '';
				if (name.includes('SP Desktop') || name.includes('Steam')) {
					attachToPopupWindow(popup?.m_popup);
				}
			});
		}
	} catch {
		// Ignore if g_PopupManager is not yet initialized
	}
}

const SettingsContent: React.FC = () => {
	const [always3DShelf, setAlways3DShelf] = useState<boolean>(() => getPluginSettings().always3DShelf);
	const [hoverAutoSpin, setHoverAutoSpin] = useState<boolean>(() => getPluginSettings().hoverAutoSpin);
	const [shelfTilt, setShelfTilt] = useState<'left' | 'right'>(() => getPluginSettings().shelfTilt);

	const toggleAlways3DShelf = () => {
		const next = !always3DShelf;
		setAlways3DShelf(next);
		savePluginSettings({ always3DShelf: next, hoverAutoSpin, shelfTilt });
		notifyShelfModeChanged();
	};

	const toggleHoverAutoSpin = () => {
		const next = !hoverAutoSpin;
		setHoverAutoSpin(next);
		savePluginSettings({ always3DShelf, hoverAutoSpin: next, shelfTilt });
	};

	const changeShelfTilt = (next: 'left' | 'right') => {
		if (next === shelfTilt) return;
		setShelfTilt(next);
		savePluginSettings({ always3DShelf, hoverAutoSpin, shelfTilt: next });
		notifyShelfModeChanged(true);
	};

	return (
		<div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
			<Field
				label="3D Shelf Mode"
				description="Displays your library games as interactive 3D cases. Drag any game to inspect it, or click the expand icon for a closer look."
			>
				<button
					type="button"
					onClick={toggleAlways3DShelf}
					style={{
						backgroundColor: always3DShelf ? '#1a9fff' : '#2a475e',
						color: '#fff',
						border: 'none',
						borderRadius: '4px',
						padding: '6px 14px',
						fontSize: '12px',
						fontWeight: 600,
						cursor: 'pointer',
					}}
				>
					{always3DShelf ? 'Enabled' : 'Disabled'}
				</button>
			</Field>

			<Field
				label="Case Orientation"
				description="Choose whether cases on the shelf angle slightly to the left (showing the spine) or to the right."
			>
				<div style={{ display: 'flex', gap: '6px' }}>
					<button
						type="button"
						onClick={() => changeShelfTilt('left')}
						style={{
							backgroundColor: shelfTilt === 'left' ? '#1a9fff' : '#2a475e',
							color: '#fff',
							border: 'none',
							borderRadius: '4px',
							padding: '6px 12px',
							fontSize: '12px',
							fontWeight: 600,
							cursor: 'pointer',
						}}
					>
						Left
					</button>
					<button
						type="button"
						onClick={() => changeShelfTilt('right')}
						style={{
							backgroundColor: shelfTilt === 'right' ? '#1a9fff' : '#2a475e',
							color: '#fff',
							border: 'none',
							borderRadius: '4px',
							padding: '6px 12px',
							fontSize: '12px',
							fontWeight: 600,
							cursor: 'pointer',
						}}
					>
						Right
					</button>
				</div>
			</Field>

			<Field
				label="Auto-Spin on Hover"
				description="Automatically rotates a 3D case in the library grid while hovering your cursor over it."
			>
				<button
					type="button"
					onClick={toggleHoverAutoSpin}
					style={{
						backgroundColor: hoverAutoSpin ? '#1a9fff' : '#2a475e',
						color: '#fff',
						border: 'none',
						borderRadius: '4px',
						padding: '6px 14px',
						fontSize: '12px',
						fontWeight: 600,
						cursor: 'pointer',
					}}
				>
					{hoverAutoSpin ? 'Enabled' : 'Disabled'}
				</button>
			</Field>
		</div>
	);
};

const CubeIcon: React.FC = () => (
	<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
		<path d="M12 2L3 7v10l9 5 9-5V7l-9-5z" />
		<path d="M3 7l9 5 9-5" />
		<path d="M12 22V12" />
	</svg>
);

export default definePlugin(() => {
	initSteamWindowsHook();

	return {
		title: 'Steam 3D Library',
		icon: <CubeIcon />,
		content: <SettingsContent />,
	};
});
