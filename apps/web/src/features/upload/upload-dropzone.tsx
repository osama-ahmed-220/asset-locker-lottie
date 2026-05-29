import { Card, Spinner } from '@asset-locker/ui'
import { useCallback, useRef, useState } from 'react'
import { useUpload } from './use-upload'

const ACCEPT = '.json,.lottie,application/json,application/zip'

export function UploadDropzone() {
  const { upload, isPending, progress } = useUpload()
  const [over, setOver] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const onFiles = useCallback(
    (files: FileList | null) => {
      if (!files) return
      for (const file of Array.from(files)) {
        upload({ file })
      }
    },
    [upload],
  )

  return (
    <Card
      className={[
        'flex flex-col items-center justify-center gap-2 border-dashed p-8 text-center transition cursor-pointer',
        over ? 'border-accent bg-muted/10' : '',
      ].join(' ')}
      onDragOver={(e) => {
        e.preventDefault()
        setOver(true)
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault()
        setOver(false)
        onFiles(e.dataTransfer.files)
      }}
      onClick={() => inputRef.current?.click()}
    >
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT}
        multiple
        hidden
        onChange={(e) => {
          onFiles(e.target.files)
          e.target.value = ''
        }}
      />
      {isPending ? (
        <>
          <Spinner />
          <p className="text-sm text-muted">{progress?.stage ?? 'working'}…</p>
        </>
      ) : (
        <>
          <p className="text-sm font-medium">Drop .json or .lottie here, or click to select</p>
          <p className="text-xs text-muted">Parsed in a Rust/WASM worker, off the main thread</p>
        </>
      )}
    </Card>
  )
}
