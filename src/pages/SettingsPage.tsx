import { useSearchParams } from 'react-router-dom'
import { Database, GitBranch, Globe2, Plug, ShieldCheck } from 'lucide-react'
import { Tabs } from '@/components/ui'
import { CascadePanel } from '@/components/settings/CascadePanel'
import { ProvidersPanel } from '@/components/settings/ProvidersPanel'
import { SourcesPanel } from '@/components/settings/SourcesPanel'
import { StoragePanel } from '@/components/settings/StoragePanel'
import { AI_PROVIDER_IDS, providerMeta } from '@/components/settings/catalog'
import { useProviderModels, useProviderStatuses } from '@/hooks/useProviderData'
import { useOverrides } from '@/lib/keys'

type TabId = 'providers' | 'cascade' | 'sources' | 'storage'

const TAB_IDS: TabId[] = ['providers', 'cascade', 'sources', 'storage']

export function SettingsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const requestedTab = searchParams.get('tab')
  const tab: TabId = TAB_IDS.includes(requestedTab as TabId) ? (requestedTab as TabId) : 'providers'
  const setTab = (id: TabId) => setSearchParams(id === 'providers' ? {} : { tab: id }, { replace: true })

  const statuses = useProviderStatuses()
  const overrides = useOverrides()

  const modelProviders = AI_PROVIDER_IDS.filter((id) => {
    const meta = providerMeta(id)
    return Boolean(overrides[meta.keyEnv]) || Boolean(statuses.byId[id]?.configured)
  })
  const modelState = useProviderModels(modelProviders)

  return (
    <div className="mx-auto w-full max-w-[1100px] px-5 py-8 sm:px-8 lg:py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Configuration</p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-white">Settings</h1>
          <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-content-muted">
            Providers, fallback order and storage. Server keys stay in the environment; optional
            overrides stay in this browser and are sent only to your own API routes.
          </p>
        </div>
        <span className="inline-flex items-center gap-2 rounded-full border border-line bg-panel/60 px-3 py-1.5 text-[11px] font-semibold text-content-muted">
          <ShieldCheck aria-hidden className="h-3.5 w-3.5 text-success/80" />
          Keys never shipped
        </span>
      </div>

      <Tabs
        ariaLabel="Settings sections"
        value={tab}
        onChange={(id) => setTab(id as TabId)}
        className="mt-7"
        items={[
          { id: 'providers', label: 'Providers', icon: Plug },
          { id: 'cascade', label: 'AI cascade', icon: GitBranch },
          { id: 'sources', label: 'Footage sources', icon: Globe2 },
          { id: 'storage', label: 'Storage', icon: Database },
        ]}
      />

      {tab === 'providers' ? (
        <ProvidersPanel byId={statuses.byId} loading={statuses.loading} error={statuses.error} />
      ) : null}
      {tab === 'cascade' ? (
        <CascadePanel
          models={modelState.models}
          modelErrors={modelState.errors}
          modelsLoading={modelState.loading}
        />
      ) : null}
      {tab === 'sources' ? <SourcesPanel byId={statuses.byId} /> : null}
      {tab === 'storage' ? <StoragePanel /> : null}
    </div>
  )
}
