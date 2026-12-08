import { Link } from "react-router-dom";
import { HiCheck } from "react-icons/hi2";
import PageTitle from "@/components/PageTitle";
import { Button } from "@/components/ui/button";
import { useAccount } from "@/lib/useAccount";

const plans = [
  { name: "Free", price: "₹0", note: "for everyone", features: ["2 courses", "Up to 10 chapters per course", "A video for every chapter", "Progress and certificates"] },
  { name: "Extended", price: "On request", note: "for teams and teachers", features: ["More courses", "Up to 30 chapters per course", "Everything in Free", "Direct support"], highlight: true },
];

const Upgrade = () => {
  const { account, isAdmin } = useAccount();
  return (
    <div className="mx-auto max-w-4xl">
      <PageTitle title="Upgrade | UpSkillr" />
      <h1 className="text-3xl font-bold tracking-tight">Plans</h1>
      <p className="mt-1 text-muted-foreground">
        {isAdmin ? "You're an admin, so you have no course limit." : `You've created ${account?.courseCount ?? 0} of ${account?.courseLimit ?? 2} free courses.`}
      </p>
      <div className="mt-8 grid gap-5 md:grid-cols-2">
        {plans.map((plan) => (
          <div key={plan.name} className={`rounded-2xl border p-6 ${plan.highlight ? "border-primary bg-primary/5 ring-2 ring-primary/20" : "bg-card"}`}>
            <p className="font-semibold">{plan.name}</p>
            <p className="mt-3 text-3xl font-bold">{plan.price}</p>
            <p className="text-sm text-muted-foreground">{plan.note}</p>
            <ul className="mt-6 space-y-2 text-sm">
              {plan.features.map((f) => <li key={f} className="flex items-center gap-2"><HiCheck className="text-brand" /> {f}</li>)}
            </ul>
            {plan.highlight ? (
              <Button asChild variant="startButton" className="mt-6 w-full"><Link to="/contact">Contact us</Link></Button>
            ) : (
              <Button variant="outline" className="mt-6 w-full" disabled>Your current plan</Button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default Upgrade;
