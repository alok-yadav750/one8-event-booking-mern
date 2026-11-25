import ImageWithFallback from "./ImageWithFallback.jsx";

const HERO_IMAGE =
  "https://media.assettype.com/delhiwants%2F2026-06-15%2F9sr2m1d0%2FVirat-Kohli-Karan-Aujla-to-Share-the-Stage-in-Delhi-for-One8-Event-on-June-21.jpg?rect=0%2C249%2C1080%2C608";

export default function Hero({ onExplore }) {
  return (
    <section className="hero" aria-labelledby="hero-title">
      <div className="hero-inner">
        <div>
          <h1 id="hero-title">Book Your <span>Favourite Events</span></h1>
          <p className="lead">Music concerts, sports tournaments and shopping events - discover them, pick your tickets and get an instant booking reference.</p>
          <div className="hero-actions">
            {/* scrolls smoothly to the events section */}
            <button className="btn" onClick={onExplore}>Explore Events</button>
          </div>
        </div>
        <div className="hero-image">
          <ImageWithFallback src={HERO_IMAGE} alt="One8 event highlight" loading="eager" />
        </div>
      </div>
    </section>
  );
}
