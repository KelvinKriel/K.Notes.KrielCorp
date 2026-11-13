import { Link, useParams } from "react-router-dom";
import { usePlans } from "../Plans/usePlans.js";

export default function Notes() {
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
          <span>Notes Title: </span>
          <input 
            value={plan.values.notes ?? ""}
            onChange={(e) => updatedPlanValue(plan.id, "notes", e.target.value)}
          />
        </label>
        <textarea
          value={plan.values.notesBody ?? ""}
          onChange={(e) => updatedPlanValue(plan.id, "notesBody", e.target.value)}
          placeholder="Write your notes here"
        />
      </section>
    );
}
            
    