import { Button } from '@asset-locker/ui'
import { useMutation } from '@tanstack/react-query'
import { toast } from 'sonner'
import { requestConversionFn } from '~/server/functions'

interface Props {
  assetId: string
}

export function ConversionStatus({ assetId }: Props) {
  const mutation = useMutation({
    mutationFn: (format: 'gif' | 'mp4') => requestConversionFn({ data: { assetId, format } }),
    onSuccess: (_, format) => toast.success(`${format.toUpperCase()} queued`),
    onError: (err) => toast.error(err instanceof Error ? err.message : 'failed'),
  })

  return (
    <div className="flex items-center gap-2">
      <Button
        variant="outline"
        size="sm"
        onClick={() => mutation.mutate('gif')}
        disabled={mutation.isPending}
      >
        Render GIF
      </Button>
      <Button
        variant="outline"
        size="sm"
        onClick={() => mutation.mutate('mp4')}
        disabled={mutation.isPending}
      >
        Render MP4
      </Button>
    </div>
  )
}
