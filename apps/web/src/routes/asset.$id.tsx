import { Button } from '@asset-locker/ui'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createFileRoute, redirect, useRouter } from '@tanstack/react-router'
import { toast } from 'sonner'
import { ConversionStatus } from '~/features/asset-detail/conversion-status'
import { JsonViewer } from '~/features/asset-detail/json-viewer'
import { AppShell } from '~/features/shared/app-shell'
import { queryKeys } from '~/lib/query-keys'
import { deleteAssetFn, getAssetFn, getSessionFn, loadAssetFn } from '~/server/functions'

export const Route = createFileRoute('/asset/$id')({
  beforeLoad: async () => {
    const session = await getSessionFn()
    if (!session) throw redirect({ to: '/login' })
    return { userId: session.user.id }
  },
  loader: async ({ params, context }) => {
    const asset = await loadAssetFn({ data: { userId: context.userId, id: params.id } })
    context.queryClient.setQueryData(queryKeys.asset(params.id), asset)
    return asset
  },
  component: AssetDetailPage,
})

function AssetDetailPage() {
  const params = Route.useParams()
  const router = useRouter()
  const queryClient = useQueryClient()

  const { data: asset } = useQuery({
    queryKey: queryKeys.asset(params.id),
    queryFn: () => getAssetFn({ data: params.id }),
  })

  const remove = useMutation({
    mutationFn: () => deleteAssetFn({ data: params.id }),
    onSuccess: async () => {
      toast.success('deleted')
      await queryClient.invalidateQueries({ queryKey: queryKeys.assets() })
      await router.navigate({ to: '/library' })
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'failed'),
  })

  if (!asset) return null

  return (
    <AppShell>
      <div className="mx-auto max-w-5xl space-y-6 px-6 py-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">{asset.name}</h1>
            <p className="mt-1 text-sm text-muted">
              {asset.width}×{asset.height} · {asset.frameRate} fps ·{' '}
              {asset.durationSeconds.toFixed(2)}s · {asset.layerCount} layers ·{' '}
              {(asset.byteSize / 1024).toFixed(1)} KB
            </p>
            <p className="mt-1 font-mono text-xs text-muted break-all">
              sha256: {asset.contentHash}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <ConversionStatus assetId={asset.id} />
            <Button
              variant="danger"
              size="sm"
              disabled={remove.isPending}
              onClick={() => remove.mutate()}
            >
              Delete
            </Button>
          </div>
        </div>
        <JsonViewer value={asset.rawJson} />
      </div>
    </AppShell>
  )
}
