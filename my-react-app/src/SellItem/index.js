import React, { useState } from 'react'
import './index.css'

const h = React.createElement

function optimizeImage(file) {
  return new Promise((resolve, reject) => {
    const fileUrl = URL.createObjectURL(file)
    const image = new Image()
    image.onload = () => {
      const scale = Math.min(1, 1000 / Math.max(image.width, image.height))
      const canvas = document.createElement('canvas')
      canvas.width = Math.max(1, Math.round(image.width * scale))
      canvas.height = Math.max(1, Math.round(image.height * scale))
      canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height)
      URL.revokeObjectURL(fileUrl)
      resolve(canvas.toDataURL('image/webp', 0.82))
    }
    image.onerror = () => { URL.revokeObjectURL(fileUrl); reject(new Error('This picture could not be opened. Try another image.')) }
    image.src = fileUrl
  })
}

export default function SellItem({ user, onCancel, onSubmit }) {
  const [name, setName] = useState('')
  const [category, setCategory] = useState('Books')
  const [condition, setCondition] = useState('Like new')
  const [description, setDescription] = useState('')
  const [price, setPrice] = useState('')
  const [photo, setPhoto] = useState('')
  const [photoError, setPhotoError] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function handlePhoto(event) {
    const file = event.target.files?.[0]
    if (!file) return
    setPhotoError('')
    if (!file.type.startsWith('image/')) { setPhotoError('Choose an image file.'); return }
    if (file.size > 8 * 1024 * 1024) { setPhotoError('Choose a picture smaller than 8 MB.'); return }
    try {
      const optimized = await optimizeImage(file)
      setPhoto(optimized)
    } catch (imageError) {
      setPhotoError(imageError.message)
    }
  }

  async function submit(event) {
    event.preventDefault()
    setError('')
    if (!photo) { setPhotoError('Add a photo so buyers can see your item.'); return }
    const numericPrice = Number(price)
    if (!Number.isFinite(numericPrice) || numericPrice <= 0 || numericPrice > 10000000) { setError('Enter a selling price greater than ₹0.'); return }
    setBusy(true)
    try {
      await onSubmit({ name: name.trim(), category, condition, price: Math.round(numericPrice), image: photo, description: description.trim() })
    } catch (submitError) {
      setError(submitError.message || 'We could not save your listing. Please try again.')
      setBusy(false)
    }
  }

  const photoControl = h('label', { className: 'sell-photo-control' },
    photo ? h('img', { src: photo, alt: 'Your product preview' }) : h('span', { className: 'sell-upload-placeholder' }, h('b', null, '＋'), h('strong', null, 'Add a product photo'), h('small', null, 'JPG, PNG or WEBP · up to 8 MB')),
    h('input', { type: 'file', accept: 'image/*', onChange: handlePhoto, 'aria-label': 'Upload product photo' }),
    photo && h('span', { className: 'sell-change-photo' }, 'Change photo'),
  )

  return h('main', { className: 'sell-page' },
    h('button', { className: 'sell-back', type: 'button', onClick: onCancel }, '←  Back to products'),
    h('div', { className: 'sell-heading' }, h('span', { className: 'sell-eyebrow' }, '✳  PASS A GOOD FIND ALONG'), h('h1', null, 'List something ', h('em', null, 'lovely.')), h('p', null, 'Give a book or study essential a new home with another curious student.')),
    h('form', { className: 'sell-form', onSubmit: submit },
      h('section', { className: 'sell-photo-section' }, h('div', { className: 'sell-section-title' }, h('span', null, '01'), h('div', null, h('h2', null, 'Show it off'), h('p', null, 'A clear photo helps students know what to expect.'))), photoControl, photoError && h('p', { className: 'sell-field-error', role: 'alert' }, photoError)),
      h('section', { className: 'sell-fields-section' },
        h('div', { className: 'sell-section-title' }, h('span', null, '02'), h('div', null, h('h2', null, 'The details'), h('p', null, 'A few details help the right person find your item.'))),
        h('label', { className: 'sell-field' }, 'Product name', h('input', { value: name, onChange: (event) => setName(event.target.value), placeholder: 'e.g. Biology textbook, 4th edition', maxLength: 100, required: true })),
        h('div', { className: 'sell-field-row' },
          h('label', { className: 'sell-field' }, 'Category', h('select', { value: category, onChange: (event) => setCategory(event.target.value) }, ['Books', 'Stationery', 'Other'].map((item) => h('option', { key: item, value: item }, item)))),
          h('label', { className: 'sell-field' }, 'Condition', h('select', { value: condition, onChange: (event) => setCondition(event.target.value) }, ['New', 'Like new', 'Good', 'Fair'].map((item) => h('option', { key: item, value: item }, item)))),
        ),
        h('label', { className: 'sell-field' }, 'Selling price', h('div', { className: 'sell-price-input' }, h('span', null, '₹'), h('input', { type: 'number', min: '1', max: '10000000', step: '1', value: price, onChange: (event) => setPrice(event.target.value), placeholder: 'Enter your price', required: true }))),
        h('label', { className: 'sell-field' }, 'Description ', h('span', { className: 'sell-optional' }, 'optional'), h('textarea', { rows: 4, maxLength: 600, value: description, onChange: (event) => setDescription(event.target.value), placeholder: 'Tell students a little more about your item…' })),
        h('div', { className: 'sell-interest-note' }, h('span', null, '✳'), h('p', null, h('strong', null, 'Customer interest is tracked automatically.'), h('br'), 'Your listing will show “Waiting for interest” until a student taps “I’m interested.”')),
        error && h('p', { className: 'sell-field-error', role: 'alert' }, error),
        h('div', { className: 'sell-actions' }, h('button', { className: 'sell-cancel', type: 'button', onClick: onCancel }, 'Cancel'), h('button', { className: 'sell-submit', type: 'submit', disabled: busy }, busy ? 'Listing your item…' : 'Publish my listing', h('span', null, '↗'))),
        h('p', { className: 'sell-seller-note' }, `This listing will be associated with ${user?.name || 'your account'}.`),
      ),
    ),
  )
}
