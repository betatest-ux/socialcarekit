// Kept apart from render.mjs so pages can import it without loading the image renderer.
/** The share image path for a page: "/" → /og/home.png, "/tools/body-map/" → /og/tools/body-map.png. */
export function ogPathFor(urlPath) {
  const p = urlPath.replace(/^\/|\/$/g, '');
  return `/og/${p || 'home'}.png`;
}
