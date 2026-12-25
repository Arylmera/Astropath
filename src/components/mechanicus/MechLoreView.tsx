import type { ReactNode } from 'react'
import { formatFileId } from '@/lib/lexicon'
import { createArchiveView } from '@/components/shared/createArchiveView'
import type { ManifestField } from '@/components/shared/ArchiveLoreView'
import CogEmblem from './CogEmblem'

const PresetView = createArchiveView({
  datasetKey: 'admech',
  archiveLabel: 'Adeptus Mechanicus',
  numeral: <CogEmblem />,
  numeralClass: 'forge-roman',
  classification: 'Classified · Ferrum',
})

interface Props {
  id: string
  title: string
  epithet?: string
  kicker: ReactNode
  classification?: string
  manifest?: ManifestField[]
  onBack: () => void
  backLabel?: string
  image?: string
}

export default function MechLoreView({ id, manifest = [], ...rest }: Props) {
  return (
    <PresetView
      id={id}
      filename={`FILE-${formatFileId(id)}`}
      manifest={manifest}
      {...rest}
    />
  )
}
