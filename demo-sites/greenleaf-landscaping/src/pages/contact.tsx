import Header from "../components/Header";
import business from "../data/business.json";

export default function Contact() {
  return (
    <>
      <Header />
      <h1>Get a free estimate</h1>
      <p>{business.address}</p>
      <p>Prefer to text? Message us at 503 555 0199.</p>
    </>
  );
}
