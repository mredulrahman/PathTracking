import { useState } from 'react'
import reactLogo from './assets/react.svg'
import viteLogo from '/vite.svg'
import './App.css'
import Map from './page/Map'
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Register from './page/Register';
import LoginPage from './page/Login';

function App() {
  const [count, setCount] = useState(0)

  return (
    <>
      <Router>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<Register />} />
        <Route path="/" element={<Map />} />
      </Routes>
    </Router>
    </>
  )
}

export default App;
