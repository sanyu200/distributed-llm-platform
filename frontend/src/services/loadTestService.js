import * as mockLoadTests from './mock/mockLoadTests'
import { MAX_FILE_BYTES, cleanRuns, parseLoadTestText } from '../utils/loadTestImport'

// Demo data exists only in mock mode.
export const DEMO_AVAILABLE = import.meta.env.VITE_USE_MOCK === 'true'

const E = 'loadTests.import.errors.'

// No backend endpoint is assumed for load tests. Real results arrive through a
// file import (see parseFile). If the team later exposes an API for them, add the
// call, adapter and endpoint here, like in the other services.
export async function getDemoRuns() {
  if (!DEMO_AVAILABLE) return []
  const result = cleanRuns(await mockLoadTests.getLoadTests())
  if (!result.ok) throw new Error('errors.generic')
  return result.runs
}

// Reads a user-selected file in the browser. Returns { ok, runs } or { ok: false, error }.
export async function parseFile(file) {
  if (!/\.(json|csv)$/i.test(file.name)) return { ok: false, error: { key: `${E}unsupportedType` } }
  if (file.size > MAX_FILE_BYTES) return { ok: false, error: { key: `${E}tooLarge` } }
  try {
    return parseLoadTestText(await file.text(), file.name)
  } catch {
    return { ok: false, error: { key: `${E}readFailed` } }
  }
}