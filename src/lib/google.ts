/**
 * 브라우저용 Google 로그인 — Google Identity Services(GIS) 스크립트를 필요할 때만 불러와 공식 버튼을 그린다.
 * 버튼을 누르면 ID 토큰(credential)이 콜백으로 오고, 그걸 POST /api/auth/google 로 보낸다.
 * WebView(안드로이드·iOS 앱) 안에서는 구글이 OAuth를 막으므로 여기 대신 네이티브 브리지를 쓴다 (lib/native.ts).
 */
const GIS_SRC = 'https://accounts.google.com/gsi/client'

interface GisCredentialResponse {
  credential: string
}

interface GisId {
  initialize(config: {
    client_id: string
    callback: (response: GisCredentialResponse) => void
    ux_mode?: 'popup' | 'redirect'
    itp_support?: boolean
  }): void
  renderButton(parent: HTMLElement, options: Record<string, unknown>): void
}

declare global {
  interface Window {
    google?: { accounts: { id: GisId } }
  }
}

let loading: Promise<GisId> | null = null

function loadGis(): Promise<GisId> {
  if (window.google?.accounts?.id) return Promise.resolve(window.google.accounts.id)
  if (!loading) {
    loading = new Promise((resolve, reject) => {
      const script = document.createElement('script')
      script.src = GIS_SRC
      script.async = true
      script.defer = true
      script.onload = () => {
        const id = window.google?.accounts?.id
        if (id) resolve(id)
        else reject(new Error('GIS 초기화 실패'))
      }
      script.onerror = () => {
        loading = null
        reject(new Error('GIS 스크립트를 불러오지 못했어요'))
      }
      document.head.appendChild(script)
    })
  }
  return loading
}

/** host 안에 Google 공식 로그인 버튼을 그린다. 누르면 onToken(idToken) */
export async function renderGoogleButton(
  host: HTMLElement,
  clientId: string,
  onToken: (idToken: string) => void,
): Promise<void> {
  const id = await loadGis()
  id.initialize({
    client_id: clientId,
    callback: (response) => onToken(response.credential),
    ux_mode: 'popup',
    itp_support: true,
  })
  host.innerHTML = ''
  id.renderButton(host, {
    type: 'standard',
    theme: 'outline',
    size: 'large',
    text: 'continue_with',
    shape: 'pill',
    logo_alignment: 'left',
    width: Math.min(400, Math.floor(host.clientWidth) || 320),
    locale: 'ko',
  })
}
