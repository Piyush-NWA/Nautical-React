"use client";

import { useState, useEffect } from "react";
import { Button } from "./ui/button";
import { RadioGroup, RadioGroupItem } from "./ui/radio-group";
import { Label } from "./ui/label";
import axios from "axios";

// --- INTERFACES AND INITIAL DATA ---
interface Parameter { name: string; value: number; benchmark: number; evaluation: "pass" | "fail" | null; status?: string; successMessage?: string; }
interface DetailsData { performance: Parameter[]; quality: Parameter[]; }
const initialData: DetailsData = { performance: [{ name: "Thrust", value: 0, benchmark: 0, evaluation: null },{ name: "Overall Efficiency", value: 0, benchmark: 0, evaluation: null },{ name: "Max Vibration", value: 0, benchmark: 0, evaluation: null }], quality: [{ name: "Blade Weight", value: 0, benchmark: 0, evaluation: null },{ name: "Static Balanced", value: 0, benchmark: 0, evaluation: null },{ name: "Aesthetics", value: 0, benchmark: 0, evaluation: null }]};

interface DashboardProps {
  propId: string;
  username: string;
  companyName: string;
  onLogout: () => void;
}

export default function NauticalMinesDashboard({ propId, username, companyName, onLogout }: DashboardProps) {
  const [activeTab, setActiveTab] = useState<"performance" | "quality">("performance");
  const [showDisabledMessage, setShowDisabledMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [data, setData] = useState<DetailsData>(initialData);
  const [isLoading, setIsLoading] = useState(true); // State to manage initial data load

  // --- DATA FETCHING AND PERSISTENCE ---

  useEffect(() => {
    const loadInitialData = async () => {
      if (!propId) return;
      setIsLoading(true);
      try {
        const response = await axios.get(`http://localhost:5000/api/prop-data/${propId}`);
        
        if (response.data.found) {
          // If the server has a previous record, use it as the starting point.
          setData(response.data.data);
        } else {
          // If no server record, check for a locally saved draft.
          const savedDraft = localStorage.getItem(`evaluationData-${propId}`);
          if (savedDraft) {
            setData(JSON.parse(savedDraft));
          } else {
            // No server record and no draft, start with a fresh form.
            setData(initialData);
          }
        }
      } catch (error) {
        console.error("Failed to fetch initial prop data:", error);
        alert("Could not load previous data. Starting with a fresh form.");
        setData(initialData); // Fallback to a clean state on error
      } finally {
        setIsLoading(false);
      }
    };

    loadInitialData();
  }, [propId]);

  useEffect(() => {
    if (!isLoading) {
        localStorage.setItem(`evaluationData-${propId}`, JSON.stringify(data));
    }
  }, [data, propId, isLoading]);


  // --- FORM LOGIC FUNCTIONS ---
  const updateParameter = (section: "performance" | "quality", index: number, field: "evaluation", newValue: any) => {
    const param = data[section][index];
    if (param.status !== "completed") {
      setShowDisabledMessage(`${param.name}-${section}-${index}`);
      setTimeout(() => setShowDisabledMessage(null), 2000);
      return;
    }
    setData(prev => {
        const newData = JSON.parse(JSON.stringify(prev));
        const newParam = newData[section][index];
        newParam[field] = newValue;
        if (field === "evaluation" && newValue) {
            newParam.successMessage = newValue === "pass" ? "Pass updated successfully" : "Fail updated successfully";
        }
        return newData;
    });
  };

  const startEvaluation = (section: "performance" | "quality", index: number) => {
    setData(prev => { const d = JSON.parse(JSON.stringify(prev)); d[section][index].status = "evaluating"; return d; });
    setTimeout(() => {
        setData(prev => { const d = JSON.parse(JSON.stringify(prev)); d[section][index].status = "completed"; return d; });
    }, 2000);
  };

  const submitEvaluation = (section: "performance" | "quality", index: number) => {
    setData(prev => { const d = JSON.parse(JSON.stringify(prev)); d[section][index].status = "submitted"; return d; });
  };

  const isRadioDisabled = (param: Parameter) => param.status !== "completed";


  // --- SUBMISSION HANDLER ---
  const handleDoneClick = async () => {
    setIsSubmitting(true);
    const payload = {
      details: { id: propId, companyName: companyName, series: "EDH26", shippingDate: "2024-11-19" },
      performance: data.performance,
      quality: data.quality
    };
    try {
      const response = await axios.post('http://localhost:5000/api/save-data', payload);
      alert('Success: ' + response.data.message);
      localStorage.removeItem(`evaluationData-${propId}`);
      onLogout();
    } catch (error: any) {
      alert('Error: ' + (error.response?.data?.message || "Could not save data."));
    } finally {
      setIsSubmitting(false);
    }
  };

  // --- RENDER LOGIC ---
  
  if (isLoading) {
      return (
          <div className="min-h-screen flex items-center justify-center" style={{ backgroundColor: "#B8D4D4" }}>
              <div className="flex flex-col items-center gap-4">
                <div className="w-12 h-12 border-4 border-slate-400 border-t-slate-600 rounded-full animate-spin"></div>
                <div className="text-xl font-semibold text-slate-700">Loading Previous Data...</div>
              </div>
          </div>
      );
  }

  const currentData = data[activeTab];

  return (
    <div className="min-h-screen p-2 sm:p-4" style={{ backgroundColor: "#B8D4D4" }}>
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-center mb-6 sm:mb-8 gap-4">
          <Button onClick={onLogout} variant="outline" className="w-full sm:w-auto order-2 sm:order-1" style={{ backgroundColor: "#A8C8C8", borderColor: "#8BB8B8" }}>
            Back to Prop Info
          </Button>
          <div className="flex items-center gap-3 order-1 sm:order-2">
            <div className="w-10 h-10 sm:w-12 sm:h-12 bg-white rounded-full flex items-center justify-center border-2 border-slate-400">
              <div className="w-6 h-6 sm:w-8 sm:h-8 bg-slate-600 rounded-full flex items-center justify-center">
                <span className="text-white text-xs font-bold">NM</span>
              </div>
            </div>
            <span className="font-semibold text-slate-700 text-sm sm:text-base">NAUTICAL MINES</span>
          </div>
        </div>
        
        {/* Greeting */}
        <div className="mb-6 sm:mb-8 text-center sm:text-left">
          <p className="text-slate-700 text-sm sm:text-base">
            Hello, <span className="text-red-500 font-semibold">{username}</span>!
          </p>
        </div>
        
        {/* Details Header */}
        <div className="text-center mb-6 sm:mb-8">
          <h1 className="text-xl sm:text-2xl font-bold text-slate-800 mb-4 sm:mb-6">Details: {propId}</h1>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-4 max-w-2xl mx-auto text-sm sm:text-base">
            <div className="flex justify-between sm:flex-col sm:items-center">
              <span className="text-slate-600">Company Name:</span>
              <span className="text-slate-800 font-medium">{companyName}</span>
            </div>
            <div className="flex justify-between sm:flex-col sm:items-center">
              <span className="text-slate-600">Series:</span>
              <span className="text-slate-800 font-medium">EDH26</span>
            </div>
            <div className="flex justify-between sm:flex-col sm:items-center">
              <span className="text-slate-600">Shipping Date:</span>
              <span className="text-slate-800 font-medium">2024-11-19</span>
            </div>
          </div>
        </div>
        
        {/* Toggle Switch */}
        <div className="flex justify-center mb-6 sm:mb-8">
          <div className="relative bg-white rounded-full p-1 shadow-lg border border-slate-300 w-full max-w-md">
            <div className={`absolute top-1 bottom-1 rounded-full transition-all duration-500 ease-in-out shadow-md transform ${activeTab === "performance" ? "left-1 right-1/2" : "left-1/2 right-1"}`} style={{ backgroundColor: "#7BB8B8" }}/>
            <div className="relative flex">
              <button onClick={() => setActiveTab("performance")} className={`flex-1 px-3 sm:px-6 py-2 sm:py-3 rounded-full font-medium transition-all duration-300 text-xs sm:text-sm ${activeTab === "performance" ? "text-white scale-105" : "text-slate-600 hover:text-slate-800"}`}>Performance Details</button>
              <button onClick={() => setActiveTab("quality")} className={`flex-1 px-3 sm:px-6 py-2 sm:py-3 rounded-full font-medium transition-all duration-300 text-xs sm:text-sm ${activeTab === "quality" ? "text-white scale-105" : "text-slate-600 hover:text-slate-800"}`}>Quality Details</button>
            </div>
          </div>
        </div>

        {/* Content Section */}
        <div className="mb-6 sm:mb-8 overflow-x-auto">
          <div className="overflow-hidden">
            <div key={activeTab} className="animate-in slide-in-from-right-5 fade-in duration-500">
              <h2 className="text-lg sm:text-xl font-semibold text-slate-800 mb-4 sm:mb-6">{activeTab === "performance" ? "Performance Details" : "Quality Details"}</h2>
              
              {/* Desktop Table */}
              <div className="hidden lg:block">
                <div className="grid grid-cols-12 gap-4 mb-4 pb-3 border-b border-slate-400">
                  <div className="col-span-3 font-medium text-slate-700">Parameter</div>
                  <div className="col-span-2 font-medium text-slate-700 text-center">Value</div>
                  <div className="col-span-2 font-medium text-slate-700 text-center">Benchmark</div>
                  <div className="col-span-2 font-medium text-slate-700 text-center">Action</div>
                  <div className="col-span-3 font-medium text-slate-700 text-center">Evaluation</div>
                </div>
                <div className="space-y-4">
                  {currentData.map((param, index) => (
                    <div key={`${activeTab}-${index}`} className="grid grid-cols-12 gap-4 items-center py-3 hover:bg-slate-200/30 rounded-lg">
                      <div className="col-span-3">
                        <div className="font-medium text-slate-800">{param.name}</div>
                         {param.successMessage && <div className="text-xs mt-1" style={{ color: param.evaluation === "pass" ? "#10B981" : "#EF4444" }}>{param.successMessage}</div>}
                         {param.status === "evaluating" && <div className="text-xs text-green-600 mt-1 animate-pulse">Post updated successfully!</div>}
                         {showDisabledMessage === `${param.name}-${activeTab}-${index}` && <div className="text-xs text-red-500 mt-1">Please start evaluation first!</div>}
                      </div>
                      <div className="col-span-2"><div className="text-center py-2 px-3 bg-white/50 rounded border border-slate-300">{param.value}</div></div>
                      <div className="col-span-2"><div className="text-center py-2 px-3 bg-white/50 rounded border border-slate-300">{param.benchmark}</div></div>
                      <div className="col-span-2 text-center">
                        <Button onClick={() => { if (param.status === "completed") submitEvaluation(activeTab, index); else startEvaluation(activeTab, index); }} disabled={param.status === "evaluating" || param.status === "submitted"} className="text-white px-4 py-2 text-sm disabled:opacity-50" style={{ backgroundColor: "#7BB8B8" }}>
                          {param.status === "evaluating" ? "Evaluating..." : param.status === "completed" ? "Submit Evaluation" : param.status === "submitted" ? "Submitted" : "Start Evaluation"}
                        </Button>
                      </div>
                      <div className="col-span-3">
                        <div className={isRadioDisabled(param) ? "cursor-not-allowed opacity-50" : ""}>
                          <RadioGroup value={param.evaluation || ""} onValueChange={(value) => updateParameter(activeTab, index, "evaluation", value)} className="flex items-center justify-center gap-6" disabled={isRadioDisabled(param)}>
                            <div className="flex items-center space-x-2">
                              <RadioGroupItem value="pass" id={`pass-${activeTab}-${index}`} disabled={isRadioDisabled(param)} />
                              <Label htmlFor={`pass-${activeTab}-${index}`} className="text-green-600">Pass</Label>
                            </div>
                            <div className="flex items-center space-x-2">
                              <RadioGroupItem value="fail" id={`fail-${activeTab}-${index}`} disabled={isRadioDisabled(param)} />
                              <Label htmlFor={`fail-${activeTab}-${index}`} className="text-red-600">Fail</Label>
                            </div>
                          </RadioGroup>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              
              {/* Mobile Card Layout */}
              <div className="lg:hidden space-y-4">
                {currentData.map((param, index) => (
                  <div key={`${activeTab}-${index}-mobile`} className="bg-white/30 backdrop-blur-sm rounded-lg p-4 space-y-4 border border-slate-300">
                    <div>
                      <h3 className="font-medium text-slate-800 text-lg">{param.name}</h3>
                      {param.successMessage && <div className="text-sm mt-1" style={{ color: param.evaluation === "pass" ? "#10B981" : "#EF4444" }}>{param.successMessage}</div>}
                      {param.status === "evaluating" && <div className="text-sm text-green-600 mt-1 animate-pulse">Post updated successfully!</div>}
                      {showDisabledMessage === `${param.name}-${activeTab}-${index}` && <div className="text-sm text-red-500 mt-1">Please start evaluation first!</div>}
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Value</label>
                        <div className="text-center py-2 px-3 bg-white/50 rounded border border-slate-300">{param.value}</div>
                      </div>
                       <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Benchmark</label>
                        <div className="text-center py-2 px-3 bg-white/50 rounded border border-slate-300">{param.benchmark}</div>
                      </div>
                    </div>
                    <div className="text-center">
                      <Button onClick={() => { if (param.status === "completed") submitEvaluation(activeTab, index); else startEvaluation(activeTab, index); }} disabled={param.status === "evaluating" || param.status === "submitted"} className="text-white px-6 py-2 w-full disabled:opacity-50" style={{ backgroundColor: "#7BB8B8" }}>
                          {param.status === "evaluating" ? "Evaluating..." : param.status === "completed" ? "Submit" : param.status === "submitted" ? "Submitted" : "Start"}
                      </Button>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">Evaluation</label>
                      <div className={isRadioDisabled(param) ? "cursor-not-allowed opacity-50" : ""}>
                        <RadioGroup value={param.evaluation || ""} onValueChange={(value) => updateParameter(activeTab, index, "evaluation", value)} className="flex items-center justify-center gap-8" disabled={isRadioDisabled(param)}>
                           <div className="flex items-center space-x-2">
                              <RadioGroupItem value="pass" id={`pass-${activeTab}-${index}-mobile`} disabled={isRadioDisabled(param)} />
                              <Label htmlFor={`pass-${activeTab}-${index}-mobile`} className="text-green-600">Pass</Label>
                            </div>
                            <div className="flex items-center space-x-2">
                              <RadioGroupItem value="fail" id={`fail-${activeTab}-${index}-mobile`} disabled={isRadioDisabled(param)} />
                              <Label htmlFor={`fail-${activeTab}-${index}-mobile`} className="text-red-600">Fail</Label>
                            </div>
                        </RadioGroup>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Done Button */}
        <div className="text-center">
          <Button onClick={handleDoneClick} disabled={isSubmitting} className="text-white px-6 sm:px-8 py-2 sm:py-3 text-base sm:text-lg w-full sm:w-auto" style={{ backgroundColor: "#7BB8B8" }}>
            {isSubmitting ? 'Saving...' : 'Save & Update'}
          </Button>
        </div>
      </div>
    </div>
  );
}

