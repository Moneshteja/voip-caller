import { useCallback, useMemo, useState } from 'react'
import { createRoot } from 'react-dom/client'
import './style.css'

type Service = {
  id: string
  name: string
  url: string
  free: string
  callerId: string
  account: string
  good: string
}

const SERVICES: Service[] = [
  {
    id: 'poptox',
    name: 'PopTox',
    url: 'https://www.poptox.com/',
    good: 'Works in 246 countries, including India. No signup.',
    free: 'Free calls, a few times a day for the same number.',
    callerId: 'The other person sees 218-414-1141, the PopTox number.',
    account: 'No account needed.',
  },
  {
    id: 'call2friends',
    name: 'Call2Friends',
    url: 'https://call2friends.com/free-calls',
    good: 'Free destinations include India, US and UK. No signup.',
    free: 'A few short free calls a day, per network address.',
    callerId: 'The other person sees a Call2Friends number.',
    account: 'No account needed.',
  },
  {
    id: 'ievaphone',
    name: 'iEvaphone',
    url: 'https://ievaphone.com/',
    good: 'Main countries only, like India, US, UK and Pakistan. No signup.',
    free: '1 to 2 free minutes. About 1 to 2 calls per 24 hours.',
    callerId: 'The other person sees an iEvaphone number.',
    account: 'No account needed.',
  },
  {
    id: 'freecallme',
    name: 'FreeCallMe',
    url: 'https://freecallme.com/call',
    good: '220+ countries.',
    free: 'First call free, up to $0.25 of call time (about 8 minutes to a US number).',
    callerId: 'The other person sees a FreeCallMe number.',
    account: 'Free sign up with Google or email. No card needed.',
  },
  {
    id: 'helloairdial',
    name: 'HelloAirDial',
    url: 'https://www.helloairdial.com/',
    good: '200+ countries.',
    free: 'First call free, up to 1 minute.',
    callerId: 'The other person sees a shared US number.',
    account: 'Sign in with Google or email. More calls need a top-up from $5.',
  },
  {
    id: 'telhey',
    name: 'TelHey',
    url: 'https://telhey.com/free-call-online',
    good: '190+ countries.',
    free: 'First call free, up to 1 minute.',
    callerId: 'The other person sees a shared number.',
    account: 'Sign in with Google or email. No card needed for the first call.',
  },
  {
    id: 'globfone',
    name: 'Globfone',
    url: 'https://globfone.com/call-phone',
    good: 'Supported countries only. Free credits are limited.',
    free: 'Limited free credits for occasional calls.',
    callerId: 'The other person sees a Globfone number.',
    account: 'Needs a free account and a verification step.',
  },
]

const RING_ME_URL = 'https://call2friends.com/call-my-phone'

function cleanPhone(value: string): string {
  return value.replace(/[^\d+]/g, '')
}

function isValidNumber(value: string): boolean {
  const digits = value.replace(/\D/g, '')
  return digits.length >= 7 && digits.length <= 15
}

