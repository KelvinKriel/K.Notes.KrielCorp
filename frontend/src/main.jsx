import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import './index.css'
import { AuthProvider } from './Auth/authContext.jsx'
import Frontpage from './Frontpage/frontpage.jsx'
import SignUp from './SignUp/signup.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<Navigate to="/signup" replace />} />
          <Route path="/signup" element={<SignUp />} />
          <Route path="/*" element={<Frontpage />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
)