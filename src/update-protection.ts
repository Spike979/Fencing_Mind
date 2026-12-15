let pendingWrites = 0

export async function protectUpdate<T>(operation: () => Promise<T>): Promise<T> {
  pendingWrites += 1
  try {
    return await operation()
  } finally {
    pendingWrites -= 1
  }
}

export function updateIsBlocked(document: Pick<Document, 'querySelector'>) {
  return pendingWrites > 0 || Boolean(document.querySelector('dialog[open], [data-preserve-on-update]'))
}
