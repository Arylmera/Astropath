import { useEffect, useRef, useState } from 'react'
import { THEMES, VIEWS, type Nav, type Theme, type View } from '@/data/types'
import DATA from '@/data/astropath'
import Chrome from '@/components/shared/Chrome'
import Tweaks from '@/components/shared/Tweaks'
import ChapterLoreView from '@/components/primarchs/ChapterLoreView'
import LegionLoreView from '@/components/primarchs/LegionLoreView'
import LegionView from '@/components/primarchs/LegionView'
import LoreView from '@/components/primarchs/LoreView'
import PrimarchLexicon from '@/components/primarchs/PrimarchLexicon'
import ForgeLexicon from '@/components/mechanicus/ForgeLexicon'
import ForgeLoreView from '@/components/mechanicus/ForgeLoreView'
import MechEntryLexicon from '@/components/mechanicus/MechEntryLexicon'
import MechEntryLoreView from '@/components/mechanicus/MechEntryLoreView'
import OrderLexicon from '@/components/adeptaSororitas/OrderLexicon'
import SororitasRecordView from '@/components/adeptaSororitas/SororitasRecordView'
import PrimarchsScreen from '@/screens/PrimarchsScreen'
import AdeptusMechanicusScreen from '@/screens/AdeptusMechanicusScreen'
import { TABS, type Tab as MechTab } from '@/screens/mechTabs'
import AdeptaSororitasScreen from '@/screens/AdeptaSororitasScreen'
import { sororitasEntries } from '@/data/sororitasEntries'
import { withoutArticle } from '@/lib/lexicon'
import { readStored, writeStored } from '@/lib/storage'

const NAV_KEY      = 'astropath.nav'
const THEME_KEY    = 'astropath.theme'
const MECH_TAB_KEY = 'astropath.mechTab'

const HOME: Nav = { view: 'galaxy', id: null }

/** Where the visitor left the app; home when that is missing or not a known view. */
function loadNav(): Nav {
  try {
    const nav: Nav | null = JSON.parse(readStored(NAV_KEY) ?? 'null')
    return nav && VIEWS.includes(nav.view) ? nav : HOME
  } catch {
    return HOME
  }
}

function loadTheme(): Theme {
  const stored = readStored(THEME_KEY)
  return THEMES.find(theme => theme === stored) ?? 'void'
}

function loadMechTab(): MechTab {
  const stored = readStored(MECH_TAB_KEY)
  return TABS.find(tab => tab === stored) ?? 'Forge Worlds'
}

function archiveOf(view: View): string {
  if (view === 'mechanicus' || view === 'forge' || view === 'forge-lore' || view === 'mech-entry' || view === 'mech-lore') return 'mechanicus'
  if (view === 'sororitas'  || view === 'order' || view === 'order-lore') return 'sororitas'
  return 'primarchs'
}

const NOT_FOUND = <div className="view"><p>Not found.</p></div>

function findById<T extends { id: string }>(records: T[], id: string | null): T | null {
  return records.find(record => record.id === id) ?? null
}

const MECH_ENTRIES = Object.values(DATA.mechCategories).flat()

