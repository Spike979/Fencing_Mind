import { ChevronRight, History, Trophy } from 'lucide-react'
import hero from '../assets/fencer.webp'
import { moduleIds, modules } from '../modules/catalog'

export function Home() {
  return (
    <div className="home">
      <section className="hero" aria-labelledby="page-title">
        <img className="hero-photo" src={hero} alt="" width="1680" height="672" fetchPriority="high" />
        <div className="hero-content">
          <p className="hero-label"><span aria-hidden="true" /> Trening szermierczy</p>
          <h1 id="page-title" tabIndex={-1}>FENCING <em>MIND</em></h1>
          <p className="hero-subtitle">Trenuj koncentrację. Kontroluj reakcję.</p>
        </div>
      </section>

      <section className="training" aria-labelledby="training-title">
        <h2 id="training-title">Moduły treningowe</h2>
        <ul className="training-grid" role="list">
          {moduleIds.map((id) => {
            const { title, description, icon: Icon, accent } = modules[id]
            return (
              <li key={id}>
                <a className="training-card" data-accent={accent} href={`#/${id}`}>
                  <span className="module-icon"><Icon size={28} strokeWidth={1.7} aria-hidden="true" /></span>
                  <span className="card-copy">
                    <span className="card-title">{title}</span>
                    <span className="card-description">{description}</span>
                  </span>
                  <span className="card-arrow"><ChevronRight size={20} aria-hidden="true" /></span>
                </a>
              </li>
            )
          })}
        </ul>
      </section>

      <a className="history-link" href="#/historia">
        <span className="history-icon"><History size={22} strokeWidth={1.8} aria-hidden="true" /></span>
        <span>Historia treningów</span>
        <ChevronRight className="ml-auto" size={20} aria-hidden="true" />
      </a>
      <a className="history-link" href="#/rankingi">
        <span className="history-icon"><Trophy size={22} strokeWidth={1.8} aria-hidden="true" /></span>
        <span>Rankingi TOP 10</span>
        <ChevronRight className="ml-auto" size={20} aria-hidden="true" />
      </a>
    </div>
  )
}
