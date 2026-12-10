// Which version of the Regulamin this phone accepted (proof of the own-risk terms). New users accept on the welcome
// screen; after an important change (LEGAL_DATE) everyone is asked once more. Nothing leaves the phone.
import { LEGAL_DATE } from './legal'
import { ask } from './dialog'
import { documentTextOutline } from 'ionicons/icons'

export const TERMS_KEY = 'termsOk'
export const termsAccepted = () => { try { return JSON.parse(localStorage.getItem(TERMS_KEY) || 'null')?.v === LEGAL_DATE } catch { return false } }
export function acceptTerms(now = Date.now()) { try { localStorage.setItem(TERMS_KEY, JSON.stringify({ v: LEGAL_DATE, at: now })) } catch {} }

/** existing users: ask once after the terms changed. Automated browsers skip it unless a test asks for it */
export async function askTermsIfChanged(router) {
  let test
  try { if (!localStorage.getItem('onboarded') || termsAccepted()) return; test = !!localStorage.getItem('e2eTerms') } catch { return }
  if (navigator.webdriver && !test) return
  const r = await ask({ icon: documentTextOutline, title: 'Zmiany w regulaminie',
    message: 'Dopisaliśmy jasno: trenujesz na własne ryzyko, a podpowiedzi apki (ciężary, test maksów, kalorie) to wskazówki, nie polecenie. Przy bólu przerwij, przy chorobie lub urazie skonsultuj się z lekarzem.',
    buttons: [{ text: 'Akceptuję', role: 'ok', kind: 'primary' }, { text: 'Przeczytaj regulamin', role: 'read', kind: 'soft' }] })
  if (r.role === 'ok') acceptTerms()
  else if (r.role === 'read') router.push('/legal/terms')
}
