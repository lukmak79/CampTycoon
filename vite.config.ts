import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

function versionManifestPlugin(buildId: string): Plugin {
  return {
    name: 'camp-tycoon-version-manifest',
    apply: 'build',
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'version.json',
        source: JSON.stringify(
          {
            buildId,
            builtAt: new Date().toISOString()
          },
          null,
          2
        )
      });
    }
  };
}

export default defineConfig(({ command }) => {
  const sha = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process
    ?.env?.GITHUB_SHA;
  const buildId =
    command === 'build' ? `${(sha || 'release').slice(0, 7)}-${Date.now()}` : 'dev';

  return {
    base: './',
    define: {
      __APP_BUILD_ID__: JSON.stringify(buildId)
    },
    plugins: [versionManifestPlugin(buildId)],
    build: {
      target: 'es2022',
      outDir: 'dist',
      assetsDir: 'assets',
      sourcemap: false,
      rollupOptions: {
        output: {
          manualChunks: {
            'vendor-three': ['three']
          }
        }
      }
    },
    test: {
      css: true
    }
  };
});
