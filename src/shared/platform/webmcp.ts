/**
 * Progressive-enhancement WebMCP registration for read-only public Thermometer info.
 * Zero external SDKs or polyfills; safely no-ops when navigator.modelContext is unavailable.
 * Never exposes private user data, IndexedDB records, or local session analytics.
 */
import { SITE_CONFIG } from '@/shared/constants/site';

interface IModelContextTool {
  name: string;
  description: string;
  inputSchema: {
    type: 'object';
    properties: Record<string, { type: string; description: string }>;
    required?: string[];
  };
  execute: (params: Record<string, unknown>) => unknown;
}

declare global {
  interface Navigator {
    modelContext?: {
      registerTool?: (tool: IModelContextTool) => void;
    };
  }
}

let registered = false;

export function registerPublicWebMcpTools(): void {
  if (registered || typeof window === 'undefined') return;
  const registerTool = window.navigator?.modelContext?.registerTool;
  if (typeof registerTool !== 'function') return;

  registered = true;
  try {
    registerTool({
      name: 'getProductInformation',
      description: 'Return verified public product information about Thermometer.',
      inputSchema: { type: 'object', properties: {} },
      execute: () => ({
        name: SITE_CONFIG.name,
        tagline: SITE_CONFIG.tagline,
        pricing: 'Free permanently (no ads, no subscriptions, no mandatory account)',
        storage: 'Local-first (IndexedDB with validated JSON export/import)',
        repository: 'https://github.com/Ayushhk-dev/project-thermometer',
        downloadUrl: 'https://project-thermometer.vercel.app/download',
      }),
    });

    registerTool({
      name: 'getPlatformAvailability',
      description: 'Return current platform availability for Web, Windows, Android, and Linux.',
      inputSchema: { type: 'object', properties: {} },
      execute: () => ({
        web: 'Available at /app (Distraction Blocker shows browser fallback notice)',
        windows: 'Available (x64 NSIS installer, Tauri 2)',
        android: 'Available (APK download, Capacitor 8)',
        linux: 'Planned native desktop build',
      }),
    });

    registerTool({
      name: 'navigateToSection',
      description: 'Scroll to a public homepage section by id (features, v2-features, how-it-works, faq).',
      inputSchema: {
        type: 'object',
        properties: {
          sectionId: {
            type: 'string',
            description: 'Section ID on the Thermometer homepage.',
          },
        },
        required: ['sectionId'],
      },
      execute: (params) => {
        const id = typeof params.sectionId === 'string' ? params.sectionId : '';
        const allowed = new Set(['top', 'features', 'v2-features', 'how-it-works', 'faq']);
        if (!allowed.has(id)) return { ok: false, message: 'Unknown section id.' };
        document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
        return { ok: true, sectionId: id };
      },
    });
  } catch {
    // Gracefully ignore experimental API mismatches.
  }
}
