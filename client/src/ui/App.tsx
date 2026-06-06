import React from "react";
import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import { Navbar } from "./components/Navbar";
import { PublicLayout } from "./components/PublicLayout";
import { HomePage } from "./pages/home/HomePage";
import { ForSale } from "./pages/home/ForSale/ForSale";
import { ForRent } from "./pages/home/ForRent/ForRent";
import { ForJustSold } from "./pages/home/JustSold/ForJustSold";
import { SaleListingDetails } from "./pages/SaleListingDetails";
import { PropertyListing } from "./pages/home/PropertyListing/PropertyListing";
import { UserListingForm } from "./pages/home/PropertyListing/UserListingForm";
import { CreateListingChoice } from "./pages/home/PropertyListing/CreateListingChoice";
import { MyListingDetail } from "./pages/home/PropertyListing/MyListingDetail";
import { AdminLayout } from "./admin/AdminLayout";
import { Dashboard } from "./admin/Dashboard";
import { AllClients } from "./admin/All_clients";
import { Settings } from "./admin/Settings";
import { MailInquiries } from "./admin/MailInquiries";
import { AdminLogin } from "./admin/AdminLogin";
import { getStoredAdmin } from "./admin/adminAuth";
import { AddClients } from "./admin/AddClients/AddClients";
import { SaleClients } from "./admin/AddClients/SaleClients";
import { RentClients } from "./admin/AddClients/RentClients";
import { PendingClients } from "./admin/PendingClients/PendingClients";
import { UserVerify } from "./admin/UserVerify/UserVerify";
import { UserLogin } from "./pages/home/UserRegister/UserLogin";
import { UserRegister } from "./pages/home/UserRegister/UserRegister";
import { UserSettings } from "./pages/home/UserRegister/UserSettings";
import { AboutUsPage } from "./pages/about/AboutUsPage";
import { PrivacyPolicy } from "./pages/home/ExtraPageFooter/PrivacyPolicy";
import { TermsOfService } from "./pages/home/ExtraPageFooter/TermsOfService";
import { ContactUsPage } from "./pages/contact/ContactUsPage";
import { VisitorTracker } from "./components/VisitorTracker";

export function App() {
  const location = useLocation();
  const isAdminRoute = location.pathname.startsWith("/admin");
  const admin = getStoredAdmin();

  return (
    <div className="min-h-dvh bg-brand-50/40">
      {!isAdminRoute ? (
        <>
          <Navbar />
          <VisitorTracker />
        </>
      ) : null}
      <Routes>
        <Route element={<PublicLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/For-Sale" element={<ForSale />} />
          <Route path="/For-Rent" element={<ForRent />} />
          <Route path="/Just-Sold" element={<ForJustSold />} />
          <Route path="/For-Sale/:key" element={<SaleListingDetails />} />
          <Route path="/property-listings" element={<PropertyListing />} />
          <Route path="/property-listings/view/:type/:id" element={<MyListingDetail />} />
          <Route path="/user/listing/new" element={<CreateListingChoice />} />
          <Route path="/user/listing/new/:kind" element={<UserListingForm />} />
          <Route path="/user/listing/edit/:type/:id" element={<UserListingForm />} />
          <Route path="/user/login" element={<UserLogin />} />
          <Route path="/user/register" element={<UserRegister />} />
          <Route path="/user/settings" element={<UserSettings />} />
          <Route path="/about-us" element={<AboutUsPage />} />
          <Route path="/AboutUs" element={<Navigate to="/about-us" replace />} />
          <Route path="/contact-us" element={<ContactUsPage />} />
          <Route path="/privacy-policy" element={<PrivacyPolicy />} />
          <Route path="/terms-of-service" element={<TermsOfService />} />
        </Route>
        <Route path="/admin/login" element={admin ? <Navigate to="/admin" replace /> : <AdminLogin />} />
        <Route path="/admin" element={admin ? <AdminLayout /> : <Navigate to="/admin/login" replace />}>
          <Route index element={<Dashboard />} />
          <Route path="clients" element={<AllClients />} />
          <Route path="clients/sale" element={<SaleClients />} />
          <Route path="clients/rent" element={<RentClients />} />
          <Route path="clients/add" element={<AddClients />} />
          <Route path="settings" element={<Settings />} />
          <Route path="inquiries" element={<MailInquiries />} />
          <Route path="pending-clients" element={<PendingClients />} />
          <Route path="user-verify" element={<UserVerify />} />
        </Route>
      </Routes>
    </div>
  );
}

