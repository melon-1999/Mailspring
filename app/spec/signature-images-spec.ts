import fs from 'fs';
import os from 'os';
import path from 'path';
import { pathToFileURL } from 'url';
import { Message } from '../src/flux/models/message';
import { File } from '../src/flux/models/file';
import AttachmentStore from '../src/flux/stores/attachment-store';
import {
  deleteDroppedSignatureImages,
  embedSignatureImages,
  isSignatureImageURL,
  restoreSignatureImageURLs,
  saveSignatureImage,
} from '../src/signature-images';
import SanitizeTransformer from '../src/services/sanitize-transformer';

describe('signature-images', function () {
  let configDir: string;

  beforeEach(function () {
    configDir = fs.mkdtempSync(path.join(os.tmpdir(), 'signature-images-spec-'));
    spyOn(AppEnv, 'getConfigDirPath').andReturn(configDir);
    spyOn(AttachmentStore, 'createFileForDraftFromBytes').andCallFake(
      async (filename: string, bytes: Buffer) =>
        new File({ id: 'f1', filename, size: bytes.length })
    );
  });

  afterEach(function () {
    fs.rmSync(configDir, { recursive: true, force: true });
  });

  it('attaches a stored picture inline and points the image at it', async function () {
    const url = await saveSignatureImage('sig-a.png', Buffer.from('png-bytes'));
    const existing = new File({ id: 'f0', filename: 'report.pdf' });
    const draft = new Message({
      body: `<p>Hi</p><signature id="a"><img src="${url}?t=1&amp;msw=80&amp;msh=80" width="80"></signature>`,
      files: [existing],
    });

    const result = await embedSignatureImages(draft);

    expect(result.files.length).toBe(2);
    expect(result.files[0]).toBe(existing);
    const added = result.files[1];
    expect(added.filename).toBe('sig-a.png');
    expect(added.contentId).toBeTruthy();
    expect(result.body).toContain(`src="cid:${added.contentId}"`);
    expect(result.body).not.toContain('file:');
  });

  it('attaches a picture once when the body shows it twice', async function () {
    const url = await saveSignatureImage('sig-a.png', Buffer.from('png-bytes'));
    const draft = new Message({ body: `<img src="${url}"><img src="${url}">`, files: [] });

    const result = await embedSignatureImages(draft);

    expect(result.files.length).toBe(1);
    expect(result.body.split(`cid:${result.files[0].contentId}`).length).toBe(3);
  });

  it('leaves files outside the signature pictures folder alone', async function () {
    const secret = path.join(configDir, 'config.json');
    fs.writeFileSync(secret, '{}');
    const secretURL = pathToFileURL(secret).href;
    const draft = new Message({ body: `<img src="${secretURL}">`, files: [] });

    expect(isSignatureImageURL(secretURL)).toBe(false);
    expect(await embedSignatureImages(draft)).toBe(null);
    expect(AttachmentStore.createFileForDraftFromBytes).not.toHaveBeenCalled();
  });

  it('returns null for a body without local pictures', async function () {
    const draft = new Message({ body: '<img src="https://example.com/a.png">', files: [] });
    expect(await embedSignatureImages(draft)).toBe(null);
  });

  it('survives sanitizing only when the caller allows signature pictures', async function () {
    const url = await saveSignatureImage('photo.png', Buffer.from('png'));
    const html = `<img src="${url}"><img src="file:///etc/passwd">`;

    expect(SanitizeTransformer.runSync(html)).not.toContain('file:');

    const kept = SanitizeTransformer.runSync(html, { keepImageURL: isSignatureImageURL });
    expect(kept).toContain(url);
    expect(kept).not.toContain('/etc/passwd');

    expect(SanitizeTransformer.runSync(html)).not.toContain('file:');
  });

  it('points an embedded picture back at its stored file', async function () {
    const url = await saveSignatureImage('sig-a.png', Buffer.from('png-bytes'));
    const draft = new Message({ body: `<signature><img src="${url}"></signature>`, files: [] });
    const sent = (await embedSignatureImages(draft)).body;

    const restored = restoreSignatureImageURLs(sent);

    expect(restored).toContain(`src="${url}"`);
    expect(restored).not.toContain('cid:');
    expect(restored).not.toContain('data-signature-image');

    const resent = await embedSignatureImages(new Message({ body: restored, files: [] }));
    expect(resent.body).toContain('src="cid:');
  });

  it('leaves an embedded picture alone once its stored file is gone', async function () {
    const url = await saveSignatureImage('sig-a.png', Buffer.from('png-bytes'));
    const draft = new Message({ body: `<img src="${url}">`, files: [] });
    const sent = (await embedSignatureImages(draft)).body;
    fs.unlinkSync(path.join(configDir, 'signature-images', 'sig-a.png'));

    expect(restoreSignatureImageURLs(sent)).toContain('src="cid:');
  });

  it('deletes a stored picture no signature shows any more', async function () {
    const dropped = await saveSignatureImage('old.png', Buffer.from('a'));
    const shared = await saveSignatureImage('shared.png', Buffer.from('b'));
    const outside = path.join(configDir, 'config.json');
    fs.writeFileSync(outside, '{}');
    const before = `<img src="${dropped}?t=1"><img src="${shared}?t=1"><img src="${
      pathToFileURL(outside).href
    }">`;

    deleteDroppedSignatureImages(before, `<img src="${shared}?t=2">`);
    await new Promise((resolve) => setImmediate(resolve));
    await new Promise((resolve) => setImmediate(resolve));

    const dir = path.join(configDir, 'signature-images');
    expect(fs.existsSync(path.join(dir, 'old.png'))).toBe(false);
    expect(fs.existsSync(path.join(dir, 'shared.png'))).toBe(true);
    expect(fs.existsSync(outside)).toBe(true);
  });
});
