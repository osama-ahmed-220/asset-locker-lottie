import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { conversions } from '@asset-locker/db'
import { assetRepository } from '@asset-locker/db/repository'
import { eq } from 'drizzle-orm'
import { publishEvent } from '../broker'
import { db } from '../db'
import { logger } from '../logger'
import { encode } from '../render/ffmpeg'
import { extractFrames } from '../render/frame-extractor'
import { ensureDir, removeDir, storageDir } from '../storage'

const repo = assetRepository(db)

export interface ConversionPayload {
  assetId: string
  format: 'gif' | 'mp4'
}

export async function handleConversionJob({ assetId, format }: ConversionPayload) {
  const asset = await repo.findById(assetId)
  if (!asset) {
    logger.warn({ assetId }, 'asset not found, skipping')
    return
  }

  const [conversion] = await db
    .insert(conversions)
    .values({ assetId, format, status: 'running' })
    .returning()
  if (!conversion) throw new Error('failed to insert conversion record')

  const workDir = storageDir('work', conversion.id)
  const outPath = storageDir('out', `${conversion.id}.${format}`)
  await ensureDir(workDir)
  await mkdir(join(storageDir('out')), { recursive: true })

  try {
    await extractFrames({
      rawJson: asset.rawJson,
      width: asset.width,
      height: asset.height,
      frameRate: asset.frameRate,
      durationSeconds: asset.durationSeconds,
      outDir: workDir,
    })

    await encode({
      framePattern: join(workDir, 'frame-%05d.png'),
      frameRate: asset.frameRate,
      outputPath: outPath,
      format,
    })

    await db
      .update(conversions)
      .set({ status: 'done', outputPath: outPath, updatedAt: new Date() })
      .where(eq(conversions.id, conversion.id))

    await publishEvent(`user.${asset.userId}.asset.converted`, {
      type: 'asset.converted',
      conversionId: conversion.id,
      assetId,
      format,
      outputPath: outPath,
    })

    logger.info({ assetId, format, outPath }, 'conversion done')
  } catch (err) {
    await db
      .update(conversions)
      .set({
        status: 'failed',
        error: err instanceof Error ? err.message : String(err),
        updatedAt: new Date(),
      })
      .where(eq(conversions.id, conversion.id))
    throw err
  } finally {
    await removeDir(workDir).catch(() => undefined)
  }
}
