import React, { useEffect, useMemo, useState } from 'react'
import ProductItem from '../ProductItem/index.js'
import SellItem from '../SellItem/index.js'
import './index.css'

const h = React.createElement

const products = [
  { id: 1, name: 'The Midnight Library', author: 'Matt Haig', category: 'Books', type: 'Fiction', price: 1091, oldPrice: 1344, rating: '4.9', badge: 'BESTSELLER', image: 'photo-1544947950-fa07a98d237f', tone: 'lavender' },
  { id: 2, name: 'The Psychology of Money', author: 'Morgan Housel', category: 'Books', type: 'Non-fiction', price: 1218, rating: '4.8', badge: 'STUDENT PICK', image: 'photo-1512820790803-83ca734da794', tone: 'peach' },
  { id: 3, name: 'Pastel Study Set', author: '6 highlighters · 3 pens', category: 'Stationery', type: 'Study tools', price: 839, rating: '4.9', badge: 'BACK IN STOCK', image: 'photo-1455390582262-044cdead277a', tone: 'mint' },
  { id: 4, name: 'The Creative Act', author: 'Rick Rubin', category: 'Books', type: 'Creativity', price: 1512, oldPrice: 1848, rating: '4.7', badge: '−18%', image: 'photo-1519682337058-a94d519337bc', tone: 'blue' },
  { id: 5, name: 'Everyday Notes Journal', author: 'Undated · 160 pages', category: 'Stationery', type: 'Notebooks', price: 945, rating: '4.8', image: 'photo-1531346878377-a5be20888e57', tone: 'peach' },
  { id: 6, name: 'Atomic Habits', author: 'James Clear', category: 'Books', type: 'Self-growth', price: 1343, rating: '5.0', badge: 'STUDENT PICK', image: 'photo-1516979187457-637abb4f9353', tone: 'mint' },
  { id: 7, name: 'Classic Ballpoint Pens', author: 'Set of 5 · Smooth ink', category: 'Stationery', type: 'Writing', price: 546, rating: '4.6', image: 'photo-1583485088034-697b5bc54ccd', tone: 'lavender' },
  { id: 8, name: 'Ikigai', author: 'Héctor García & Francesc Miralles', category: 'Books', type: 'Wellbeing', price: 1155, oldPrice: 1428, rating: '4.8', badge: '−19%', image: 'photo-1543002588-bfa74002ed7e', tone: 'blue' },
]

const categories = ['All products', 'Books', 'Fiction', 'Non-fiction', 'Stationery', 'Study tools', 'Notebooks', 'Writing', 'Self-growth', 'Creativity', 'Wellbeing', 'Other']

