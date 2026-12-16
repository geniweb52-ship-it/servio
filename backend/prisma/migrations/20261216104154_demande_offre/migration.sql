-- AlterTable
ALTER TABLE "Subscription" ADD COLUMN     "requestedAt" TIMESTAMP(3),
ADD COLUMN     "requestedCycle" "BillingCycle",
ADD COLUMN     "requestedPlanId" "PlanId";
