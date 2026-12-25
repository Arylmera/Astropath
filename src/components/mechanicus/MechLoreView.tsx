import type { ReactNode } from 'react'
import { formatFileId } from '@/lib/lexicon'
import ArchiveLoreView, { type ManifestField } from '@/components/shared/ArchiveLoreView'
import CogEmblem from './CogEmblem'

interface Props {
  id: string
  title: string
  epithet: string
  kicker: ReactNode
  manifest: ManifestField[]
  onBack: () => void
  backLabel: string
  image?: string
}

export default function MechLoreView({ id, ...rest }: Props) {
  return (
    <ArchiveLoreView
      datasetKey="admech"
      archiveLabel="Adeptus Mechanicus"
      classification="Classified · Ferrum"
      numeral={<CogEmblem />}
      numeralClass="forge-roman"
      id={id}
      filename={`FILE-${formatFileId(id)}`}
      {...rest}
    />
  )
}
