import { createContext } from 'preact'
import { useContext } from 'preact/hooks'
import { defaults, type Entry, form } from '../domain/model'
import { safeForm } from '../domain/report'
import { language } from '../domain/summary'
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
  menu: 'M3 6h18M3 12h18M3 18h18',
  check: 'M4 12l5 5 11-11',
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
