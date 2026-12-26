import MechanicalCog from './MechanicalCog'

/** The full cog, alone and sized by its container. */
export default function CogEmblem() {
  return (
    <svg viewBox="-180 -180 360 360" width="100%" height="100%">
      <MechanicalCog teeth={24} outer={170} inner={148} />
    </svg>
  )
}
