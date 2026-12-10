import { Link } from 'react-router-dom'
import { Trans, useTranslation } from 'react-i18next'
import { ArrowRight, Droplets, History, Languages, Leaf, MessageSquare, Smartphone, Sprout } from 'lucide-react'
import useAuth from '../../hooks/useAuth'
import ParticleBackground from './ParticleBackground'
import './Hero.css'

const FACTS = [
  { icon: Languages, key: 'languages' },
  { icon: History, key: 'history' },
  { icon: Smartphone, key: 'devices' },
]

function FloatCard({ icon: Icon, tone, pos, title, text }) {
  return (
    <div className={`hv-card hv-card--${pos}`}>
      <span className={`hv-card__icon hv-card__icon--${tone}`}><Icon size={20} /></span>
      <span className="hv-card__body">
        <strong>{title}</strong>
        <small>{text}</small>
      </span>
    </div>
  )
}

export default function Hero() {
  const { t } = useTranslation()
  const { isAuthenticated } = useAuth()

  return (
    <section className="hero l-dark">
      <ParticleBackground count={44} seed={7} />

      <div className="l-container hero__grid">
        <div className="hero__content">
          <span className="l-eyebrow">{t('landing.hero.eyebrow')}</span>

          <h1 className="hero__headline">
            <Trans
              i18nKey="landing.hero.title"
              components={{ hl: <span className="hl" />, dot: <span className="hero__dot" /> }}
            />
          </h1>

          <p className="hero__subtitle">{t('landing.hero.subtitle')}</p>

          <div className="hero__actions">
            <Link to={isAuthenticated ? '/chat' : '/register'} className="btn btn-accent btn-lg">
              {isAuthenticated ? t('landing.hero.openAssistant') : t('landing.hero.getStarted')}
              <ArrowRight size={18} className="icon-flip" />
            </Link>
            <Link to="/#features" className="btn btn-outline btn-lg">{t('landing.hero.explore')}</Link>
          </div>

          <ul className="hero__facts">
            {FACTS.map(({ icon: Icon, key }) => (
              <li key={key}><Icon size={18} aria-hidden="true" /> {t(`landing.hero.facts.${key}`)}</li>
            ))}
          </ul>
        </div>

        <div className="hero__visual">
          <div className="hv" aria-hidden="true">
            <div className="hv__glow" />
            <div className="hv__ring hv__ring--outer" />
            <div className="hv__ring hv__ring--inner" />
            <div className="hv__core"><Sprout size={54} strokeWidth={1.6} /></div>

            <FloatCard pos="a" tone="lime" icon={Leaf}
              title={t('landing.hero.cards.a.title')} text={t('landing.hero.cards.a.text')} />
            <FloatCard pos="b" tone="gold" icon={Droplets}
              title={t('landing.hero.cards.b.title')} text={t('landing.hero.cards.b.text')} />
            <FloatCard pos="c" tone="green" icon={MessageSquare}
              title={t('landing.hero.cards.c.title')} text={t('landing.hero.cards.c.text')} />
          </div>
          <p className="hv__note">{t('landing.hero.visualNote')}</p>
        </div>
      </div>
    </section>
  )
}
