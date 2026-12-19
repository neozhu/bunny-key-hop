export function readKey(event: Pick<KeyboardEvent, 'key' | 'repeat' | 'ctrlKey' | 'altKey' | 'metaKey' | 'isComposing'>) {
  if (event.repeat || event.ctrlKey || event.altKey || event.metaKey || event.isComposing) return
  if (event.key === 'Escape') return event.key
  if (/^[A-Za-z]$/.test(event.key)) return event.key.toUpperCase()
}
