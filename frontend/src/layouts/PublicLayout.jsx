import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import PageOutlet from '../components/PageOutlet'

export default function PublicLayout() {
  const { pathname, hash, key } = useLocation()

  // Scroll to a section when the URL has a hash (/#features), or to top on page change.
  useEffect(() => {
    if (hash) {
      document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth' })
    } else {
      window.scrollTo(0, 0)
    }
  }, [pathname, hash, key])

  return (
    <>
      <Navbar />
      <main id="main" tabIndex={-1} style={{ minHeight: '70vh' }}>
        <PageOutlet />
      </main>
      <Footer />
    </>
  )
}