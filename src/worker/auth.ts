export type Env = {
  ASSETS: Fetcher
  REALTIME?: {
    get: (id: unknown) => {
      fetch: (request: Request) => Promise<Response>
    }
    idFromName: (name: string) => unknown
  }
  // SMS provider keys (Twilio)
  TWILIO_ACCOUNT_SID?: string
  TWILIO_AUTH_TOKEN?: string
  TWILIO_FROM_NUMBER?: string
  // Alternative: Sent
  SENT_API_KEY?: string
  SENT_PROJECT_ID?: string
  // Free: textbee (needs Android phone gateway)
  TEXTBEE_API_KEY?: string
  TEXTBEE_DEVICE_ID?: string
  APP_ORIGIN?: string
}

const LOOPBACK = new Set(['localhost', '127.0.0.1', '[::1]'])

export function isLocalPreview(request: Request, env: Env): boolean {
  return LOOPBACK.has(new URL(request.url).hostname)
}

export function appOrigin(request: Request, env: Env): string {
  return env.APP_ORIGIN || new URL(request.url).origin
}
