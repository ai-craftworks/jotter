import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Excalidraw, exportToSvg, getSceneVersion, serializeAsJSON } from '@excalidraw/excalidraw';
import '@excalidraw/excalidraw/index.css';

/* Excalidraw resolves its font files relative to window.EXCALIDRAW_ASSET_PATH.
   The build script injects that before the bundle runs (fonts register at
   module load, so setting it here would be too late). */

const PARENT_ORIGIN = window.location.origin;
const IS_STANDALONE = window.parent === window;
const LIBRARY_KEY = 'jotter.excalidraw.library.v1';

const post = (message) => {
  if (IS_STANDALONE) return;
  try { window.parent.postMessage(message, PARENT_ORIGIN); } catch (e) { /* parent gone */ }
};

function parseStoredLibrary(raw) {
  if (!raw) return [];
  try {
    const data = JSON.parse(raw);
    const items = Array.isArray(data)
      ? data
      : data && Array.isArray(data.libraryItems) ? data.libraryItems : [];
    return Array.isArray(items) ? items : [];
  } catch (e) {
    return [];
  }
}

function loadLibrary() {
  try {
    return parseStoredLibrary(window.localStorage.getItem(LIBRARY_KEY));
  } catch (e) {
    return [];
  }
}

function saveLibrary(libraryItems) {
  try {
    window.localStorage.setItem(LIBRARY_KEY, JSON.stringify({ libraryItems }));
  } catch (e) {
    console.warn('Could not save Excalidraw library:', e && e.message ? e.message : e);
  }
}

function parseLibraryTokensFromUrl() {
  const hash = new URLSearchParams(window.location.hash.slice(1));
  const search = new URLSearchParams(window.location.search);
  const fromHash = hash.get('addLibrary');
  const libraryUrl = fromHash || search.get('addLibrary');
  if (!libraryUrl) return null;
  const idToken = fromHash ? hash.get('token') : search.get('token');
  return { libraryUrl, idToken };
}

function validateLibraryUrl(raw) {
  let url;
  try { url = new URL(raw); } catch (e) { throw new Error('Invalid library URL'); }
  if (url.protocol !== 'https:') throw new Error('Library URL must use https');
  const host = url.hostname.toLowerCase();
  const isExcalidraw = host === 'excalidraw.com' || host.endsWith('.excalidraw.com');
  const isGitHubLibraries = host === 'raw.githubusercontent.com' &&
    url.pathname.startsWith('/excalidraw/excalidraw-libraries/');
  if (!isExcalidraw && !isGitHubLibraries) throw new Error('Library URL is not allowed');
  return url.href;
}

function clearLibraryTokensFromUrl() {
  const hash = new URLSearchParams(window.location.hash.slice(1));
  const search = new URLSearchParams(window.location.search);
  let changed = false;
  if (hash.has('addLibrary')) { hash.delete('addLibrary'); hash.delete('token'); changed = true; }
  if (search.has('addLibrary')) { search.delete('addLibrary'); search.delete('token'); changed = true; }
  if (!changed) return;
  const qs = search.toString();
  const hs = hash.toString();
  window.history.replaceState({}, '', window.location.pathname + (qs ? '?' + qs : '') + (hs ? '#' + hs : ''));
}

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
  const [api, setApi] = useState(null);
  const [error, setError] = useState('');

  const setExcalidrawAPI = useCallback((value) => {
    apiRef.current = value;
    setApi(value);
  }, []);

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
        const base = scene || { elements: [], files: {}, appState: { viewBackgroundColor: '#ffffff' } };
        setInitialData(Object.assign({}, base, { libraryItems: loadLibrary() }));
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
    if (IS_STANDALONE) {
      setInitialData({
        elements: [],
        files: {},
        appState: { viewBackgroundColor: '#ffffff' },
        libraryItems: loadLibrary(),
      });
    } else {
      post({ type: 'jot:excalidraw:ready' });
    }
    return () => {
      window.removeEventListener('message', onMessage);
      window.removeEventListener('keydown', onKey, true);
    };
  }, []);

  useEffect(() => {
    if (!api) return undefined;
    let cancelled = false;

    const importLibraryFromUrl = async ({ libraryUrl, idToken }) => {
      try {
        const url = validateLibraryUrl(libraryUrl);
        const response = await fetch(url);
        if (!response.ok) throw new Error('Could not download library (HTTP ' + response.status + ')');
        const blob = await response.blob();
        if (cancelled) return;
        const shouldPrompt = idToken !== api.id;
        await api.updateLibrary({
          libraryItems: blob,
          prompt: shouldPrompt,
          merge: true,
          defaultStatus: 'published',
          openLibraryMenu: true,
        });
      } catch (e) {
        if (!cancelled) setError('Could not load library: ' + (e && e.message ? e.message : e));
      } finally {
        if (!cancelled) clearLibraryTokensFromUrl();
      }
    };

    const tokens = parseLibraryTokensFromUrl();
    if (tokens) importLibraryFromUrl(tokens);

    const onHashChange = (event) => {
      const nextTokens = parseLibraryTokensFromUrl();
      if (!nextTokens) return;
      event.preventDefault();
      importLibraryFromUrl(nextTokens);
    };
    const onStorage = (event) => {
      if (event.key !== LIBRARY_KEY) return;
      const items = parseStoredLibrary(event.newValue);
      api.updateLibrary({ libraryItems: items, merge: false }).catch((e) => {
        console.error('Could not sync Excalidraw library:', e);
      });
    };
    window.addEventListener('hashchange', onHashChange);
    window.addEventListener('storage', onStorage);
    return () => {
      cancelled = true;
      window.removeEventListener('hashchange', onHashChange);
      window.removeEventListener('storage', onStorage);
    };
  }, [api]);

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
        excalidrawAPI: setExcalidrawAPI,
        initialData,
        theme: 'light',
        autoFocus: true,
        langCode: 'en',
        onLibraryChange: (libraryItems) => {
          if (Array.isArray(libraryItems)) saveLibrary(libraryItems);
        },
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
