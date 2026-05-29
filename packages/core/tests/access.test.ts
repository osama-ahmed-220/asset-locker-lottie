import { describe, expect, it } from 'vitest'
import { canDeleteAsset, canUploadAsset, canViewAsset } from '../src/access'

describe('access', () => {
  it('owner can view own asset', () => {
    expect(canViewAsset({ userId: 'a' }, 'a')).toBe(true)
  })

  it('non-owner cannot view', () => {
    expect(canViewAsset({ userId: 'a' }, 'b')).toBe(false)
  })

  it('owner can delete own asset', () => {
    expect(canDeleteAsset({ userId: 'a' }, 'a')).toBe(true)
  })

  it('non-owner cannot delete', () => {
    expect(canDeleteAsset({ userId: 'a' }, 'b')).toBe(false)
  })

  it('uploading requires a user', () => {
    expect(canUploadAsset('a')).toBe(true)
    expect(canUploadAsset(null)).toBe(false)
  })
})
