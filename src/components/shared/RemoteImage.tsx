import { useState, type ComponentProps, type ReactNode } from 'react'

type Props = ComponentProps<'img'> & { src: string; fallback: ReactNode }

/** An image from another host, with something to show when that host refuses it. */
export default function RemoteImage({ src, fallback, ...img }: Props) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  return failedSrc === src ? fallback : <img {...img} src={src} onError={() => setFailedSrc(src)} />
}
