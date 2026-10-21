import { useEffect, useState } from 'react'
import {
  CheckCircle2,
  ChevronDown,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  ShieldAlert,
  XCircle,
} from 'lucide-react'
import { Button, Input } from '@/components/ui'
import { ModelField } from '@/components/settings/ModelField'
import { clearOverride, setOverride, useOverrides } from '@/lib/keys'
import { testProvider, type ProviderStatus, type TestResult } from '@/lib/providers'
import { cn } from '@/lib/utils'
import type { ProviderMeta } from '@/components/settings/catalog'

export interface ProviderCardProps {
  provider: ProviderMeta
  status?: ProviderStatus
  apiUnavailable?: boolean
}

type PillTone = 'success' | 'danger' | 'accent' | 'muted'

const pillTones: Record<PillTone, string> = {
  success: 'border-success/30 bg-success/10 text-success',
  danger: 'border-danger/40 bg-danger/10 text-danger',
  accent: 'border-accent/40 bg-accent/10 text-accent-soft',
  muted: 'border-line bg-void/50 text-content-faint',
}

export function ProviderCard({ provider, status, apiUnavailable = false }: ProviderCardProps) {
  const overrides = useOverrides()
  const savedKey = overrides[provider.keyEnv] ?? ''
  const savedBase = overrides[provider.baseEnv] ?? ''
  const savedModel = provider.modelEnv ? overrides[provider.modelEnv] ?? '' : ''

  const [keyDraft, setKeyDraft] = useState(savedKey)
  const [baseDraft, setBaseDraft] = useState(savedBase)
  const [modelDraft, setModelDraft] = useState(savedModel)
  const [showKey, setShowKey] = useState(false)
  const [advanced, setAdvanced] = useState(false)
  const [testing, setTesting] = useState(false)
  const [result, setResult] = useState<TestResult | null>(null)

  // Keep drafts in step when the saved values change elsewhere (save, clear, another tab).
  // Pixabay activates the moment its key lands, without a second enable step.
  useEffect(() => {
    if (provider.id !== 'pixabay') return
    const value = keyDraft.trim()
    if (value === savedKey) return
    const timer = window.setTimeout(() => {
      setOverride(provider.keyEnv, value)
      setResult(null)
    }, 500)
    return () => window.clearTimeout(timer)
  }, [keyDraft, provider.id, provider.keyEnv, savedKey])

  const [synced, setSynced] = useState({ key: savedKey, base: savedBase, model: savedModel })
  if (synced.key !== savedKey || synced.base !== savedBase || synced.model !== savedModel) {
    setSynced({ key: savedKey, base: savedBase, model: savedModel })
    setKeyDraft(savedKey)
    setBaseDraft(savedBase)
    setModelDraft(savedModel)
  }

  const envConfigured = status?.keySource === 'env'
  const requiresKey = status?.requiresKey ?? true
  const draftKey = Boolean(keyDraft.trim())
  const hasKey = draftKey || Boolean(savedKey) || envConfigured || !requiresKey
  const canTest = provider.id === 'nasa' || draftKey || Boolean(savedKey) || envConfigured
  const effectiveBase = savedBase || status?.baseUrl || provider.defaultBase
  const dirty =
    keyDraft.trim() !== savedKey ||
    baseDraft.trim() !== savedBase ||
    modelDraft.trim() !== savedModel

  const persist = () => {
    if (keyDraft.trim() !== savedKey) setOverride(provider.keyEnv, keyDraft)
    if (baseDraft.trim() !== savedBase) setOverride(provider.baseEnv, baseDraft)
    if (provider.modelEnv && modelDraft.trim() !== savedModel) {
      setOverride(provider.modelEnv, modelDraft)
    }
  }

  const handleSave = () => {
    persist()
    setResult(null)
  }

  const handleClear = () => {
    clearOverride(provider.keyEnv)
    clearOverride(provider.baseEnv)
    if (provider.modelEnv) clearOverride(provider.modelEnv)
    setResult(null)
  }

  const handleTest = async () => {
    if (dirty) persist()
    setTesting(true)
    setResult(null)
    const outcome = await testProvider(provider.id)
    setResult(outcome)
    setTesting(false)
  }

  const pill: { tone: PillTone; label: string; icon: typeof CheckCircle2 } = testing
    ? { tone: 'accent', label: 'Testing…', icon: Loader2 }
    : result?.ok
      ? { tone: 'success', label: `Connected · ${result.latencyMs ?? 0} ms`, icon: CheckCircle2 }
      : result
        ? { tone: 'danger', label: 'Test failed', icon: XCircle }
        : savedKey
          ? { tone: 'accent', label: 'Override saved', icon: KeyRound }
          : envConfigured
            ? { tone: 'success', label: 'Server key', icon: KeyRound }
            : { tone: 'muted', label: 'Not configured', icon: ShieldAlert }

  const PillIcon = pill.icon

  const keyHint = savedKey
    ? `Saved in this browser. Overrides ${provider.keyEnv} until cleared.`
    : envConfigured
      ? `Using the server key for ${provider.keyEnv}. Paste one to override it here.`
      : apiUnavailable
        ? 'The provider API is unavailable, so server keys cannot be checked.'
        : `No key yet. Set ${provider.keyEnv} on the server or paste one here.`

  return (
    <div className="rounded-xl border border-line/80 bg-panel p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            className={cn(
              'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-gradient-to-br text-xs font-extrabold text-white',
              provider.tone,
            )}
          >
            {provider.mark}
          </span>
          <div className="min-w-0">
            <h3 className="truncate text-sm font-bold text-white">{provider.name}</h3>
            <p className="truncate text-[11px] text-content-faint">{provider.role}</p>
          </div>
        </div>

        <span
          className={cn(
            'inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2 py-1 text-[10px] font-semibold',
            pillTones[pill.tone],
          )}
        >
          <PillIcon
            aria-hidden
            className={cn('h-3 w-3', pill.icon === Loader2 && 'animate-spin')}
          />
          {pill.label}
        </span>
      </div>

      <div className="mt-4 space-y-3">
        <Input
          label="API key"
          type={showKey ? 'text' : 'password'}
          value={keyDraft}
          onChange={(event) => setKeyDraft(event.target.value)}
          placeholder={provider.keyPlaceholder}
          hint={keyHint}
          autoComplete="off"
          spellCheck={false}
          className="font-mono text-xs"
          trailing={
            <button
              type="button"
              onClick={() => setShowKey((current) => !current)}
              aria-label={showKey ? 'Hide API key' : 'Show API key'}
              className="rounded-md p-1.5 text-content-faint transition hover:bg-white/5 hover:text-content"
            >
              {showKey ? (
                <EyeOff aria-hidden className="h-4 w-4" />
              ) : (
                <Eye aria-hidden className="h-4 w-4" />
              )}
            </button>
          }
        />

        <div>
          <button
            type="button"
            onClick={() => setAdvanced((current) => !current)}
            aria-expanded={advanced}
            className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-content-muted transition hover:text-white"
          >
            <ChevronDown
              aria-hidden
              className={cn('h-3.5 w-3.5 transition-transform', advanced && 'rotate-180')}
            />
            Base URL
            <span className="font-mono text-[10px] font-normal text-content-faint">
              {savedBase ? 'override' : status?.baseSource === 'env' ? 'environment' : 'default'}
            </span>
          </button>

          {advanced ? (
            <div className="mt-2.5 space-y-2">
              <Input
                label="Base URL override"
                value={baseDraft}
                onChange={(event) => setBaseDraft(event.target.value)}
                placeholder={provider.defaultBase}
                spellCheck={false}
                className="font-mono text-xs"
                hint={`Effective: ${effectiveBase}`}
              />
              <p className="text-[10px] leading-relaxed text-content-faint">
                Any public HTTPS endpoint is allowed. Localhost and private network addresses are blocked.
                Blank uses the server value{' '}
                <code className="font-mono text-content-muted">{provider.baseEnv}</code> or the default.
                {provider.note ? ` ${provider.note}` : ''}
              </p>
              {status?.configError ? (
                <p className="rounded border border-danger/30 bg-danger/10 px-2 py-1 text-[10px] text-danger">
                  {status.configError}
                </p>
              ) : null}
            </div>
          ) : null}
        </div>

        {provider.modelEnv ? (
          <ModelField
            provider={provider}
            value={modelDraft}
            saved={savedModel}
            effective={status?.model ?? provider.defaultModel}
            hasKey={hasKey}
            apiUnavailable={apiUnavailable}
            onChange={setModelDraft}
          />
        ) : null}
      </div>

      {result && !result.ok ? (
        <div
          role="status"
          aria-live="polite"
          className="mt-3 rounded-lg border border-danger/30 bg-danger/[0.06] px-3 py-2.5"
        >
          <p className="text-[11px] font-semibold leading-relaxed text-danger">
            {result.error ?? 'The test failed.'}
          </p>
          {result.detail ? (
            <p className="mt-1 break-words font-mono text-[10px] leading-relaxed text-content-faint">
              {result.detail}
            </p>
          ) : null}
        </div>
      ) : result?.ok ? (
        <p
          role="status"
          aria-live="polite"
          className="mt-3 text-[11px] leading-relaxed text-content-muted"
        >
          {result.detail ?? 'The provider answered.'}{' '}
          <span className="text-content-faint">
            {result.keySource === 'override' ? 'Browser override' : 'Server key'}
          </span>
        </p>
      ) : null}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-line/60 pt-3">
        <a
          href={provider.docsUrl}
          target="_blank"
          rel="noreferrer noopener"
          className="inline-flex items-center gap-1 text-[11px] font-semibold text-content-faint transition hover:text-content"
        >
          {provider.docsLabel}
          <ExternalLink aria-hidden className="h-3 w-3" />
        </a>

        <div className="flex items-center gap-1.5">
          <Button
            size="sm"
            variant="ghost"
            onClick={handleClear}
            disabled={!savedKey && !savedBase && !savedModel}
            title="Remove browser overrides and fall back to the server"
          >
            Clear
          </Button>
          <Button size="sm" variant="secondary" onClick={handleSave} disabled={!dirty}>
            Save
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={handleTest}
            isLoading={testing}
            disabled={!canTest || (dirty && !keyDraft.trim() && requiresKey)}
            title={canTest ? 'Run a cheap authenticated request' : 'Add a key first'}
          >
            Test
          </Button>
        </div>
      </div>
    </div>
  )
}
