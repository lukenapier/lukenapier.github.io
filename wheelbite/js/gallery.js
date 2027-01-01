// Real riders' boards. Each one is a GitHub issue that we've checked and labelled `build`,
// so nothing shows up here by itself and there is no server to run.
import { decode, isReady } from './fit.js';

const REPO = 'lukenapier/lukenapier.github.io';
const PHOTO = /https:\/\/(?:github\.com\/user-attachments\/assets\/[\w-]+|user-images\.githubusercontent\.com\/[\w./-]+)/;

/** One GitHub issue -> a gallery entry, or null if there's no working build in it. All text is untrusted. */
export function parsePost(issue) {
  if (!issue || issue.pull_request) return null;
  const body = String(issue.body || '').replace(/\r/g, '');
  const code = body.match(/#\/b\/([\w.~-]+)/)?.[1];
  const build = decode(code);
  if (!isReady(build)) return null;
  const miles = body.match(/^Miles so far:[ \t]*([\d,]{1,7})/mi)?.[1].replace(/,/g, '');
  const notes = (body.match(/^How it rides:[ \t]*([^\n]*)/mi)?.[1] || '').replace(/!?\[[^\]]*\]\([^)]*\)|<[^>]*>/g, '').trim().slice(0, 400);
  return { name: String(issue.title || 'Untitled board').slice(0, 80), by: String(issue.user?.login || 'someone').slice(0, 40), code, build, miles: miles ? +miles : null, notes, photo: body.match(PHOTO)?.[0] || null };
}

export async function loadPosts() {
  const res = await fetch(`https://api.github.com/repos/${REPO}/issues?labels=build&state=open&per_page=50`, { headers: { Accept: 'application/vnd.github+json' } });
  if (!res.ok) throw new Error('GitHub said ' + res.status);
  return (await res.json()).map(parsePost).filter(Boolean);
}

export function postUrl(link) {
  const body = `Build: ${link}\nMiles so far: \nHow it rides: \n\nDrag a photo of your board in below this line.\n`;
  return `https://github.com/${REPO}/issues/new?${new URLSearchParams({ title: 'Name your board', body })}`;
}
