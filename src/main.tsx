import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { DemoStudioApp } from './components/DemoStudioApp.tsx';
import './index.css';

function RootSwitcher() {
  const [mode, setMode] = useState<'demo' | 'original'>(() => {
    const param = new URLSearchParams(window.location.search).get('mode');
    return param === 'original' ? 'original' : 'demo';
  });

  const switchMode = (next: 'demo' | 'original') => {
    setMode(next);
    const url = new URL(window.location.href);
    if (next === 'original') {
      url.searchParams.set('mode', 'original');
    } else {
      url.searchParams.delete('mode');
    }
    window.history.replaceState({}, '', url.toString());
  };

  if (mode === 'original') {
    return (
      <>
        <App />
        <button
          type="button"
          data-ui-interactive="true"
          onClick={() => switchMode('demo')}
          className="fixed bottom-4 left-4 z-[95] rounded-[4px] border border-[#F2C97D]/45 bg-[#090B11]/88 px-3.5 py-1.5 text-xs tracking-[0.16em] text-[#FFE2A0] backdrop-blur-md transition-colors hover:border-[#F2C97D] hover:bg-[#141A29]"
        >
          ← 返回 8 幕分幕 Demo 预览台
        </button>
      </>
    );
  }

  return <DemoStudioApp onOpenLegacyApp={() => switchMode('original')} />;
}

createRoot(document.getElementById('root')!).render(<RootSwitcher />);
