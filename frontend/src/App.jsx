import "./App.css";
import { Route, Routes } from "react-router";
import Welcome from "./pages/auth/Welcome";
import SignUp from "./pages/auth/SignUp";
import SignIn from "./pages/auth/SignIn";
import ForgotPassword from "./pages/auth/ForgotPassword";
import ResetPassword from "./pages/auth/ResetPassword";
import Workspace from "./pages/workspace/Workspace";
import AuthProvider from "./auth/AuthProvider";
import { GuestRoute, ProtectedRoute } from "./auth/RouteGuards";

function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route element={<GuestRoute />}>
          <Route path="/" element={<Welcome />} />
          <Route path="/signup" element={<SignUp />} />
          <Route path="/signin" element={<SignIn />} />
        </Route>
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route element={<ProtectedRoute />}>
          <Route path="/workspace" element={<Workspace />} />
        </Route>
      </Routes>
    </AuthProvider>
  );
}

export default App;
