import { uploadImage } from '../../api/uploads';
import { mockApiResponse } from '../helpers/mockAdapter';

const file = new File(['png-bytes'], 'poster.png', { type: 'image/png' });

describe('uploadImage', () => {
  it('POSTs the file as multipart form data in the "image" field and returns the url', async () => {
    const { requests } = mockApiResponse(201, { url: '/uploads/abc.png' });

    await expect(uploadImage(file)).resolves.toBe('/uploads/abc.png');

    expect(requests[0].method).toBe('post');
    expect(requests[0].url).toBe('/uploads');
    const body = requests[0].data as FormData;
    expect(body).toBeInstanceOf(FormData);
    expect([...body.keys()]).toEqual(['image']);
    expect((body.get('image') as File).name).toBe('poster.png');
  });

  it('rejects when the server refuses the file', async () => {
    mockApiResponse(415, { error: 'Only PNG, JPEG and WebP images are accepted' });

    await expect(uploadImage(file)).rejects.toMatchObject({ response: { status: 415 } });
  });
});
