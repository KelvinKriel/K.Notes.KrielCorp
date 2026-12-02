import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import './index.css'
import { AuthProvider } from './Auth/authContext.jsx'
import { useAuth } from './Auth/useAuth.js'
import Frontpage from './Frontpage/frontpage.jsx'
import SignUp from './SignUp/signup.jsx'
import { SignInPage } from './SignUp/SignIn/SignIn.jsx'
import { ForgotPasswordPage } from './SignUp/SignIn/ForgotPasswordPage.jsx'

export function AppRoutes() {
  const { user, loading } = useAuth()

  if (loading) return <p>Loading...</p>

  return (
    <Routes>
      <Route
        path="/signup"
        element={user ? <Navigate to="/plans" replace /> : <SignUp />}
      />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route
        path="/signin"
        element={user ? <Navigate to="/plans" replace /> : <SignInPage />}
      />
      <Route
        path="/*"
        element={user ? <Frontpage /> : <Navigate to="/signup" replace />}
      />
    </Routes>
  )
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
)