import { Link, useParams } from "react-router-dom";
import { usePlans } from "../Plans/usePlans.js";

export default function Brainstorm() {
    const { planId } = useParams();
    const { plans, updatedPlanValue } = usePlans();
    const plan = plans.find((p) => p.id === planId);

    if(!plan) {
        return <p>Plan not found. <Link to="/plans">Go back to plans</Link></p>;
    }

    return (
      <section> 
        <Link to="/plans">Back to Plans</Link>
        <label> 
          <span>Brainstorm Title: </span>
          <input 
            value={plan.values.brainstorm ?? ""}
            onChange={(e) => updatedPlanValue(plan.id, "brainstorm", e.target.value)}
          />
        </label>
        <textarea
          value={plan.values.brainstormBody ?? ""}
          onChange={(e) => updatedPlanValue(plan.id, "brainstormBody", e.target.value)}
          placeholder="Write your brainstorm ideas here"
        />
      </section>
    );
}
            
    