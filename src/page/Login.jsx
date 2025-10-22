import { useState } from "react";
import { useNavigate } from "react-router-dom";

export default function LoginPage() {
    const [form, setForm] = useState({ email: "", password: "" });
    const [error, setError] = useState("");
    const navigate = useNavigate();
    async function handleSubmit(e) {
        e.preventDefault();
        setError("");
        const res = await fetch("http://192.168.68.133:8080/api/auth/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "include",
            body: JSON.stringify(form)
        });
        const json = await res.json();
        if (!res.ok) return setError(json.error || "Login failed");
        saveAuthData({ token: json.token, user: json });
        navigate("/map");
        window.location.reload();
    }

  return (
        <form className="max-w-xl mx-auto mt-10" onSubmit={handleSubmit}>
            <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  
                }}
              >
                <div
                  style={{
                    background: "white",
                    padding: "48px 32px",
                    borderRadius: "16px",
                    boxShadow: "0 4px 24px rgba(0,0,0,.06)",
                    width: "650px",
                    textAlign: "center",
                  }}
                >

                  {/* Email input */}
                  <input
                    type="email"
                    placeholder="Email address"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    style={{
                      width: "100%",
                      padding: "12px",
                      fontSize: 15,
                      marginBottom: 16,
                      borderRadius: 7,
                      border: "1px solid #eee",
                      boxSizing: "border-box",
                    }}
                  />
                  {/* Password input */}
                  <input
                    type="password"
                    placeholder="Password"
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    style={{
                      width: "100%",
                      padding: "12px",
                      fontSize: 15,
                      marginBottom: 16,
                      borderRadius: 7,
                      border: "1px solid #eee",
                      boxSizing: "border-box",
                    }}
                  />
                  
                  {/* Submit button */}
                  <button
                    style={{
                      width: "100%",
                      padding: "12px 0",
                      background: "linear-gradient(90deg, #845ef7, #26c6da)",
                      color: "white",
                      border: "none",
                      borderRadius: 7,
                      fontWeight: "bold",
                      fontSize: 16,
                      cursor: "pointer",
                      marginBottom: 16,
                    }}
                  >
                    Submit
                  </button>

                  {/* Login link */}
                  <div className="mt-2 text-xs">
                No account? <button type="button" onClick={() => navigate("/register")} className="text-blue-600 underline">Register</button>
            </div>

              </div>
            </div> 
        </form>
  );
}