import { BadRequestException } from '@nestjs/common';
import { uploadToDisk } from '@nestjs/storage';
import { PHOTOS_DISK } from './storage.module.js';

export const MAX_VIDEO_BYTES = 300 * 1024 * 1024;
export const VIDEO_TYPES = ['video/mp4', 'video/quicktime', 'video/webm'];

/**
 * Video type from the file's first bytes (the storage package only knows images and PDF).
 * MP4/MOV: an "ftyp" box at byte 4 · WebM: the EBML header 1A 45 DF A3.
 */
export function detectVideo(bytes: Buffer): string | undefined {
  if (bytes.length >= 12 && bytes.toString('ascii', 4, 8) === 'ftyp') {
    return bytes.toString('ascii', 8, 10) === 'qt' ? 'video/quicktime' : 'video/mp4';
  }
  if (bytes.length >= 4 && bytes.readUInt32BE(0) === 0x1a45dfa3) return 'video/webm';
  return undefined;
}

/** Streams the upload straight to storage (no 300 MB in memory); refused with 415 before a byte is written if it isn't a video. */
export const videoUploadEngine = () =>
  uploadToDisk({
    disk: PHOTOS_DISK,
    contentTypes: VIDEO_TYPES,
    detectContentType: (bytes) => detectVideo(bytes),
    cacheControl: 'public, max-age=31536000, immutable',
  });

/**
 * Turns a YouTube or Vimeo page link into its embed URL. Anything else is refused: the public page
 * only embeds players it knows, with no cookies until play (youtube-nocookie).
 */
export function toVideoEmbed(link: string): string {
  let url: URL;
  try {
    url = new URL(link);
  } catch {
    throw new BadRequestException('This is not a valid link.');
  }
  const host = url.hostname.replace(/^www\.|^m\./, '');
  const id = (v: string | null | undefined, re: RegExp) => (v && re.test(v) ? v : undefined);
  const yt = /^[A-Za-z0-9_-]{11}$/;

  if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    const v = id(url.searchParams.get('v'), yt) ?? id(url.pathname.match(/^\/(?:shorts|embed|live)\/([^/?]+)/)?.[1], yt);
    if (v) return `https://www.youtube-nocookie.com/embed/${v}`;
  }
  if (host === 'youtu.be') {
    const v = id(url.pathname.slice(1), yt);
    if (v) return `https://www.youtube-nocookie.com/embed/${v}`;
  }
  if (host === 'vimeo.com' || host === 'player.vimeo.com') {
    const v = url.pathname.match(/(\d{6,12})/)?.[1];
    if (v) return `https://player.vimeo.com/video/${v}`;
  }
  throw new BadRequestException('Use a YouTube or Vimeo link, or upload the video file.');
}
