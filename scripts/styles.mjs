import { build } from 'esbuild';
// Lambda and the offline HTML serve a single compiled stylesheet.
export async function bundleStyles() {
  const result = await build({ entryPoints: ['app/globals.css'], bundle: true, write: false });
  return result.outputFiles[0].text;
}
