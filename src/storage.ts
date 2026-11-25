import type { Paper } from './types'

const db = new Promise<IDBDatabase>((resolve, reject) => {
  const request = indexedDB.open('paperlens', 1)
  request.onupgradeneeded = () => request.result.createObjectStore('papers', { keyPath: 'id' })
  request.onsuccess = () => resolve(request.result)
  request.onerror = () => reject(request.error)
})

async function transaction<T>(mode: IDBTransactionMode, operation: (store: IDBObjectStore) => IDBRequest<T>) {
  const database = await db
  return new Promise<T>((resolve, reject) => {
    const tx = database.transaction('papers', mode)
    const request = operation(tx.objectStore('papers'))
    tx.oncomplete = () => resolve(request.result)
    tx.onabort = () => reject(tx.error)
  })
}

export const listPapers = () => transaction('readonly', store => store.getAll() as IDBRequest<Paper[]>)
export const savePaper = (paper: Paper) => transaction('readwrite', store => store.put(paper))
export const deletePaper = (id: string) => transaction('readwrite', store => store.delete(id))

export function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
