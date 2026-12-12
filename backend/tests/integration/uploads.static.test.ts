import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import request from 'supertest';
import { createApp } from '../../src/app';
import { LocalDiskStorage } from '../../src/modules/uploads/storage/localDiskStorage';
import { bearer, createUserWithToken } from '../helpers/auth';
import { disconnectDb, resetDatabase } from '../helpers/db';
import { pngImage } from '../helpers/images';

/** Collects a response body as raw bytes, so image content can be compared exactly. */
const asBinary = (res: request.Response, callback: (error: Error | null, body: Buffer) => void) => {
  const chunks: Buffer[] = [];
  res.on('data', (chunk: Buffer) => chunks.push(chunk));
  res.on('end', () => callback(null, Buffer.concat(chunks)));
};

let root: string;
let uploadsDir: string;
let app: ReturnType<typeof createApp>;
let adminToken: string;

beforeEach(async () => {
  await resetDatabase();
  adminToken = (await createUserWithToken('ADMIN')).token;

  root = await fs.mkdtemp(path.join(os.tmpdir(), 'eventora-static-'));
  uploadsDir = path.join(root, 'uploads');
  await fs.mkdir(uploadsDir);
  await fs.writeFile(path.join(root, 'secret.txt'), 'TOP-SECRET'); // outside the uploads folder
  await fs.writeFile(path.join(root, 'secret.png'), 'TOP-SECRET'); // canary with allowed extension
  await fs.writeFile(path.join(uploadsDir, '.hidden'), 'HIDDEN-SECRET');
  app = createApp({ imageStorage: new LocalDiskStorage(uploadsDir), uploadsDir });
});

afterEach(() => fs.rm(root, { recursive: true, force: true }));

afterAll(disconnectDb);

describe('uploading and serving an image end to end', () => {
  it('serves what was uploaded at the returned url, with safe headers', async () => {
    const image = pngImage(200);
    const uploaded = await request(app)
      .post('/api/uploads')
      .set('Authorization', bearer(adminToken))
      .attach('image', image, { filename: 'poster.png', contentType: 'image/png' })
      .expect(201);

    const res = await request(app).get(uploaded.body.url).buffer(true).parse(asBinary);

    expect(uploaded.body.url).toMatch(/^\/uploads\/[a-f0-9-]{32,36}\.png$/);
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/^image\/png/);
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect((res.body as Buffer).equals(image)).toBe(true);
  });
});

describe('GET /uploads - what is never served', () => {
  it('answers 404 for a file that does not exist', async () => {
    const res = await request(app).get('/uploads/missing.png');

    expect(res.status).toBe(404);
  });

  it.each(['/uploads/', '/uploads'])('does not list the folder at %s', async (url) => {
    const res = await request(app).get(url);

    expect(res.status).toBe(404);
  });

  it('does not serve dotfiles', async () => {
    const res = await request(app).get('/uploads/.hidden');

    expect(res.status).toBe(404);
    expect(res.text ?? '').not.toContain('HIDDEN-SECRET');
  });

  it.each(['evil.html', 'evil.svg', 'evil.js', 'notes.txt'])(
    'does not serve %s even if it ends up in the folder',
    async (name) => {
      await fs.writeFile(path.join(uploadsDir, name), '<script>alert(1)</script>');

      const res = await request(app).get(`/uploads/${name}`);

      expect(res.status).toBe(404);
    },
  );

  it.each([
    '/uploads/..%2fsecret.txt',
    '/uploads/%2e%2e%2fsecret.txt',
    '/uploads/..%5csecret.txt',
    '/uploads/%2e%2e/secret.txt',
    '/uploads/....//secret.txt',
    '/uploads/sub/..%2f..%2fsecret.txt',
    '/uploads/..%2fsecret.png',
    '/uploads/%2e%2e%2fsecret.png',
  ])('does not let %s escape the folder', async (url) => {
    const res = await request(app).get(url);

    expect([400, 403, 404]).toContain(res.status);
    expect(res.text ?? '').not.toContain('TOP-SECRET');
  });
});
