"use client";

import React, { useState } from "react";
import axios from "axios";

interface LoginProps {
  onLoginSuccess: (username: string, companyName: string) => void;
}

const Login: React.FC<LoginProps> = ({ onLoginSuccess }) => {
  const [username, setUsername] = useState("Idea@tester");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleLogin = async () => {
    if (!username || !password) {
      setError("Please enter your username and password");
      return;
    }
    setIsLoading(true);
    setError("");

    try {
        const response = await axios.post('http://localhost:5000/api/login', { username, password });
        if(response.data.success){
            // On successful login, pass username and companyName to parent
            onLoginSuccess(username, response.data.companyName);
        }
    } catch (err: any) {
        const message = err.response?.data?.message || "Login failed. Please try again.";
        setError(message);
    } finally {
        setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-sky-100 to-sky-200">
      <div className="bg-white/30 p-6 rounded-lg shadow-md w-full max-w-md border">
        <h2 className="text-2xl font-semibold mb-4 text-center text-slate-700">Tester Login</h2>
        <div className="mb-4">
          <label className="block mb-1 text-slate-600">Username</label>
          <input type="text" value={username} onChange={(e) => setUsername(e.target.value)} className="w-full p-2 border rounded-md" />
        </div>
        <div className="mb-4 relative">
          <label className="block mb-1 text-slate-600">Password</label>
          <input
            type={showPassword ? "text" : "password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full p-2 border rounded-md"
          />
          <button type="button" className="absolute right-3 top-9 text-gray-500" onClick={() => setShowPassword(!showPassword)}>
            {showPassword ? "🙈" : "👁️"}
          </button>
        </div>
        <button onClick={handleLogin} disabled={isLoading} className="w-full px-4 py-2 bg-sky-200 rounded-md hover:bg-sky-300 disabled:bg-slate-200">
          {isLoading ? "Logging in..." : "Login"}
        </button>
        {error && (
          <div className="mt-4 p-3 bg-red-100 border border-red-200 text-red-800 rounded-md">
            {error}
          </div>
        )}
      </div>
    </div>
  );
};

export default Login;
