import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Excalidraw, exportToSvg } from '@excalidraw/excalidraw';
import '@excalidraw/excalidraw/index.css';

/* Excalidraw resolves its font files relative to window.EXCALIDRAW_ASSET_PATH.
   The build script injects that before the bundle runs (fonts register at
   module load, so setting it here would be too late). */

const PARENT_ORIGIN = window.location.origin;
const post = (message) => {
  try { window.parent.postMessage(message, PARENT_ORIGIN); } catch (e) { /* parent gone */ }
};

function parseScene(raw) {
  try {
    const data = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (!data || typeof data !== 'object' || !Array.isArray(data.elements)) return null;
    return {
      elements: data.elements,
      files: data.files && typeof data.files === 'object' ? data.files : {},
      appState: { viewBackgroundColor: (data.appState && data.appState.viewBackgroundColor) || '#ffffff' },
    };
  } catch (e) {
    return null;
  }
}

function DiagramEditor() {
  const apiRef = useRef(null);
  const handlerRef = useRef(null);
  const [initialData, setInitialData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const save = async () => {
      const api = apiRef.current;
      if (!api) return;
      try {
        const elements = api.getSceneElements().filter((el) => !el.isDeleted);
        const files = api.getFiles();
        const appState = api.getAppState();
        const payload = {
          elements,
          files,
          appState: { viewBackgroundColor: appState.viewBackgroundColor || '#ffffff' },
        };
        let svg = '';
        if (elements.length) {
          const node = await exportToSvg({
            elements,
            files,
            appState: Object.assign({}, appState, {
              exportBackground: true,
              exportWithDarkMode: false,
              exportPadding: 16,
              exportScale: 1,
              exportEmbedScene: false,
            }),
          });
          svg = node.outerHTML;
        }
        post({ type: 'jot:excalidraw:saved', scene: JSON.stringify(payload), svg });
      } catch (e) {
        const message = 'Could not save the diagram: ' + (e && e.message ? e.message : e);
        setError(message);
        post({ type: 'jot:excalidraw:error', message });
      }
    };

    const close = () => post({ type: 'jot:excalidraw:cancelled' });

    handlerRef.current = { save, close };

    const onMessage = (event) => {
      if (event.origin !== PARENT_ORIGIN || event.source !== window.parent) return;
      const data = event.data || {};
      if (data.type === 'jot:excalidraw:load') {
        const scene = parseScene(data.scene);
        setInitialData(scene || { elements: [], files: {}, appState: { viewBackgroundColor: '#ffffff' } });
      } else if (data.type === 'jot:excalidraw:save') {
        save();
      } else if (data.type === 'jot:excalidraw:cancel') {
        close();
      }
    };

    window.addEventListener('message', onMessage);
    post({ type: 'jot:excalidraw:ready' });
    return () => window.removeEventListener('message', onMessage);
  }, []);

  const uiOptions = {
    welcomeScreen: false,
    canvasActions: {
      loadScene: true,
      saveToActiveFile: false,
      export: false,
      saveAsImage: false,
      toggleTheme: false,
      clearCanvas: false,
      changeViewBackgroundColor: false,
    },
  };

  return React.createElement(
    'div',
    { className: 'jot-excalidraw-root' },
    initialData
      ? React.createElement(Excalidraw, {
        excalidrawAPI: (api) => { apiRef.current = api; },
        initialData,
        theme: 'light',
        autoFocus: true,
        langCode: 'en',
        UIOptions: uiOptions,
      })
      : React.createElement('div', { className: 'jot-excalidraw-loading' }, 'Loading diagram…'),
    error ? React.createElement('div', { className: 'jot-excalidraw-error' }, error) : null,
  );
}

createRoot(document.getElementById('root')).render(React.createElement(DiagramEditor));
