import { useEffect, useState, type ReactNode } from 'react'
import { applyTheme, loadSettings, saveSettings, type Settings } from '../lib/settings'
import { SettingsContext } from './contexts'

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(loadSettings)

  useEffect(() => {
    saveSettings(settings)
    applyTheme(settings.theme)
    if (settings.theme !== 'system') return
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = () => applyTheme('system')
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [settings])

  const update = (patch: Partial<Settings>) => setSettings((s) => ({ ...s, ...patch }))
  return <SettingsContext.Provider value={{ settings, update }}>{children}</SettingsContext.Provider>
}