export default function ProductPage({ user, onSignOut }) {
  const [category, setCategory] = useState('All products')
  const [query, setQuery] = useState('')
  const [cart, setCart] = useState({})
  const [cartOpen, setCartOpen] = useState(false)
  const [notice, setNotice] = useState('')
  const [selectedProduct, setSelectedProduct] = useState(null)
  const [sellerItems, setSellerItems] = useState([])
  const [showSell, setShowSell] = useState(false)

  useEffect(() => {
    fetch('/api/auth/listings', { credentials: 'same-origin' })
      .then(async (response) => {
        const result = await response.json()
        if (!response.ok) throw new Error(result.error || 'Could not load listings.')
        setSellerItems(result.listings || [])
      })
      .catch(() => setNotice('Community listings are temporarily unavailable.'))
  }, [])

  const allProducts = useMemo(() => [...sellerItems, ...products], [sellerItems])
  const visibleProducts = useMemo(() => allProducts.filter((product) => {
    const categoryMatch = category === 'All products' || product.category === category || product.type === category
    const queryMatch = `${product.name} ${product.author} ${product.category} ${product.type}`.toLowerCase().includes(query.toLowerCase())
    return categoryMatch && queryMatch
  }), [allProducts, category, query])
  const cartCount = Object.values(cart).reduce((sum, count) => sum + count, 0)
  const subtotal = allProducts.reduce((sum, product) => sum + product.price * (cart[product.id] || 0), 0)

  function addToCart(product, amount = 1) {
    setCart((current) => ({ ...current, [product.id]: (current[product.id] || 0) + amount }))
    setNotice(`${product.name}${amount > 1 ? ` × ${amount}` : ''} added to your bag`)
    window.setTimeout(() => setNotice(''), 2000)
  }

  async function submitListing(details) {
    const response = await fetch('/api/auth/listings', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify(details),
    })
    const result = await response.json()
    if (!response.ok) throw new Error(result.error || 'Could not save this listing.')
    setSellerItems((current) => [result.listing, ...current])
    setCategory('All products')
    setQuery('')
    setShowSell(false)
    setNotice('Your listing is live. Customer interest will appear on the item.')
    window.setTimeout(() => setNotice(''), 3200)
  }

  async function toggleInterest(id) {
    try {
      const response = await fetch(`/api/auth/listings/${encodeURIComponent(id)}/interest`, { method: 'POST', credentials: 'same-origin' })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || 'Could not update interest.')
      setSellerItems((current) => current.map((listing) => listing.id === id ? result.listing : listing))
      setSelectedProduct((current) => current?.id === id ? result.listing : current)
    } catch (error) {
      setNotice(error.message)
      window.setTimeout(() => setNotice(''), 2800)
    }
  }

  function goHome() {
    setSelectedProduct(null)
    setShowSell(false)
    setCategory('All products')
    setQuery('')
    setCartOpen(false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const productCards = visibleProducts.map((product) => h('article', { className: 'catalog-card', key: product.id },
    h('div', { className: `catalog-image ${product.tone}` },
      h('img', { src: product.imageIsUrl ? product.image : `https://images.unsplash.com/${product.image}?auto=format&fit=crop&w=700&q=80`, alt: product.name, loading: 'lazy' }),
      h('button', { className: 'catalog-image-open', type: 'button', 'aria-label': `View details for ${product.name}`, onClick: () => setSelectedProduct(product) }),
      product.badge && h('span', { className: 'catalog-badge' }, product.badge),
      h('button', { className: 'catalog-heart', type: 'button', 'aria-label': `Save ${product.name}`, onClick: (event) => { event.currentTarget.classList.toggle('saved'); event.currentTarget.textContent = event.currentTarget.classList.contains('saved') ? '♥' : '♡' } }, '♡'),
      h('button', { className: 'catalog-add', type: 'button', onClick: () => addToCart(product) }, 'Add to bag', h('span', null, '+')),
    ),
    h('div', { className: 'catalog-details' },
      h('div', { className: 'catalog-meta' }, h('span', null, product.type), h('span', { className: 'catalog-rating' }, '★ ', product.rating)),
      h('h3', null, h('button', { className: 'catalog-title-open', type: 'button', onClick: () => setSelectedProduct(product) }, product.name)), h('p', { className: 'catalog-author' }, product.author),
      h('div', { className: 'catalog-price' }, h('strong', null, `₹${product.price.toLocaleString('en-IN')}`), product.oldPrice && h('del', null, `₹${product.oldPrice.toLocaleString('en-IN')}`)),
      product.isSellerListing && h('div', { className: 'catalog-interest-row' },
        h('span', { className: 'catalog-demand' }, product.interestCount ? `${product.interestCount} interested` : 'Waiting for interest'),
        product.listedByMe ? h('span', { className: 'catalog-owned' }, 'Your listing') : h('button', { type: 'button', className: product.interestedByMe ? 'catalog-interest-button active' : 'catalog-interest-button', onClick: () => toggleInterest(product.id), 'aria-pressed': Boolean(product.interestedByMe) }, product.interestedByMe ? 'Interested ✓' : 'I’m interested'),
      ),
    ),
  ))

  const cartContents = allProducts.filter((product) => cart[product.id]).map((product) => h('div', { className: 'catalog-cart-item', key: product.id },
    h('img', { src: product.imageIsUrl ? product.image : `https://images.unsplash.com/${product.image}?auto=format&fit=crop&w=160&q=70`, alt: '' }),
    h('div', null, h('b', null, product.name), h('small', null, `₹${product.price.toLocaleString('en-IN')} · Qty ${cart[product.id]}`), h('button', { type: 'button', onClick: () => setCart((current) => { const next = { ...current }; if (next[product.id] === 1) delete next[product.id]; else next[product.id] -= 1; return next }) }, 'Remove one')),
    h('strong', null, `₹${(product.price * cart[product.id]).toLocaleString('en-IN')}`),
  ))

  return h('div', { className: 'catalog-page' },
    h('div', { className: 'catalog-promo' }, '✳  Little joys for your study days  ·  Free delivery on orders over ₹999'),
    h('header', { className: 'catalog-header' },
      h('a', { className: 'catalog-brand', href: '#top', 'aria-label': 'Bookish home' }, h('span', { className: 'catalog-mark' }, 'b', h('i', null, '·')), h('span', null, 'bookish', h('i', null, '.'), h('small', null, 'your happy study place'))),
      h('label', { className: 'catalog-search' }, h('span', null, '⌕'), h('input', { type: 'search', value: query, onChange: (event) => setQuery(event.target.value), placeholder: 'Search books and stationery…', 'aria-label': 'Search products' })),
      h('button', { type: 'button', className: 'catalog-home', onClick: goHome, 'aria-label': 'Go to home and show all products', title: 'Home' }, h('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' }, h('path', { d: 'M3.5 10.5 12 3.8l8.5 6.7M5.5 9.2v10h5v-6h3v6h5v-10' }))),
      h('div', { className: 'catalog-user' }, h('span', { className: 'catalog-greeting' }, `Hello, ${user?.name?.split(' ')[0] || 'reader'}!`), h('button', { type: 'button', className: 'catalog-sell', onClick: () => { setSelectedProduct(null); setShowSell(true) } }, '+ Sell'), h('button', { type: 'button', className: 'catalog-bag', onClick: () => setCartOpen(true) }, '♡ Bag ', h('b', null, cartCount)), h('button', { type: 'button', className: 'catalog-signout', onClick: onSignOut }, 'Sign out')),
    ),
    selectedProduct ? h(ProductItem, { product: selectedProduct, onBack: () => setSelectedProduct(null), onAdd: addToCart, onInterest: toggleInterest }) : showSell ? h(SellItem, { user, onCancel: () => setShowSell(false), onSubmit: submitListing }) : h('main', { id: 'top', className: 'catalog-main' },
      h('section', { className: 'catalog-intro' }, h('span', { className: 'catalog-kicker' }, '✳  THE BOOKISH SHELF'), h('h1', null, 'Find your next ', h('em', null, 'favourite.'), ' ✿'), h('p', null, 'Good books, happy desks, and thoughtful finds for curious minds.'), h('span', { className: 'catalog-total' }, `${visibleProducts.length} ${visibleProducts.length === 1 ? 'lovely find' : 'lovely finds'}`)),
      h('nav', { className: 'catalog-categories', 'aria-label': 'Product categories' }, categories.map((item) => h('button', { key: item, type: 'button', className: category === item ? 'selected' : '', 'aria-pressed': category === item, onClick: () => setCategory(item) }, item))),
      h('section', { className: 'catalog-results', 'aria-live': 'polite' }, productCards.length ? h('div', { className: 'catalog-grid' }, productCards) : h('div', { className: 'catalog-empty' }, h('span', null, '☁'), h('h2', null, 'No finds for that search.'), h('p', null, 'Try another search or choose a different category.'), h('button', { type: 'button', onClick: () => { setCategory('All products'); setQuery('') } }, 'Show all products ↗'))),
    ),
    h('footer', { className: 'catalog-footer' }, 'For the love of learning — and all the lovely things that come with it. ', h('span', null, '♥')),
    notice && h('div', { className: 'catalog-toast', role: 'status' }, '✿  ', notice),
    cartOpen && h('div', { className: 'catalog-backdrop', onClick: () => setCartOpen(false) }, h('aside', { className: 'catalog-drawer', onClick: (event) => event.stopPropagation(), 'aria-label': 'Shopping bag' },
      h('div', { className: 'catalog-drawer-head' }, h('div', null, h('span', null, 'YOUR HAPPY LITTLE BAG'), h('h2', null, `My bag (${cartCount})`)), h('button', { type: 'button', onClick: () => setCartOpen(false), 'aria-label': 'Close bag' }, '×')),
      cartCount ? h(React.Fragment, null, h('div', { className: 'catalog-cart-list' }, cartContents), h('div', { className: 'catalog-subtotal' }, h('div', null, h('span', null, 'Subtotal'), h('b', null, `₹${subtotal.toLocaleString('en-IN')}`)), h('small', null, 'Shipping calculated at checkout.'), h('button', { type: 'button', onClick: () => setNotice('Checkout is coming soon — thanks for shopping Bookish!') }, 'Continue to checkout  ↗'))) : h('div', { className: 'catalog-empty-bag' }, h('span', null, '▤'), h('h3', null, 'Your bag is having a quiet day.'), h('p', null, 'Add something that makes studying feel good.'), h('button', { type: 'button', onClick: () => setCartOpen(false) }, 'Keep browsing ↗')),
    )),
  )
}
