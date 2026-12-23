import { describe, it, expect, vi, beforeEach } from 'vitest'

const mockFetch = vi.fn()
vi.stubGlobal('fetch', mockFetch)

// Set env vars before importing the module
vi.stubEnv('VITE_CLOUDINARY_CLOUD_NAME', 'my-cloud')
vi.stubEnv('VITE_CLOUDINARY_UPLOAD_PRESET', 'my-preset')

const { uploadImage } = await import('../../utils/cloudinary')

const makeFile = (type = 'image/jpeg') => new File(['data'], 'photo.jpg', { type })

beforeEach(() => vi.clearAllMocks())

describe('uploadImage', () => {
  it('rejects invalid file types', async () => {
    await expect(uploadImage(makeFile('application/pdf'))).rejects.toThrow('Invalid file type')
  })

  it('accepts all allowed image types', async () => {
    const okResponse = { ok: true, json: vi.fn().mockResolvedValue({ secure_url: 'https://res.cloudinary.com/my-cloud/image/upload/v1/id', public_id: 'id' }) }
    mockFetch.mockResolvedValue(okResponse)

    for (const type of ['image/jpeg', 'image/png', 'image/webp', 'image/gif']) {
      await expect(uploadImage(makeFile(type))).resolves.toMatchObject({ url: expect.stringContaining('my-cloud'), publicId: 'id' })
    }
  })

  it('throws when upload response is not ok', async () => {
    mockFetch.mockResolvedValue({ ok: false })
    await expect(uploadImage(makeFile())).rejects.toThrow('Image upload failed')
  })

  it('returns transformed URL with quality and maxWidth', async () => {
    mockFetch.mockResolvedValue({ ok: true, json: vi.fn().mockResolvedValue({ secure_url: 'https://x', public_id: 'folder/img' }) })
    const { url } = await uploadImage(makeFile(), { quality: 'auto', maxWidth: 400 })
    expect(url).toContain('q_auto:auto,f_auto,w_400/folder/img')
  })

  it('calls the correct Cloudinary endpoint', async () => {
    mockFetch.mockResolvedValue({ ok: true, json: vi.fn().mockResolvedValue({ secure_url: 'https://x', public_id: 'id' }) })
    await uploadImage(makeFile())
    expect(mockFetch).toHaveBeenCalledWith(
      'https://api.cloudinary.com/v1_1/my-cloud/image/upload',
      expect.objectContaining({ method: 'POST' })
    )
  })
})
