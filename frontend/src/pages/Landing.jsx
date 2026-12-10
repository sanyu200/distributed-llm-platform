import '../components/landing/landing.css'
import Hero from '../components/landing/Hero'
import Insights from '../components/landing/Insights'
import Features from '../components/landing/Features'
import About from '../components/landing/About'
import Expertise from '../components/landing/Expertise'
import CallToAction from '../components/landing/CallToAction'

export default function Landing() {
  return (
    <div className="landing">
      <Hero />
      <Insights />
      <Features />
      <About />
      <Expertise />
      <CallToAction />
    </div>
  )
}