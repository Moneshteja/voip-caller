import { Hono } from 'hono'
import { bodyLimit } from 'hono/body-limit'
// @ts-ignore
import { createRealtimeTicket } from '../../freebuff-realtime/server.js'
import type { Env } from './auth'

type AppContext = {
  Bindings: Env
}

export function createApp() {
  const app = new Hono<AppContext>()

  app.get('/api/health', (c) => c.json({ ok: true }))

  app.use('/api/*', async (c, next) => {
    c.header('Cache-Control', 'private, no-store')
    await next()
  })

  app.use(
    '/api/*',
    bodyLimit({
      maxSize: 16 * 1024,
      onError: (c) => c.json({ error: 'Request is too large.' }, 413),
    }),
  )

  // Realtime ticket for WebRTC signaling rooms
  app.post('/api/realtime/ticket', async (c) => {
    const body = (await c.req.json().catch(() => null)) as { room?: string } | null
    const room = body?.room
    if (!room || typeof room !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9_:./-]{0,95}$/.test(room)) {
      return c.json({ error: 'Invalid room.' }, 400)
    }
    const origin = c.env.APP_ORIGIN || new URL(c.req.url).origin
    const userId = 'guest-' + crypto.randomUUID().slice(0, 8)
    try {
      const ticket = await createRealtimeTicket(c.env as any, {
        room,
        userId,
        origin,
        publish: true,
        presence: true,
      })
      return c.json(ticket)
    } catch (e) {
      return c.json({ error: 'Realtime unavailable.' }, 503)
    }
  })

  // Send SMS
  app.post('/api/sms/send', async (c) => {
    const body = (await c.req.json().catch(() => null)) as {
      to?: string
      message?: string
    } | null
    if (!body?.to || !body?.message) {
      return c.json({ error: 'Phone number and message are required.' }, 400)
    }
    const to = body.to.trim()
    const message = body.message.trim()
    if (!to || !message) {
      return c.json({ error: 'Phone number and message are required.' }, 400)
    }
    if (message.length > 1600) {
      return c.json({ error: 'Message too long (max 1600 chars).' }, 400)
    }

    let textbeltError: string | undefined
    // Try Textbelt (free, 1 SMS/day per IP, no key needed)
    try {
      const res = await fetch('https://textbelt.com/text', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ number: to, message, key: 'textbelt' }),
      })
      const data = (await res.json()) as { success: boolean; textId?: string; quotaRemaining?: number; error?: string }
      if (data.success) {
        return c.json({ success: true, message: 'SMS sent (free via Textbelt).', sid: data.textId })
      }
      if (data.error) {
        // Textbelt failed; save error and fall through
        textbeltError = data.error
      }
    } catch (e) {
      textbeltError = 'Textbelt request failed.'
    }

    // Try textbee (free 300/month, needs Android phone gateway + API key)
    const textbeeKey = c.env.TEXTBEE_API_KEY
    const textbeeDevice = c.env.TEXTBEE_DEVICE_ID
    if (textbeeKey && textbeeDevice) {
      try {
        const res = await fetch(`https://api.textbee.dev/api/v1/gateway/devices/${textbeeDevice}/send-sms`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-api-key': textbeeKey },
          body: JSON.stringify({ recipients: [to], message }),
        })
        const data = (await res.json()) as { success?: boolean; message?: string; data?: { _id?: string } }
        if (res.ok) {
          return c.json({ success: true, message: 'SMS sent (free via textbee).', sid: data.data?._id })
        }
        if (data.message) {
          return c.json({ error: data.message, success: false }, 500)
        }
      } catch (e) {
        return c.json({ error: 'textbee request failed.', success: false }, 500)
      }
    }

    // Try Twilio first
    const sid = c.env.TWILIO_ACCOUNT_SID
    const token = c.env.TWILIO_AUTH_TOKEN
    const from = c.env.TWILIO_FROM_NUMBER
    if (sid && token && from) {
      try {
        const url = `https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`
        const params = new URLSearchParams()
        params.append('To', to)
        params.append('From', from)
        params.append('Body', message)
        const res = await fetch(url, {
          method: 'POST',
          headers: {
            Authorization: 'Basic ' + btoa(`${sid}:${token}`),
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: params.toString(),
        })
        const data = (await res.json()) as { sid?: string; message?: string; code?: number }
        if (!res.ok) {
          return c.json({ error: data.message || 'SMS send failed.', success: false }, 500)
        }
        return c.json({ success: true, message: 'SMS sent.', sid: data.sid })
      } catch (e) {
        return c.json({ error: 'SMS send failed.', success: false }, 500)
      }
    }

    // Try Sent
    const sentKey = c.env.SENT_API_KEY
    const sentProject = c.env.SENT_PROJECT_ID
    if (sentKey && sentProject) {
      try {
        const res = await fetch('https://api.sent.dm/v1/messages', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${sentKey}`,
            'X-Project-Id': sentProject,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ to, body: message, channel: 'sms' }),
        })
        const data = (await res.json()) as { id?: string; message?: string }
        if (!res.ok) {
          return c.json({ error: data.message || 'SMS send failed.', success: false }, 500)
        }
        return c.json({ success: true, message: 'SMS sent.', sid: data.id })
      } catch (e) {
        return c.json({ error: 'SMS send failed.', success: false }, 500)
      }
    }

    const errMsg = textbeltError
      ? `Textbelt: ${textbeltError}. For free SMS that works, set up textbee (free 300/month, needs an Android phone): add TEXTBEE_API_KEY and TEXTBEE_DEVICE_ID as secrets. Or use Twilio/Sent.`
      : 'No SMS provider configured. For free SMS, set up textbee (free 300/month, needs an Android phone): add TEXTBEE_API_KEY and TEXTBEE_DEVICE_ID as secrets. Or use Twilio/Sent.'
    return c.json({ error: errMsg, success: false }, 503)
  })

  // Check SMS provider status
  app.get('/api/sms/status', (c) => {
    const hasTwilio = Boolean(
      c.env.TWILIO_ACCOUNT_SID && c.env.TWILIO_AUTH_TOKEN && c.env.TWILIO_FROM_NUMBER,
    )
    const hasSent = Boolean(c.env.SENT_API_KEY && c.env.SENT_PROJECT_ID)
    const hasTextbee = Boolean(c.env.TEXTBEE_API_KEY && c.env.TEXTBEE_DEVICE_ID)
    return c.json({
      configured: hasTwilio || hasSent || hasTextbee,
      provider: hasTwilio ? 'twilio' : hasSent ? 'sent' : hasTextbee ? 'textbee (free, 300/mo)' : 'textbelt (free, 1/day, may be blocked)',
      free: !hasTwilio && !hasSent,
    })
  })

  app.notFound((c) =>
    c.req.path === '/api' || c.req.path.startsWith('/api/')
      ? c.json({ error: 'Endpoint not found.' }, 404)
      : c.env.ASSETS.fetch(c.req.raw),
  )

  app.onError((_error, c) => c.json({ error: 'Something went wrong. Please try again.' }, 500))

  return app
}
