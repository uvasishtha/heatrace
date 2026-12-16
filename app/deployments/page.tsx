import DeploymentList from "@/components/DeploymentList";
import { deployments } from "@/app/lib/deployment-data";

export default function DeploymentsPage() {
  return (
    <main className="min-h-screen p-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8">
          <p className="eyebrow">Deployment intelligence</p>
          <h1 className="mt-1 font-serif text-4xl italic text-bone">Deployments</h1>
          <p className="mt-2 text-ash">All deployment activity across services. Filter and sort to investigate.</p>
        </div>
        <DeploymentList deployments={deployments} />
      </div>
    </main>
  );
}
