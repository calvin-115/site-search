import business from "../data/business.json";

export default function Header() {
  return (
    <header>
      <strong>{business.name}</strong>
      <a href={`tel:${business.phone}`}>{business.phone}</a>
    </header>
  );
}
