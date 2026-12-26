import RemoteImage from '@/components/shared/RemoteImage'
import CogEmblem from './CogEmblem'

export default function MechPortrait({ image }: { image?: string }) {
  return image ? <RemoteImage src={image} alt="" decoding="async" fallback={<CogEmblem />} /> : <CogEmblem />
}
