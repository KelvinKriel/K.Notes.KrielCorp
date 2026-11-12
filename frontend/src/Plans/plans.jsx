import { useState } from "react";
import './plans.css';

function Plans() {
  const [newPlans, setNewPlans] = useState([
    'Start Time', 
    'Team',
    'Subject',
    'Company',
    'Objective',
    'Time Limit',
    'Brainstorm',
    'Notes',
    'Final Plan',
  ]);
  const [planHistory, setPlanHistory] = useState([]);

  const handleAddPlan = () => {
    const newPlan = prompt('Enter a new plan: ');
    if (newPlan) {
      setNewPlans([...newPlans, newPlan]);
      setPlanHistory([...planHistory, newPlan]);
    }
  };

  const handleDeletePlan = (index) => {
    const updatedPlans = newPlans.filter((_, i) => i !== index);
    setNewPlans(updatedPlans);
  }
   
  const handleEditPlan = (index) => {
    const updatedPlan = prompt('Edit the plan: ', newPlans[index]);
    if (updatedPlan) {
      const updatedPlans = [...newPlans];
      updatedPlans[index] = updatedPlan;
      setNewPlans(updatedPlans);
    }
  };

  const handleInputChange = (index, value) => {
    const updatedPlans = [...newPlans];
    updatedPlans[index] = value;
    setNewPlans(updatedPlans);
  };

  return (
    <div className="plans-container">
      <h1>Final Plan Sheets</h1>
        <button onClick={handleAddPlan}>Add a new plan</button>
        <search placeholder="Search plans..." onChange={(e) => {
          const searchTerm = e.target.value.toLowerCase();
          const filteredPlans = planHistory.filter(plan => plan.toLowerCase().includes(searchTerm));
          setNewPlans(filteredPlans);
        }}/>  
        <div className="plans-list">
          <PlansList
            plans={newPlans}
            onDelete={handleDeletePlan}
            onEdit={handleEditPlan}
            onInputChange={handleInputChange}
          />
        </div>
    </div>      
  );
}

export default Plans;