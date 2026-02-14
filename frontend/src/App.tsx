"use client";

import { useState, useEffect } from "react";
import Login from "./components/Login";
import PropInfo from "./components/PropInfo";
import NauticalMinesDashboard from "./components/NauticalMinesDashboard";

export default function Home() {
  const [currentPage, setCurrentPage] = useState("login");
  const [propId, setPropId] = useState<string | null>(null);
  const [username, setUsername] = useState<string | null>(null);
  const [companyName, setCompanyName] = useState<string | null>(null); 
  const [isInitialized, setIsInitialized] = useState(false);

  useEffect(() => {
    const savedPage = localStorage.getItem("currentPage");
    const savedPropId = localStorage.getItem("propId");
    const savedUsername = localStorage.getItem("username");
    const savedCompanyName = localStorage.getItem("companyName"); 

    if (savedUsername && savedCompanyName) {
        setUsername(savedUsername);
        setCompanyName(savedCompanyName);
        if (savedPage) setCurrentPage(savedPage);
        if (savedPropId) setPropId(savedPropId);
    }
    
    setIsInitialized(true);
  }, []);

  useEffect(() => {
    if (isInitialized) {
        localStorage.setItem("currentPage", currentPage);
        if (propId) localStorage.setItem("propId", propId); else localStorage.removeItem("propId");
        if (username) localStorage.setItem("username", username); else localStorage.removeItem("username");
        if (companyName) localStorage.setItem("companyName", companyName); else localStorage.removeItem("companyName"); // Save company name
    }
  }, [currentPage, propId, username, companyName, isInitialized]);

  const handleLoginSuccess = (loggedInUsername: string, loggedInCompanyName: string) => {
    setUsername(loggedInUsername);
    setCompanyName(loggedInCompanyName); // Set company name on login
    setCurrentPage("propInfo");
  };

  const handlePropInfoSubmit = (id: string) => {
    setPropId(id);
    setCurrentPage("dashboard");
  };

  const handleLogoutFromDashboard = () => {
    localStorage.removeItem("propId");
    setPropId(null);
    setCurrentPage("propInfo");
  };
  
  const handleFullLogout = () => {
    localStorage.clear(); 
    setPropId(null);
    setUsername(null);
    setCompanyName(null); 
    setCurrentPage("login");
  };

  const renderPage = () => {
    if (!isInitialized) return null;

    switch (currentPage) {
      case "login":
        return <Login onLoginSuccess={handleLoginSuccess} />;
      case "propInfo":
        if (username && companyName) {
            return <PropInfo username={username} companyName={companyName} onPropSubmit={handlePropInfoSubmit} onLogout={handleFullLogout} />;
        }
        handleFullLogout(); return null;
      case "dashboard":
        if (propId && username && companyName) {
          return <NauticalMinesDashboard propId={propId} username={username} companyName={companyName} onLogout={handleLogoutFromDashboard} />;
        }
        handleFullLogout(); return null;
      default:
        return <Login onLoginSuccess={handleLoginSuccess} />;
    }
  };

  return <main>{renderPage()}</main>;
}
