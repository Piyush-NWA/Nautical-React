"use client";

import React, { useState } from "react";
import axios from "axios";

interface PropInfoProps {
  username: string | null;
  companyName: string; // Company name is now required
  onPropSubmit: (qrCode: string) => void;
  onLogout: () => void;
}

const PropInfo: React.FC<PropInfoProps> = ({ username, companyName, onPropSubmit, onLogout }) => {
  const [qrCode, setQrCode] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleQrSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!qrCode) return;
    setIsLoading(true);
    setError(null);

    try {
      // Send the companyName in the body for the authorization check
      const response = await axios.post(`http://localhost:5000/api/check-prop-id/${qrCode}`, { companyName });
      
      if (response.data.exists && response.data.authorized) {
        onPropSubmit(qrCode);
      } else {
        setError(response.data.message || "Invalid Propeller ID or not authorized.");
      }
    } catch (err: any) {
      const message = err.response?.data?.message || "An error occurred during verification.";
      setError(message);
      console.error("Verification error:", err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center bg-gradient-to-b from-sky-100 to-sky-200 p-6">
      <div className="w-full flex justify-start">
        <button onClick={onLogout} className="px-4 py-2 bg-sky-200 rounded-md hover:bg-sky-300">
          Logout
        </button>
      </div>
      <div className="mt-4">
        <div className="w-20 h-20 bg-slate-600 rounded-full flex items-center justify-center mx-auto">
            <span className="text-white text-2xl font-bold">NM</span>
        </div>
      </div>
      <div className="mt-6 text-lg">
        Hello, <span className="text-red-600 font-semibold">{username || "Tester"}</span>!
      </div>
      <div className="mt-6 p-3 bg-yellow-100 text-yellow-800 border-yellow-200 rounded-md font-semibold">
        Feed Prop Info to Continue
      </div>
      <form onSubmit={handleQrSubmit} className="mt-4 w-full max-w-md space-y-4">
        <div>
            <label className="block mb-1 text-slate-600">Scan or Enter Prop ID</label>
            <input
                type="text"
                value={qrCode}
                onChange={(e) => { setQrCode(e.target.value); if (error) setError(null); }}
                className="w-full p-2 border-2 border-red-400 rounded-md text-center"
                placeholder="Enter Propeller ID"
                disabled={isLoading}
            />
        </div>
        <button type="submit" disabled={isLoading || !qrCode} className="w-full px-4 py-2 bg-sky-200 rounded-md hover:bg-sky-300 disabled:bg-slate-200">
            {isLoading ? 'Verifying...' : 'Submit'}
        </button>
        {error && (
            <div className="p-3 bg-red-100 border border-red-200 text-red-800 rounded-md text-center">
                {error}
            </div>
        )}
      </form>
    </div>
  );
};

export default PropInfo;