function App() {
  const [target, setTarget] = useState('')
  const [myNumber, setMyNumber] = useState('')
  const [active, setActive] = useState<Service | null>(null)
  const [activeRingMe, setActiveRingMe] = useState(false)
  const [copied, setCopied] = useState<string>('')
  const [error, setError] = useState('')

  const targetNumber = useMemo(() => cleanPhone(target), [target])
  const myCleanNumber = useMemo(() => cleanPhone(myNumber), [myNumber])
  const targetOk = isValidNumber(targetNumber)
  const myOk = isValidNumber(myCleanNumber)

  const copyText = useCallback(async (text: string) => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text)
        setCopied(text)
        return true
      }
    } catch {
      // Clipboard can be blocked. The number stays visible for manual copy.
    }
    setCopied('')
    return false
  }, [])

  const openService = useCallback(
    (service: Service) => {
      if (!targetOk) {
        setError('Enter the number you want to call, with the country code. Example: +91 98765 43210.')
        return
      }
      setError('')
      // Open the tab first so the browser does not block it.
      window.open(service.url, '_blank', 'noopener,noreferrer')
      setActive(service)
      setActiveRingMe(false)
      void copyText(targetNumber)
    },
    [targetOk, targetNumber, copyText],
  )

  const openRingMe = useCallback(() => {
    if (!myOk) {
      setError('Enter your own number, with the country code. Example: +91 98765 43210.')
      return
    }
    setError('')
    window.open(RING_ME_URL, '_blank', 'noopener,noreferrer')
    setActive(null)
    setActiveRingMe(true)
    void copyText(myCleanNumber)
  }, [myOk, myCleanNumber, copyText])

  return (
    <main>
      <header>
        <span className="wordmark">VoIP Caller</span>
        <span className="tag">Free calls to real phones</span>
      </header>

      <section className="panel">
        <h2>Call a real phone for free</h2>
        <p className="hint">
          You need internet only. No SIM, no plan, and nothing to install on the other phone.
          The other person answers on a normal phone.
        </p>

        <div className="field">
          <label htmlFor="target">Number to call (with country code)</label>
          <input
            id="target"
            type="tel"
            inputMode="tel"
            placeholder="+91 98765 43210"
            value={target}
            onChange={(e) => setTarget(e.target.value)}
          />
        </div>

        <div className="notice">
          <strong>Real limit:</strong> these free services do not let this page fill in the number.
          The number is copied for you. In the service, paste it in the number box, then press Call.
        </div>

        {error && <p role="alert" className="error">{error}</p>}

        <h3>Choose a free service</h3>

        {active && (
          <div className="steps">
            <p className="steps-title">
              {active.name} is open in a new tab. {copied ? 'Your number is copied.' : 'Copy the number below.'}
            </p>
            <div className="copy-row">
              <input
                className="copy-input"
                readOnly
                value={targetNumber}
                onFocus={(e) => e.currentTarget.select()}
                aria-label="Number to call"
              />
              <button className="btn" onClick={() => void copyText(targetNumber)}>Copy</button>
            </div>
            <ol>
              <li>Go to the {active.name} tab.</li>
              <li>Paste the number in the number box.</li>
              <li>Press Call, then allow the microphone.</li>
              <li>Wait for the other person to answer.</li>
            </ol>
          </div>
        )}

        <div className="service-list">
          {SERVICES.map((s) => (
            <div className="service-card" key={s.id}>
              <div className="service-head">
                <strong>{s.name}</strong>
                <a href={s.url} target="_blank" rel="noopener noreferrer" className="small-link">
                  Open site
                </a>
              </div>
              <p className="service-line">{s.good}</p>
              <ul className="service-facts">
                <li><span>Free:</span> {s.free}</li>
                <li><span>Shows the other person:</span> {s.callerId}</li>
                <li><span>Account:</span> {s.account}</li>
              </ul>
              <button className="btn primary" onClick={() => openService(s)}>
                Open {s.name} &amp; copy number
              </button>
            </div>
          ))}
        </div>
      </section>

      <section className="panel">
        <h2>Your number (optional)</h2>
        <p className="hint">
          Free services do not use your number. They call from their own number, so the other
          person sees the service number, not yours. That also keeps your number private.
        </p>
        <div className="field">
          <label htmlFor="mine">Your own number (with country code)</label>
          <input
            id="mine"
            type="tel"
            inputMode="tel"
            placeholder="+91 98765 43210"
            value={myNumber}
            onChange={(e) => setMyNumber(e.target.value)}
          />
        </div>
        <p className="hint">
          Use this only to ring your own phone for free, for example to find a lost phone.
          Your Jio SIM does not need a plan for this.
        </p>
        <button className="btn" onClick={openRingMe}>Open Call2Friends &amp; ring my phone</button>
        {activeRingMe && (
          <div className="steps">
            <p className="steps-title">
              Call2Friends "Call my Phone" is open in a new tab. {copied ? 'Your number is copied.' : 'Copy the number below.'}
            </p>
            <div className="copy-row">
              <input
                className="copy-input"
                readOnly
                value={myCleanNumber}
                onFocus={(e) => e.currentTarget.select()}
                aria-label="Your number"
              />
              <button className="btn" onClick={() => void copyText(myCleanNumber)}>Copy</button>
            </div>
            <ol>
              <li>Paste your number in the box on the Call2Friends tab.</li>
              <li>Press Call. Your own phone will ring.</li>
            </ol>
          </div>
        )}
        <p className="hint">
          Want the other person to see your own number? That needs a verified paid account on
          the service. Free calls cannot do it.
        </p>
      </section>

      <section className="panel">
        <h2>What you should know</h2>
        <ul className="facts">
          <li><strong>The other person sees the service number, not your number.</strong> For PopTox it is 218-414-1141.</li>
          <li><strong>The other person cannot call you back</strong> on that number.</li>
          <li><strong>Free time is short and limited each day.</strong> Limits can change at any time.</li>
          <li><strong>More calls need a paid account</strong> on the service. There is no free, unlimited calling to any mobile in the world.</li>
          <li><strong>No free service fills in the number from a link.</strong> This page copies the number for you. You paste it and press Call.</li>
          <li><strong>Keep the service tab open</strong> during the call. Your phone only needs internet, and the call uses your data.</li>
        </ul>
        <p className="hint">
          For free calls to US or Canada numbers only: TextFree or Google Voice. They need a US
          number to set up, so India numbers are not covered.
        </p>
      </section>
    </main>
  )
}

createRoot(document.getElementById('root')!).render(<App />)
