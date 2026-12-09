import fs from 'fs';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
import { File } from './flux/models/file';
import { Message } from './flux/models/message';
import * as Utils from './flux/models/utils';
import AttachmentStore from './flux/stores/attachment-store';

/**
 * Signature pictures kept on this computer. A signature points at one with a `file:` URL,
 * which only this computer can load, so a draft gets the picture as an inline attachment
 * when it is sent.
 */

function signatureImagesDir() {
  return path.join(AppEnv.getConfigDirPath(), 'signature-images');
}

/** Stores a picture and returns the `file:` URL a signature's `<img>` can use. */
export async function saveSignatureImage(filename: string, bytes: Buffer): Promise<string> {
  const target = path.join(signatureImagesDir(), path.basename(filename));
  await fs.promises.mkdir(signatureImagesDir(), { recursive: true });
  await fs.promises.writeFile(target, bytes);
  return pathToFileURL(target).href;
}

export function isSignatureImageURL(url: string) {
  return localPathForImageURL(url) !== null;
}

/**
 * The file behind a URL, only if it lies in the signature pictures folder. Quoted mail can
 * hold any `file:` URL, and attaching what it names would send the user's files away.
 */
function localPathForImageURL(url: string): string | null {
  if (!url || !url.startsWith('file:')) return null;
  let filePath: string;
  try {
    filePath = fileURLToPath(url.split('?')[0]);
  } catch (err) {
    return null;
  }
  return path.dirname(path.resolve(filePath)) === signatureImagesDir() ? filePath : null;
}

/**
 * The draft's body and files with each locally stored signature picture attached inline and
 * its `<img>` pointing at the attachment, or null when the body has none.
 */
export async function embedSignatureImages(
  draft: Message
): Promise<{ body: string; files: File[] } | null> {
  if (draft.plaintext || !draft.body.includes('file:')) return null;

  const root = document.implementation.createHTMLDocument('').createElement('root');
  root.innerHTML = draft.body;

  const added: File[] = [];
  const contentIdByPath = new Map<string, string>();
  for (const img of Array.from(root.querySelectorAll('img'))) {
    const filePath = localPathForImageURL(img.getAttribute('src'));
    if (!filePath) continue;

    if (!contentIdByPath.has(filePath)) {
      let bytes: Buffer;
      try {
        bytes = await fs.promises.readFile(filePath);
      } catch (err) {
        continue; // the picture was deleted; the mail goes out without it
      }
      const file = await AttachmentStore.createFileForDraftFromBytes(
        path.basename(filePath),
        bytes
      );
      file.contentId = Utils.generateContentId();
      added.push(file);
      contentIdByPath.set(filePath, file.contentId);
    }
    img.setAttribute('src', `cid:${contentIdByPath.get(filePath)}`);
  }

  if (added.length === 0) return null;
  return { body: root.innerHTML, files: [...draft.files, ...added] };
}
