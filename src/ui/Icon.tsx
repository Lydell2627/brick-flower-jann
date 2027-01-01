const PATHS = {
  undo: 'M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3',
  clear: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5',
  view: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',
  book: 'M12 6c-2-1.6-5-2-8-2v14c3 0 6 .4 8 2 2-1.6 5-2 8-2V4c-3 0-6 .4-8 2Zm0 0v14',
  back: 'm15 5-7 7 7 7',
  forward: 'm9 5 7 7-7 7',
  sound: 'M4 10v4h4l5 4V6l-5 4zM16.5 9a4 4 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11',
  muted: 'M4 10v4h4l5 4V6l-5 4zM17 10l4 4M21 10l-4 4',
  lock: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3',
  check: 'm5 12.5 4.5 4.5L19 7.5',
  picture: 'M12 4v11M7.5 10.5 12 15l4.5-4.5M5 20h14',
  shake: 'M9 5h6v14H9zM5 8v8M19 8v8M1.5 10.5v3M22.5 10.5v3',
  turn: 'M20 12a8 8 0 1 1-2.5-5.8M20 4v4.5h-4.5',
  garden: 'M12 21v-9M12 16c-3.5 0-5.5-1.5-6-4.5 3 0 5.5 1.2 6 4.5ZM12 14c.5-3 2.5-4.3 5.5-4.3-.3 2.9-2.3 4.3-5.5 4.3ZM12 12a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM5 21h14',
  close: 'm6 6 12 12M18 6 6 18',
  mirror: 'M12 3v18M9 7 4 17h5zM15 7l5 10h-5z',
  more: 'M5 12h.01M12 12h.01M19 12h.01',
  music: 'M9 18V6l10-2v11M9 18a2.5 2.5 0 1 1-2.5-2.5A2.5 2.5 0 0 1 9 18ZM19 15a2.5 2.5 0 1 1-2.5-2.5A2.5 2.5 0 0 1 19 15Z',
} as const

export function Icon({ name }: { name: keyof typeof PATHS }) {
  return (
    <svg className="icon" data-name={name} viewBox="0 0 24 24" aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  )
}
