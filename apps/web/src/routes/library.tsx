import { useInfiniteQuery } from '@tanstack/react-query'
import { createFileRoute, redirect } from '@tanstack/react-router'
import { useMemo, useState } from 'react'
import { AssetGrid } from '~/features/library/asset-grid'
import { SearchBar } from '~/features/library/search-bar'
import { AppShell } from '~/features/shared/app-shell'
import { UploadDropzone } from '~/features/upload/upload-dropzone'
import { queryKeys } from '~/lib/query-keys'
import { getSessionFn, listAssetsFn, loadLibraryFn } from '~/server/functions'

export const Route = createFileRoute('/library')({
  beforeLoad: async () => {
    const session = await getSessionFn()
    if (!session) throw redirect({ to: '/login' })
    return { userId: session.user.id }
  },
  loader: async ({ context }) => {
    const initial = await loadLibraryFn({ data: { userId: context.userId } })
    context.queryClient.setQueryData(queryKeys.assetsList(24, null), {
      pages: [initial],
      pageParams: [null],
    })
    return initial
  },
  component: LibraryPage,
})

function LibraryPage() {
  const [query, setQuery] = useState('')
  const { data, fetchNextPage, hasNextPage } = useInfiniteQuery({
    queryKey: queryKeys.assetsList(24, null),
    queryFn: ({ pageParam }) => listAssetsFn({ data: { limit: 24, cursor: pageParam } }),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.nextCursor,
  })

  const items = useMemo(() => data?.pages.flatMap((p) => p.items) ?? [], [data])

  return (
    <AppShell>
      <div className="mx-auto max-w-6xl space-y-6 px-6 py-8">
        <div className="space-y-4">
          <h1 className="text-2xl font-semibold tracking-tight">Library</h1>
          <UploadDropzone />
        </div>
        <div className="flex items-center justify-between gap-4">
          <SearchBar value={query} onChange={setQuery} />
          <p className="text-xs text-muted">{items.length} loaded</p>
        </div>
        <AssetGrid
          items={items}
          query={query}
          hasMore={hasNextPage}
          onLoadMore={() => fetchNextPage()}
        />
      </div>
    </AppShell>
  )
}
