import { isRedSuit, suitSymbol, type Card } from "@/lib/cards";

export function PlayingCard({
  card,
  hidden = false,
  selected = false,
  onSelect,
}: {
  card?: Card;
  hidden?: boolean;
  selected?: boolean;
  onSelect?: () => void;
}) {
  const faceUp = Boolean(card) && !hidden;
  const className = [
    "playing-card",
    faceUp ? "face-in" : "back deal-in",
    faceUp && card && isRedSuit(card.suit) ? "red" : "",
    selected ? "selected-card" : "",
    onSelect ? "playable-card" : "",
  ]
    .filter(Boolean)
    .join(" ");

  if (!faceUp || !card) {
    const id = card ? `${card.rank}${card.suit}` : "empty";
    return <div key={`down-${id}`} className={className} role="img" aria-label="Face-down card" />;
  }

  const symbol = suitSymbol(card.suit);
  const body = (
    <div className={className} role="img" aria-label={`${card.rank} of ${card.suit}`}>
      <span>
        {card.rank}
        {symbol}
      </span>
      <strong>{symbol}</strong>
    </div>
  );
  if (!onSelect) return body;
  return (
    <button type="button" className="card-button" onClick={onSelect} aria-pressed={selected}>
      {body}
    </button>
  );
}

export function CardRow({ children }: { children: React.ReactNode }) {
  return <div className="card-row">{children}</div>;
}
