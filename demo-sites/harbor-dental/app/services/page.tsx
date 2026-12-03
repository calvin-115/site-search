const services = ["Cleanings & exams", "Teeth whitening", "Crowns & bridges", "Emergency visits"];

export default function Services() {
  return (
    <main>
      <h1>Our services</h1>
      <ul>{services.map((service) => <li key={service}>{service}</li>)}</ul>
    </main>
  );
}
