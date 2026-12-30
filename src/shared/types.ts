export type CallStatus =
  | 'idle'
  | 'creating'
  | 'waiting'
  | 'connecting'
  | 'connected'
  | 'ended'
  | 'error'

export type SmsResult = {
  success: boolean
  message: string
  sid?: string
}

export type RealtimeTicket = {
  ticket: string
  expiresAt: number
  websocketUrl: string
}

export type SignalMessage = {
  type: 'offer' | 'answer' | 'ice-candidate' | 'hangup' | 'ready'
  from: string
  data: unknown
}

export type Session = {
  mode: 'local' | 'hosted'
}
