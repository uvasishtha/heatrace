export default function DashboardHeader() {
  return (
    <header>
      <p className="eyebrow">Deployment intelligence</p>
      <h1 className="mt-1 font-serif text-5xl italic tracking-tight text-bone">
        Heatrace<span className="text-spark">.</span>
      </h1>
      <p className="mt-2 text-sm text-ash">
        See what changed in production after every deployment.
      </p>
    </header>
  );
}
