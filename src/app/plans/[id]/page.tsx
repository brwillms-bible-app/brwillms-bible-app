import { notFound } from "next/navigation";
import { PlanDetail } from "@/components/plans/PlanDetail";
import { READING_PLANS, getReadingPlan } from "@/lib/readingPlans";

export function generateStaticParams() {
  return READING_PLANS.map((plan) => ({ id: plan.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const plan = getReadingPlan(id);
  return { title: plan ? plan.title : "Reading plan" };
}

export default async function PlanDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!getReadingPlan(id)) notFound();
  return <PlanDetail planId={id} />;
}
