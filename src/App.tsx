import { Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./lib/auth";
import AdminLayout from "./pages/AdminLayout";
import AdminOverview from "./pages/AdminOverview";
import AdminBilling from "./pages/AdminBilling";
import AdminDoctors from "./pages/AdminDoctors";
import { LoginPage } from "./pages/LoginPage";

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route element={<AdminLayout />}>
          <Route index element={<AdminOverview />} />
          <Route path="/verification" element={<AdminDoctors queue />} />
          <Route path="/doctors" element={<AdminDoctors />} />
          <Route path="/billing" element={<AdminBilling />} />
          <Route path="/verifications" element={<Navigate to="/verification" replace />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AuthProvider>
  );
}
