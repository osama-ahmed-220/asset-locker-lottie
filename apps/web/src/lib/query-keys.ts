export const queryKeys = {
  assets: () => ['assets'] as const,
  assetsList: (limit?: number, cursor?: string | null) =>
    ['assets', 'list', { limit, cursor }] as const,
  asset: (id: string) => ['assets', id] as const,
  session: () => ['session'] as const,
}
