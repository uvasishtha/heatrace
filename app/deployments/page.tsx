import DeploymentList from "@/components/DeploymentList";
import { deployments } from "@/app/lib/deployment-data";
import Link from "next/link";

export default function DeploymentsPage() {
  return (
    <main className="min-h-screen p-8">
      <div className="mx-auto max-w-7xl">
        <p className="mb-6 border border-ember/30 bg-ember/5 px-4 py-3 text-xs leading-5 text-ash"><span className="font-medium text-ember">Separate demo · simulated data.</span> This environment does not use your private AI usage workspace. <Link href="/" className="ml-1 text-bone underline decoration-line underline-offset-4 hover:text-spark">Return to usage overview</Link></p>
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
