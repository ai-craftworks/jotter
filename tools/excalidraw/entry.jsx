import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Excalidraw, exportToSvg, getSceneVersion, serializeAsJSON } from '@excalidraw/excalidraw';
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
    const state = data.appState && typeof data.appState === 'object' ? data.appState : {};
    const num = (v, fallback) => (Number.isFinite(Number(v)) ? Number(v) : fallback);
    const zoom = state.zoom && typeof state.zoom === 'object' && Number.isFinite(Number(state.zoom.value))
      ? { value: Number(state.zoom.value) }
      : undefined;
    return {
      elements: data.elements,
      files: data.files && typeof data.files === 'object' ? data.files : {},
      appState: {
        viewBackgroundColor: state.viewBackgroundColor || '#ffffff',
        gridSize: state.gridSize == null ? null : state.gridSize,
        scrollX: num(state.scrollX, 0),
        scrollY: num(state.scrollY, 0),
        ...(zoom ? { zoom } : {}),
      },
    };
  } catch (e) {
    return null;
  }
}

function DiagramEditor() {
  const apiRef = useRef(null);
  const handlerRef = useRef(null);
  const modeRef = useRef('block');
  const userActedRef = useRef(false);
  const baselineRef = useRef(0);
  const [initialData, setInitialData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const save = async () => {
      setError('');
      const api = apiRef.current;
      if (!api) {
        post({ type: 'jot:excalidraw:error', message: 'The editor is still loading. Try again in a moment.' });
        return;
      }
      try {
        const elements = api.getSceneElements().filter((el) => !el.isDeleted);
        const files = api.getFiles();
        const appState = api.getAppState();
        baselineRef.current = getSceneVersion(elements);
        const payload = modeRef.current === 'file'
          ? serializeAsJSON(elements, appState, files, 'local')
          : JSON.stringify({
            elements,
            files,
            appState: { viewBackgroundColor: appState.viewBackgroundColor || '#ffffff' },
          });
        let svg = '';
        if (modeRef.current !== 'file' && elements.length) {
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
        post({ type: 'jot:excalidraw:saved', scene: payload, svg });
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
        modeRef.current = data.mode === 'file' ? 'file' : 'block';
        const scene = parseScene(data.scene);
        baselineRef.current = getSceneVersion(scene ? scene.elements : []);
        setInitialData(scene || { elements: [], files: {}, appState: { viewBackgroundColor: '#ffffff' } });
      } else if (data.type === 'jot:excalidraw:save') {
        save();
      } else if (data.type === 'jot:excalidraw:cancel') {
        close();
      }
    };

    window.addEventListener('message', onMessage);
    const onKey = (e) => {
      userActedRef.current = true;
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && String(e.key).toLowerCase() === 's') {
        e.preventDefault();
        e.stopPropagation();
        post({ type: 'jot:excalidraw:request-save' });
      }
    };
    window.addEventListener('keydown', onKey, true);
    post({ type: 'jot:excalidraw:ready' });
    return () => {
      window.removeEventListener('message', onMessage);
      window.removeEventListener('keydown', onKey, true);
    };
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

  useEffect(() => {
    if (!initialData) return undefined;
    const timer = setTimeout(() => {
      if (!apiRef.current) return;
      baselineRef.current = getSceneVersion(apiRef.current.getSceneElements());
    }, 800);
    return () => clearTimeout(timer);
  }, [initialData]);

  return React.createElement(
    'div',
    {
      className: 'jot-excalidraw-root',
      onPointerDownCapture: () => { userActedRef.current = true; },
      onKeyDownCapture: () => { userActedRef.current = true; },
    },
    initialData
      ? React.createElement(Excalidraw, {
        excalidrawAPI: (api) => { apiRef.current = api; },
        initialData,
        theme: 'light',
        autoFocus: true,
        langCode: 'en',
        onChange: (elements) => {
          if (!Array.isArray(elements)) return;
          const version = getSceneVersion(elements);
          if (!userActedRef.current) { baselineRef.current = version; return; }
          if (version === baselineRef.current) return;
          post({ type: 'jot:excalidraw:dirty' });
        },
        UIOptions: uiOptions,
      })
      : React.createElement('div', { className: 'jot-excalidraw-loading' }, 'Loading diagram…'),
    error ? React.createElement('div', { className: 'jot-excalidraw-error' }, error) : null,
  );
}

createRoot(document.getElementById('root')).render(React.createElement(DiagramEditor));
