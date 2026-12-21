import { PlanList } from "@/components/plans/PlanList";
import { PageBack } from "@/components/PageBack";

export const metadata = { title: "Reading plans" };

export default function PlansPage() {
  return (
    <div className="plans-page-wrap">
      <PageBack selfPath="/plans" />
      <PlanList />
    </div>
  );
}
