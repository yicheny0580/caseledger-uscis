import { createContext } from 'preact'
import { useContext, useEffect, useRef, useState } from 'preact/hooks'
import { defaults, type Entry, form, safeForm } from '../domain/model'
import { language } from '../domain/summary'
import { copyText } from '../services/files'
export const PreferencesContext = createContext(defaults)
export function usePrefs() {
  const prefs = useContext(PreferencesContext)
  return { ...prefs, t: language(prefs.lang) }
}

export function Label({ row, index }: { row: Entry; index: number }) {
  const { hide, t } = usePrefs()
  return (
    <>
      {hide
        ? [safeForm(row), `${t('Case', 'Caso')} ${index}`].filter(Boolean).join(' · ')
        : row.nickname || form(row) || `${t('Case', 'Caso')} ${index}`}
    </>
  )
}
const icons = {
  office: 'M3 21h18M5 21V4a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v17M9 7h1m4 0h1M9 11h1m4 0h1M10 21v-6h4v6',
  external: 'M14 4h6v6M20 4L10 14M10 5H5v14h14v-5',
  calendar: 'M4 5h16v16H4z M4 10h16 M8 3v4M16 3v4M8 14h2m4 0h2M8 17h2',
  action: 'M12 3 2 20h20ZM12 9v4m0 3v.1',
  clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2',
  shield: 'M12 2l8 3v6c0 5-4 9-8 11-4-2-8-6-8-11V5zM8.5 12l2.5 2.5L16 9',
  trash: 'M3 6h18M6 6l1 15h10l1-15M9 6V3h6v3M10 10v7m4-7v7',
  edit: 'M4 16 16 4a2 2 0 0 1 4 4L8 20l-5 1zM14 6l4 4',
  archive: 'M3 4h18v5H3zM5 9v11h14V9M10 13h4',
  grid: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  folder: 'M3 6a1 1 0 0 1 1-1h5l2 2h9a1 1 0 0 1 1 1v11H3zM3 10h18',
  layers: 'm12 3 10 5-10 5L2 8z M2 12l10 5 10-5M2 16l10 5 10-5',

  logo: 'M5 3h13a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z M8 3v18 M11 8h6 M11 12h6 M11 16h4',
  refresh: 'M20 10a8 8 0 0 0-14-4L3 9 M3 4v5h5 M4 14a8 8 0 0 0 14 4l3-3 M21 20v-5h-5',
  close: 'M6 6l12 12M6 18 18 6',
  add: 'M5 12h14M12 5v14',
  settings:
    'M3 6h5m4 0h9M3 12h10m4 0h4M3 18h3m4 0h11 M12 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0 M17 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0 M10 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  back: 'M20 12H4 m7-7-7 7 7 7',
  report: 'M6 3h8l4 4v14H6z M14 3v5h4 M9 12h6M9 16h4',
  inbox: 'M3 13l3-9h12l3 9v7H3z M3 13h5l2 3h4l2-3h5',
  chevron: 'M9 5l7 7-7 7',
  chevronDown: 'M6 9l6 6 6-6',
  menu: 'M3 6h18M3 12h18M3 18h18',
  check: 'M4 12l5 5 11-11',
  github:
    'M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.4 5.4 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4 M9 18c-4.51 2-5-2-7-2',
  eye: 'M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0 M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
  eyeOff:
    'M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49 M14.084 14.158a3 3 0 0 1-4.242-4.242 M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143 M2 2l20 20',
  copy: 'M10 8h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H10a2 2 0 0 1-2-2V10a2 2 0 0 1 2-2z M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2',
  share: 'M12 3v12 M8 7l4-4 4 4 M4 14v5a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5',
}
export function Icon({ name }: { name: keyof typeof icons }) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.8"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <path d={icons[name]} />
    </svg>
  )
}

export function CopyButton({
  value,
  label,
  copiedLabel,
  text,
  class: className = 'subtle copy-btn',
}: {
  value: string
  label: string
  copiedLabel: string
  text?: string
  class?: string
}) {
  const [copied, setCopied] = useState(false)
  const timer = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(timer.current), [])
  async function copy(host: ParentNode) {
    if (!(await copyText(value, host))) return
    setCopied(true)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setCopied(false), 1800)
  }
  return (
    <button
      type="button"
      class={className}
      data-copied={copied || undefined}
      aria-label={copied ? copiedLabel : label}
      title={copied ? copiedLabel : label}
      onClick={(e) => void copy(e.currentTarget.closest('dialog') ?? document.body)}
    >
      <Icon name={copied ? 'check' : 'copy'} />
      {text && <span>{copied ? copiedLabel : text}</span>}
    </button>
  )
}
