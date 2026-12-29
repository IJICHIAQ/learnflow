import './pdf-compat.mjs'
import { getDocument, GlobalWorkerOptions } from './pdf-C29Kh7HW.js'

GlobalWorkerOptions.workerSrc = new URL('./pdf-worker.mjs', import.meta.url).href

export function openPdf(data) {
  return getDocument({
    data,
    disableWorkerRendering: true, // The offline bundle includes a parser worker only.
    useWorkerFetch: false,
  })
}
