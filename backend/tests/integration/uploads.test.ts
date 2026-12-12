import request from 'supertest';
import { createApp } from '../../src/app';
import { MAX_IMAGE_BYTES } from '../../src/config/uploads';
import { bearer, createUserWithToken } from '../helpers/auth';
import { disconnectDb, resetDatabase } from '../helpers/db';
import { validEventInput } from '../helpers/factories';
import { jpegImage, notImages, pngImage, pngOfSize, webpImage } from '../helpers/images';

// The storage is replaced by a spy, so these tests are about the endpoint, not the disk
const save = jest.fn();
const app = createApp({ imageStorage: { save } });

let adminToken: string;
let userToken: string;

interface UploadOptions {
  filename?: string;
  contentType?: string;
  field?: string;
  /** null sends no Authorization header. Omit it to act as the admin. */
  token?: string | null;
}

function upload(
  content: Buffer,
  {
    filename = 'poster.png',
    contentType = 'image/png',
    field = 'image',
    token = adminToken,
  }: UploadOptions = {},
) {
  const req = request(app).post('/api/uploads');
  if (token) req.set('Authorization', bearer(token));
  return req.attach(field, content, { filename, contentType });
}

beforeEach(async () => {
  await resetDatabase();
  adminToken = (await createUserWithToken('ADMIN')).token;
  userToken = (await createUserWithToken('USER')).token;
  save.mockReset();
  save.mockResolvedValue({ url: '/uploads/stored-image.png' });
});

afterAll(disconnectDb);

describe('POST /api/uploads - authentication and authorization', () => {
  it('rejects a request without a token with 401', async () => {
    const res = await upload(pngImage(), { token: null });

    expect(res.status).toBe(401);
    expect(save).not.toHaveBeenCalled();
  });

  it('rejects an invalid token with 401', async () => {
    const res = await upload(pngImage(), { token: 'not.a.jwt' });

    expect(res.status).toBe(401);
    expect(save).not.toHaveBeenCalled();
  });

  it('rejects a regular user with 403', async () => {
    const res = await upload(pngImage(), { token: userToken });

    expect(res.status).toBe(403);
    expect(res.body.error).toBeDefined();
    expect(save).not.toHaveBeenCalled();
  });
});

describe('POST /api/uploads - successful upload', () => {
  it.each([
    ['PNG', pngImage(), 'png', 'image/png'],
    ['JPEG', jpegImage(), 'jpg', 'image/jpeg'],
    ['WebP', webpImage(), 'webp', 'image/webp'],
  ])(
    'stores a %s and returns the url the storage gave back',
    async (_label, content, extension, contentType) => {
      const res = await upload(content, { filename: `poster.${extension}`, contentType });

      expect(res.status).toBe(201);
      expect(res.body).toEqual({ url: '/uploads/stored-image.png' });
      expect(save).toHaveBeenCalledTimes(1);
      expect(save).toHaveBeenCalledWith({ buffer: content, extension, contentType });
    },
  );

  it('decides the type from the content, never from the file name or the declared type', async () => {
    await upload(pngImage(), { filename: 'notes.txt', contentType: 'text/plain' }).expect(201);
    await upload(jpegImage(), { filename: 'photo.png', contentType: 'image/png' }).expect(201);

    expect(save.mock.calls.map(([saved]) => [saved.extension, saved.contentType])).toEqual([
      ['png', 'image/png'],
      ['jpg', 'image/jpeg'],
    ]);
  });

  it('ignores other form fields', async () => {
    const res = await upload(pngImage()).field('note', 'hello');

    expect(res.status).toBe(201);
  });

  it('accepts a file of exactly the maximum size', async () => {
    const res = await upload(pngOfSize(MAX_IMAGE_BYTES));

    expect(res.status).toBe(201);
  });

  it('returns a url that can be saved on an event', async () => {
    const uploaded = await upload(pngImage()).expect(201);

    const created = await request(app)
      .post('/api/events')
      .set('Authorization', bearer(adminToken))
      .send(validEventInput({ imageUrl: uploaded.body.url }));

    expect(created.status).toBe(201);
    expect(created.body.imageUrl).toBe(uploaded.body.url);
  });
});

describe('POST /api/uploads - missing or malformed uploads', () => {
  const asAdmin = () => request(app).post('/api/uploads').set('Authorization', bearer(adminToken));

  it('rejects a multipart request without a file with 400', async () => {
    const res = await asAdmin().field('note', 'no file here');

    expect(res.status).toBe(400);
    expect(res.body.error).toBeDefined();
    expect(save).not.toHaveBeenCalled();
  });

  it('rejects a JSON body with 400', async () => {
    const res = await asAdmin().send({ image: 'abc' });

    expect(res.status).toBe(400);
    expect(save).not.toHaveBeenCalled();
  });

  it('rejects a file sent under the wrong field name with 400', async () => {
    const res = await upload(pngImage(), { field: 'file' });

    expect(res.status).toBe(400);
    expect(save).not.toHaveBeenCalled();
  });

  it('rejects several files with 400 and stores none of them', async () => {
    const res = await asAdmin()
      .attach('image', pngImage(), { filename: 'a.png', contentType: 'image/png' })
      .attach('image', pngImage(), { filename: 'b.png', contentType: 'image/png' });

    expect(res.status).toBe(400);
    expect(save).not.toHaveBeenCalled();
  });

  it('rejects an empty file with 400', async () => {
    const res = await upload(Buffer.alloc(0));

    expect(res.status).toBe(400);
    expect(save).not.toHaveBeenCalled();
  });
});

describe('POST /api/uploads - files that are not really images', () => {
  it.each(notImages)(
    'rejects %s with 415 and stores nothing',
    async (_label, content, filename, contentType) => {
      const res = await upload(content, { filename, contentType });

      expect(res.status).toBe(415);
      expect(res.body.error).toBeDefined();
      expect(save).not.toHaveBeenCalled();
    },
  );
});

describe('POST /api/uploads - size limit', () => {
  it('rejects a file one byte over the limit with 413 and stores nothing', async () => {
    const res = await upload(pngOfSize(MAX_IMAGE_BYTES + 1));

    expect(res.status).toBe(413);
    expect(res.body.error).toBeDefined();
    expect(save).not.toHaveBeenCalled();
  });
});

describe('POST /api/uploads - hostile file names', () => {
  it.each([
    ['a path traversal name', '../../evil.png'],
    ['a Windows path traversal name', '..\\..\\evil.png'],
    ['an absolute path', '/etc/passwd'],
    ['a double extension', 'poster.php.png'],
    ['an encoded null byte', 'poster.png%00.php'],
    ['a dotfile', '.htaccess'],
    ['a very long name', `${'a'.repeat(300)}.png`],
  ])('does not let %s influence what is stored', async (_label, filename) => {
    const res = await upload(pngImage(), { filename });

    expect(res.status).toBe(201);
    const saved = save.mock.calls[0][0];
    // The storage only ever receives the bytes, a whitelisted extension and a content type
    expect(Object.keys(saved).sort()).toEqual(['buffer', 'contentType', 'extension']);
    expect(saved.extension).toBe('png');
  });
});

describe('POST /api/uploads - storage failures', () => {
  it('answers 500 without leaking internal details', async () => {
    const consoleError = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    save.mockRejectedValue(new Error('disk exploded at /srv/secret/path'));

    const res = await upload(pngImage());

    expect(res.status).toBe(500);
    expect(JSON.stringify(res.body)).not.toContain('/srv/secret/path');
    consoleError.mockRestore();
  });
});
