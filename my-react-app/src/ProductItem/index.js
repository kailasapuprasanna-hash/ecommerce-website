import React, { useState } from 'react'
import './index.css'

const h = React.createElement

const productNotes = {
  1: { intro: 'A quietly magical story about the lives we might have lived, and the small choices that can change everything.', highlights: ['A thoughtful, imaginative read', 'A lovely pick for book club conversations', 'A comforting story for a slow evening'], label: 'A story to get lost in' },
  2: { intro: 'A fresh, accessible look at the ways people think about money, behaviour, and the choices that shape a life.', highlights: ['Short, easy-to-read chapters', 'Ideas you can return to over time', 'A popular pick for curious minds'], label: 'A student favourite' },
  3: { intro: 'A cheerful little desk set for colour-coding notes, marking key ideas, and making revision feel more personal.', highlights: ['Six pastel highlighters', 'Three smooth-writing pens', 'A handy set for notes and planners'], label: 'A brighter study desk' },
  4: { intro: 'A generous collection of reflections and prompts on creativity, practice, and making room for new ideas.', highlights: ['Thoughtful prompts for creative practice', 'A good companion for journaling', 'Pick it up for a page or stay awhile'], label: 'For curious creators' },
  5: { intro: 'A simple, undated notebook for lecture notes, lists, sketches, and all the thoughts that need somewhere to land.', highlights: ['Undated pages you can start anytime', '160 pages for ideas and notes', 'Works for class, planning, or journaling'], label: 'A fresh page, whenever' },
  6: { intro: 'A practical guide to building small habits and making steady progress, one manageable step at a time.', highlights: ['Clear, approachable ideas', 'Useful for routines and study goals', 'A favourite for personal growth'], label: 'Small steps, big change' },
  7: { intro: 'Reliable everyday pens with a comfortable feel, ready for class notes, quick lists, and exam revision.', highlights: ['Five pens in one set', 'Smooth ballpoint writing', 'A useful everyday desk essential'], label: 'Ready for every note' },
  8: { intro: 'A gentle invitation to explore purpose, daily rituals, and the small things that make life feel meaningful.', highlights: ['A light, reflective read', 'Ideas for everyday wellbeing', 'A popular gift for thoughtful readers'], label: 'A little everyday inspiration' },
}

export default function ProductItem({ product, onBack, onAdd, onInterest }) {
  const [quantity, setQuantity] = useState(1)
  const notes = productNotes[product.id] || { intro: 'A thoughtful find for your reading list or study desk.', highlights: ['Picked for curious students', 'A lovely addition to your study routine', 'Available from the Bookish shelf'], label: 'Picked for you' }
  const isBook = product.category === 'Books'

  return h('main', { className: 'product-detail' },
    h('button', { className: 'detail-back', type: 'button', onClick: onBack }, '←  Back to all products'),
    h('nav', { className: 'detail-crumbs', 'aria-label': 'Breadcrumb' }, h('span', null, 'Bookish shelf'), h('span', null, '/'), h('span', null, product.category), h('span', null, '/'), h('strong', null, product.name)),
    h('section', { className: 'detail-layout' },
      h('div', { className: 'detail-gallery' },
        h('div', { className: `detail-main-image ${product.tone}` }, h('img', { src: product.imageIsUrl ? product.image : `https://images.unsplash.com/${product.image}?auto=format&fit=crop&w=1000&q=85`, alt: product.name })),
        h('div', { className: 'detail-image-caption' }, h('span', null, '✳'), ' Thoughtfully picked for curious minds'),
      ),
      h('div', { className: 'detail-info' },
        h('span', { className: 'detail-label' }, '✳  ', notes.label.toUpperCase()),
        h('p', { className: 'detail-category' }, product.category, '  ·  ', product.type),
        h('h1', null, product.name),
        h('p', { className: 'detail-byline' }, isBook ? 'by ' : '', product.author),
        h('div', { className: 'detail-rating' }, h('span', null, '★★★★★'), h('b', null, product.rating), h('span', null, 'Loved by Bookish readers')),
        h('div', { className: 'detail-price' }, h('strong', null, `₹${product.price.toLocaleString('en-IN')}`), product.oldPrice && h('del', null, `₹${product.oldPrice.toLocaleString('en-IN')}`), product.oldPrice && h('span', null, 'A little saving for you')),
        h('p', { className: 'detail-intro' }, product.description || notes.intro),
        product.isSellerListing && h('div', { className: 'detail-interest-status' }, h('span', null, product.interestCount > 0 ? '✳' : '◌'), h('div', null, h('b', null, product.interestCount > 0 ? `${product.interestCount} ${product.interestCount === 1 ? 'student is' : 'students are'} interested` : 'Waiting for customer interest'), h('small', null, product.listedByMe ? 'This is your listing. We’ll show interest here.' : 'Interest is counted from signed-in shoppers.')), !product.listedByMe && h('button', { type: 'button', className: product.interestedByMe ? 'interested' : '', onClick: () => onInterest(product.id), 'aria-pressed': Boolean(product.interestedByMe) }, product.interestedByMe ? 'Interested ✓' : 'I’m interested')),
        h('div', { className: 'detail-highlights-title' }, 'A few things to love'),
        h('ul', { className: 'detail-highlights' }, notes.highlights.map((item) => h('li', { key: item }, h('span', null, '✿'), item))),
        h('div', { className: 'detail-purchase' },
          h('div', { className: 'detail-quantity', 'aria-label': 'Quantity' }, h('button', { type: 'button', onClick: () => setQuantity((count) => Math.max(1, count - 1)), 'aria-label': 'Decrease quantity' }, '−'), h('span', null, quantity), h('button', { type: 'button', onClick: () => setQuantity((count) => Math.min(10, count + 1)), 'aria-label': 'Increase quantity' }, '+')),
          h('button', { className: 'detail-add', type: 'button', onClick: () => onAdd(product, quantity) }, 'Add to my bag', h('span', null, '↗')),
        ),
        h('div', { className: 'detail-delivery' }, h('span', null, '↗'), h('div', null, h('b', null, 'A little something, on its way'), h('small', null, 'Free delivery on orders over ₹999.'))),
      ),
    ),
    h('section', { className: 'detail-about' }, h('div', null, h('span', { className: 'detail-label' }, 'A LITTLE MORE ABOUT IT'), h('h2', null, 'Good things for your ', h('em', null, 'everyday.'))), h('p', null, notes.intro, ' ', isBook ? `A lovely choice for readers who enjoy ${product.type.toLowerCase()} and want something thoughtful to take along between classes and quiet moments.` : `A useful ${product.type.toLowerCase()} essential for your desk, your bag, and those little study rituals that help you feel ready.`)),
  )
}
