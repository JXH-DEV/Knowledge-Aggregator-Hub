// jsDelivr won't serve uncached files from repos over 150 MB ("Package size exceeded").
// raw.githubusercontent.com has the same files and sends CORS headers, so fall back to it.
const JSDELIVR_GH = /^https:\/\/cdn\.jsdelivr\.net\/gh\/([^/]+)\/([^@/]+)@([^/]+)\/(.+)$/;

export function githubMirror(url) {
  const match = JSDELIVR_GH.exec(url);
  if (!match) return null;
  const [, owner, repo, ref, path] = match;
  return `https://raw.githubusercontent.com/${owner}/${repo}/${ref}/${path}`;
}
