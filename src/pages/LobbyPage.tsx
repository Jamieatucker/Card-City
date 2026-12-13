import { Link } from "react-router-dom";

const POSTERS = [
  {
    href: "/blackjack",
    kicker: "21",
    title: "Blackjack",
    copy: "Hit, stand, double, or split. Blackjack pays 3 to 2. The dealer stands on every 17.",
  },
  {
    href: "/poker",
    kicker: "Hold'em",
    title: "Texas Hold'em",
    copy: "Heads-up against the house. Two hole cards, five community cards, blinds of 10 and 20.",
  },
  {
    href: "/roulette",
    kicker: "38",
    title: "Roulette",
    copy: "American wheel with 0 and 00. Each pocket is chosen with an equal 1 in 38 chance.",
  },
  {
    href: "/stats",
    kicker: "Charts",
    title: "Your night",
    copy: "D3 charts for wins, losses, win percentage, and the hands or numbers you see most.",
  },
];

export function LobbyPage() {
  return (
    <section className="hero">
      <p className="eyebrow">Tropical nights, local tables</p>
      <h1>Play the strip without leaving the room.</h1>
      <p className="lede">
        Card City deals blackjack, Texas hold&apos;em, and American roulette from one wallet. The shoe is shuffled once
        per hand. Everything saves on this device.
      </p>
      <div className="poster-grid">
        {POSTERS.map((poster) => (
          <Link key={poster.href} to={poster.href} className="poster">
            <span>{poster.kicker}</span>
            <h2>{poster.title}</h2>
            <p>{poster.copy}</p>
          </Link>
        ))}
      </div>
    </section>
  );
}
