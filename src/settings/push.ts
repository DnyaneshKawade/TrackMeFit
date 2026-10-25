// Asking the phone for alerts and getting its push address (spec T-163).
// Loaded only when someone turns alerts on.

import type { PushResult } from './alerts'

/** Whether this phone can show alerts from the app at all. On iPhone this
 * needs the app added to the home screen. */
export function pushSupported(w: Window = window): boolean {
  return 'Notification' in w && 'serviceWorker' in w.navigator && 'PushManager' in w
}

/** The server's public key, in the form the browser wants. */
export function keyBytes(base64url: string): Uint8Array {
  const pad = '='.repeat((4 - (base64url.length % 4)) % 4)
  const raw = atob((base64url + pad).replace(/-/g, '+').replace(/_/g, '/'))
  return Uint8Array.from(raw, (c) => c.charCodeAt(0))
}


/** Asks the phone for permission and gets its push address. */
export async function askForPush(publicKey: string | undefined, w: Window = window): Promise<PushResult> {
  if (!publicKey) return { ok: false, why: 'Phone alerts are not set up yet.' }
  if (!pushSupported(w)) return { ok: false, why: 'This phone can’t show alerts from the app. On iPhone, add the app to your home screen first.' }
  const permission = await (w as Window & { Notification: typeof Notification }).Notification.requestPermission()
  if (permission !== 'granted') return { ok: false, why: 'Alerts are blocked on this phone. You can allow them in your phone settings.' }
  const reg = await w.navigator.serviceWorker.ready
  const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(publicKey) as BufferSource }))
  const json = sub.toJSON()
  if (!json.endpoint || !json.keys?.p256dh || !json.keys.auth) return { ok: false, why: 'Couldn’t set up alerts. Try again.' }
  return { ok: true, address: { endpoint: json.endpoint, p256dh: json.keys.p256dh, auth: json.keys.auth } }
}