export default function App() {
  const [nav,     setNav]     = useState<Nav>(loadNav)
  const [theme,   setTheme]   = useState<Theme>(loadTheme)
  const [mechTab, setMechTab] = useState<MechTab>(loadMechTab)

  useEffect(() => {
    writeStored(MECH_TAB_KEY, mechTab)
  }, [mechTab])

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    writeStored(THEME_KEY, theme)
  }, [theme])

  useEffect(() => {
    writeStored(NAV_KEY, JSON.stringify(nav))
    window.scrollTo(0, 0)
  }, [nav])

  // The element that opened a page goes away with the old one, and the focus with it.
  const main = useRef<HTMLElement>(null)
  const shownNav = useRef(nav)
  useEffect(() => {
    if (shownNav.current === nav) return
    shownNav.current = nav
    main.current?.focus({ preventScroll: true })
  }, [nav])

  const go = (view: View, id: string | null = null) => setNav({ view, id })

  const primarch       = findById(DATA.primarchs, nav.id)
  const legion         = findById(DATA.legions, nav.id)
  const chapter        = findById(DATA.chapters, nav.id)
  const forge          = findById(DATA.mechanicus, nav.id)
  const mechEntry      = findById(MECH_ENTRIES, nav.id)
  const order          = findById(DATA.sororitas, nav.id)
  const sororitasEntry = findById(sororitasEntries, nav.id)

  const currentLabel: string | null = (() => {
    if (nav.view === 'primarch' || nav.view === 'lore') return primarch?.name ?? null
    if (nav.view === 'legion' || nav.view === 'legion-lore') return legion?.name ?? null
    if (nav.view === 'chapter-lore') return chapter?.name ?? null
    if (nav.view === 'forge' || nav.view === 'forge-lore') return forge?.name ?? null
    if (nav.view === 'mech-entry' || nav.view === 'mech-lore') return mechEntry?.title ?? null
    if (nav.view === 'order' || nav.view === 'order-lore') return order?.name ?? sororitasEntry?.title ?? null
    return null
  })()

  const openMechRecord = (id: string) => {
    go(findById(MECH_ENTRIES, id) ? 'mech-entry' : 'forge', id)
  }

  const renderView = () => {
    switch (nav.view) {
      case 'galaxy':
        return (
          <PrimarchsScreen
            primarchs={DATA.primarchs}
            chapters={DATA.chapters}
            onOpen={id => go('primarch', id)}
            onOpenChapter={id => go('chapter-lore', id)}
          />
        )

      case 'primarch':
        if (!primarch) return NOT_FOUND
        return (
          <PrimarchLexicon
            primarch={primarch}
            legion={findById(DATA.legions, primarch.legionId)}
            onBack={() => go('galaxy')}
            onOpenRecord={() => go('lore', primarch.id)}
            onOpenLegion={id => go('legion', id)}
          />
        )

      case 'lore':
        if (!primarch) return NOT_FOUND
        return <LoreView primarch={primarch} onBack={() => go('primarch', primarch.id)} />

      case 'legion':
        if (!legion) return NOT_FOUND
        return (
          <LegionView
            legion={legion}
            primarch={findById(DATA.primarchs, legion.primarchId)}
            onOpenPrimarch={id => go('primarch', id)}
            onOpenRecord={() => go('legion-lore', legion.id)}
            onBack={() => go('galaxy')}
          />
        )

      case 'legion-lore':
        if (!legion) return NOT_FOUND
        return <LegionLoreView legion={legion} onBack={() => go('legion', legion.id)} />

      case 'chapter-lore':
        if (!chapter) return NOT_FOUND
        return <ChapterLoreView chapter={chapter} onBack={() => go('galaxy')} />

      case 'mechanicus':
        return (
          <AdeptusMechanicusScreen
            forges={DATA.mechanicus}
            entries={DATA.mechCategories}
            tab={mechTab}
            onTabChange={setMechTab}
            onOpen={openMechRecord}
          />
        )

      case 'forge':
        if (!forge) return NOT_FOUND
        return (
          <ForgeLexicon
            forge={forge}
            onBack={() => go('mechanicus')}
            onOpenRecord={() => go('forge-lore', forge.id)}
          />
        )

      case 'forge-lore':
        if (!forge) return NOT_FOUND
        return <ForgeLoreView forge={forge} onBack={() => go('forge', forge.id)} />

      case 'mech-entry':
        if (!mechEntry) return NOT_FOUND
        return (
          <MechEntryLexicon
            entry={mechEntry}
            onBack={() => go('mechanicus')}
            onOpenRecord={() => go('mech-lore', mechEntry.id)}
          />
        )

      case 'mech-lore':
        if (!mechEntry) return NOT_FOUND
        return <MechEntryLoreView entry={mechEntry} onBack={() => go('mech-entry', mechEntry.id)} />

      case 'sororitas':
        return <AdeptaSororitasScreen entries={sororitasEntries} onOpen={id => go('order', id)} />

      case 'order':
        if (order) {
          return (
            <OrderLexicon
              order={order}
              onBack={() => go('sororitas')}
              onOpenRecord={sororitasEntry ? () => go('order-lore', order.id) : undefined}
            />
          )
        }
        if (!sororitasEntry) return NOT_FOUND
        return <SororitasRecordView entry={sororitasEntry} onBack={() => go('sororitas')} />

      case 'order-lore':
        if (!sororitasEntry) return NOT_FOUND
        return (
          <SororitasRecordView
            entry={sororitasEntry}
            onBack={() => go(order ? 'order' : 'sororitas', order ? order.id : null)}
            backLabel={order ? `Back to ${order.name} lexicon` : undefined}
            footerBackLabel={order ? `${withoutArticle(order.name)} lexicon` : undefined}
          />
        )
    }
  }

  return (
    <>
      <Chrome
        view={nav.view}
        archive={archiveOf(nav.view)}
        onHome={() => go('galaxy')}
        onArchive={view => go(view)}
        currentLabel={currentLabel}
      />
      <main ref={main} tabIndex={-1} className="app-main">
        {renderView()}
      </main>
      <footer className="app-footer">
        <a
          href="https://github.com/Arylmera/astropath"
          target="_blank"
          rel="noopener noreferrer"
          className="app-footer-link"
        >
          github.com/Arylmera/astropath
        </a>
      </footer>
      <Tweaks theme={theme} setTheme={setTheme} />
    </>
  )
}
