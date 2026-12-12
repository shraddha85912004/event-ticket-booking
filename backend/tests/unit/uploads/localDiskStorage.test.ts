import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { LocalDiskStorage } from '../../../src/modules/uploads/storage/localDiskStorage';
import { jpegImage, pngImage, webpImage } from '../../helpers/images';

describe('LocalDiskStorage', () => {
  let root: string;
  let directory: string;
  let storage: LocalDiskStorage;

  const png = () => ({ buffer: pngImage(), extension: 'png' as const, contentType: 'image/png' });

  beforeEach(async () => {
    root = await fs.mkdtemp(path.join(os.tmpdir(), 'eventora-local-'));
    directory = path.join(root, 'uploads'); // deliberately not created yet
    storage = new LocalDiskStorage(directory);
  });

  afterEach(() => fs.rm(root, { recursive: true, force: true }));

  it('creates the folder if needed, stores the bytes under a generated name and returns its /uploads/ url', async () => {
    const { url } = await storage.save(png());

    expect(url).toMatch(/^\/uploads\/[a-f0-9-]{32,36}\.png$/);
    const stored = await fs.readFile(path.join(directory, path.basename(url)));
    expect(stored.equals(pngImage())).toBe(true);
  });

  it.each([
    ['jpg', jpegImage(), 'image/jpeg'],
    ['webp', webpImage(), 'image/webp'],
  ] as const)('uses the %s extension it is given', async (extension, buffer, contentType) => {
    const { url } = await storage.save({ buffer, extension, contentType });

    expect(url.endsWith(`.${extension}`)).toBe(true);
  });

  it('never reuses a name, even for identical content', async () => {
    const first = await storage.save(png());
    const second = await storage.save(png());

    expect(first.url).not.toBe(second.url);
    expect(await fs.readdir(directory)).toHaveLength(2);
  });

  it('gives every concurrent save its own file', async () => {
    const results = await Promise.all(Array.from({ length: 10 }, () => storage.save(png())));

    expect(new Set(results.map((result) => result.url)).size).toBe(10);
    expect(await fs.readdir(directory)).toHaveLength(10);
  });

  it('writes only inside its own folder', async () => {
    await storage.save(png());

    expect(await fs.readdir(root)).toEqual(['uploads']);
    expect(await fs.readdir(directory)).toHaveLength(1);
  });

  it.each(['php', '../evil', 'png/../../evil', '', 'PNG', 'png '])(
    'rejects the unsafe extension "%s" before touching the disk',
    async (extension) => {
      await expect(storage.save({ ...png(), extension: extension as never })).rejects.toThrow();

      expect(await fs.readdir(root)).toEqual([]);
    },
  );
});
