import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { toast } from 'sonner'
import { parseFile } from '~/lib/parser-bridge'
import { queryKeys } from '~/lib/query-keys'
import { createAssetFn } from '~/server/functions'

interface UploadInput {
  file: File
}

export function useUpload() {
  const queryClient = useQueryClient()
  const [progress, setProgress] = useState<{ stage: string; pct: number } | null>(null)

  const mutation = useMutation({
    mutationFn: async ({ file }: UploadInput) => {
      setProgress({ stage: 'parsing', pct: 25 })
      const parsed = await parseFile(file)
      const thumbnail = parsed.thumbnail
        ? new Uint8Array(await parsed.thumbnail.arrayBuffer())
        : null
      setProgress({ stage: 'uploading', pct: 70 })
      const asset = await createAssetFn({
        data: {
          name: file.name,
          fileFormat: file.name.endsWith('.lottie') ? 'lottie' : 'json',
          width: parsed.metadata.width,
          height: parsed.metadata.height,
          frameRate: parsed.metadata.frame_rate,
          durationSeconds: parsed.metadata.duration_seconds,
          layerCount: parsed.metadata.layer_count,
          byteSize: parsed.metadata.byte_size,
          contentHash: parsed.metadata.content_hash,
          rawJson: parsed.rawJson,
          thumbnail,
        },
      })
      setProgress({ stage: 'done', pct: 100 })
      return asset
    },
    onMutate: async ({ file }) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.assets() })
      return { name: file.name }
    },
    onSuccess: () => {
      toast.success('uploaded')
      queryClient.invalidateQueries({ queryKey: queryKeys.assets() })
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'upload failed')
    },
    onSettled: () => {
      setTimeout(() => setProgress(null), 500)
    },
  })

  return { upload: mutation.mutate, isPending: mutation.isPending, progress }
}
