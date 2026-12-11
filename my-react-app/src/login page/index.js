import React, { useState } from 'react'
import './index.css'

const h = React.createElement

export default function LoginPage({ onLogin }) {
  const [mode, setMode] = useState('login')
  const [name, setName] = useState('')
  const [mobile, setMobile] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      const response = await fetch(`/api/auth/${mode === 'login' ? 'login' : 'register'}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin',
        body: JSON.stringify({ name, mobile }),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || 'We could not sign you in. Please try again.')
      onLogin(result.user)
    } catch (requestError) {
      setError(requestError.message || 'Could not connect. Please try again in a moment.')
    } finally {
      setBusy(false)
    }
  }

  const textInput = (label, props) => h('label', { key: label }, label, h('input', props))
  return h('main', { className: 'auth-page' },
    h('section', { className: 'auth-art', 'aria-label': 'Welcome to Bookish' },
      h('div', { className: 'auth-art-copy' }, h('span', { className: 'auth-sparkle' }, '✳'), h('p', { className: 'auth-kicker' }, 'A HAPPY PLACE FOR CURIOUS MINDS'), h('h1', null, 'Make room', h('br'), 'for ', h('em', null, 'good things.')), h('p', { className: 'auth-art-note' }, 'Your next favourite book, your new favourite pen, and a little space that’s all yours.')),
      h('div', { className: 'auth-image' }, h('img', { src: 'https://images.unsplash.com/photo-1491841550275-ad7854e35ca6?auto=format&fit=crop&w=1100&q=85', alt: 'Books and flowers on a study desk' })),
      h('span', { className: 'auth-art-stamp' }, '✿', h('small', null, 'your happy', h('br'), 'study place')),
      h('span', { className: 'auth-art-caption' }, 'A LITTLE INSPIRATION GOES A LONG WAY'),
    ),
    h('section', { className: 'auth-panel' },
      h('div', { className: 'auth-brand' }, h('span', { className: 'auth-brand-mark' }, 'b', h('span', null, '·')), h('span', null, 'bookish', h('span', { className: 'auth-period' }, '.'), h('small', null, 'your happy study place'))),
      h('div', { className: 'auth-card' },
        h('div', { className: 'auth-heading' }, h('span', { className: 'auth-eyebrow' }, '✳  WELCOME TO YOUR HAPPY PLACE'), h('h2', null, mode === 'login' ? 'Lovely to see you.' : 'Let’s get you started.'), h('p', null, mode === 'login' ? 'Enter your name and mobile number to continue.' : 'Create your Bookish account with your name and mobile number.')),
        h('div', { className: 'auth-tabs', role: 'tablist', 'aria-label': 'Choose account action' },
          h('button', { type: 'button', role: 'tab', 'aria-selected': mode === 'login', className: mode === 'login' ? 'active' : '', onClick: () => { setMode('login'); setError('') } }, 'Sign in'),
          h('button', { type: 'button', role: 'tab', 'aria-selected': mode === 'register', className: mode === 'register' ? 'active' : '', onClick: () => { setMode('register'); setError('') } }, 'Create account'),
        ),
        h('form', { className: 'auth-form', onSubmit: handleSubmit },
          textInput('Your name', { autoComplete: 'name', value: name, onChange: (event) => setName(event.target.value), placeholder: 'Enter your full name', required: true, maxLength: 80 }),
          textInput('Mobile number', { type: 'tel', autoComplete: 'tel', inputMode: 'tel', value: mobile, onChange: (event) => setMobile(event.target.value), placeholder: '+91 98765 43210', required: true, maxLength: 20 }),
          h('p', { className: 'auth-phone-note' }, 'Use the same name and mobile number when you come back.'),
          error && h('p', { className: 'auth-error', role: 'alert' }, error),
          h('button', { className: 'auth-submit', type: 'submit', disabled: busy }, busy ? 'Just a moment…' : mode === 'login' ? 'Sign in to your account' : 'Create my account', h('span', null, '↗')),
        ),
        h('p', { className: 'auth-terms' }, 'By continuing, you agree to our ', h('a', { href: '#terms' }, 'Terms'), ' and ', h('a', { href: '#privacy' }, 'Privacy Policy'), '.'),
      ),
      h('p', { className: 'auth-footnote' }, h('span', null, '✿'), ' Thoughtfully picked, for students like you.'),
    ),
  )
}
