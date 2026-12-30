/* Google's own sign-in button. It hands over a token, which only the server can judge. */

interface GoogleAccounts {
  initialize: (options: {
    client_id: string
    nonce: string
    callback: (response: { credential: string }) => void
    ux_mode?: 'popup' | 'redirect'
    context?: 'signin'
  }) => void
  renderButton: (parent: HTMLElement, options: Record<string, string | number>) => void
}

declare global {
  interface Window {
    google?: { accounts: { id: GoogleAccounts } }
  }
}

const SCRIPT = 'https://accounts.google.com/gsi/client'
let loading: Promise<void> | undefined

function load(): Promise<void> {
  loading ??= new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = SCRIPT
    script.async = true
    script.onload = () => resolve()
    script.onerror = () => {
      loading = undefined
      script.remove()
      reject(new Error('blocked'))
    }
    document.head.append(script)
  })
  return loading
}

interface Ask {
  clientId: string
  nonce: string
  onCredential: (credential: string) => void
}

export async function drawGoogleButton(place: HTMLElement, { clientId, nonce, onCredential }: Ask) {
  await load()
  const { id } = window.google!.accounts
  id.initialize({ client_id: clientId, nonce, callback: ({ credential }) => onCredential(credential), ux_mode: 'popup', context: 'signin' })
  place.replaceChildren()
  id.renderButton(place, { type: 'standard', theme: 'outline', size: 'large', shape: 'pill', text: 'continue_with', logo_alignment: 'center' })
}

/**
 * Browsers built into chat and social apps, where Google refuses to sign anyone in. Links
 * sent in a message often open in one.
 */
export const inAnApp = /\bwv\)|Instagram|FBAN|FBAV|FB_IAB|Line\/|Snapchat|Twitter|TikTok|BytedanceWebview|LinkedInApp|Pinterest/i.test(
  navigator.userAgent,
)
