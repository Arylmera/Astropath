import CogEmblem from './CogEmblem'

export default function MechPortrait({ image }: { image?: string }) {
  return image ? <img src={image} alt="" decoding="async" /> : <CogEmblem />
}
