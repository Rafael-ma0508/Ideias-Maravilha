import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Routes, Route, Outlet } from "react-router-dom";
import "../lib/fonts.js";
import "./site.css";
import { Header, Footer, ScrollToTop, useTitle } from "./components/common.jsx";
import Home from "./pages/Home.jsx";
import { SectionPage, CategoryPage } from "./pages/Gallery.jsx";
import Reviews from "./pages/Reviews.jsx";
import ContactBlock from "./pages/ContactBlock.jsx";
import NotFound from "./pages/NotFound.jsx";

function Layout() {
  return (
    <>
      <ScrollToTop />
      <Header />
      <main><Outlet /></main>
      <Footer />
    </>
  );
}

function ContactPage() {
  useTitle("Contacto");
  return <ContactBlock heading="h1" />;
}

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="madeira" element={<SectionPage section="madeira" />} />
          <Route path="madeira/:slug" element={<CategoryPage section="madeira" />} />
          <Route path="epoxi" element={<SectionPage section="epoxi" />} />
          <Route path="epoxi/:slug" element={<CategoryPage section="epoxi" />} />
          <Route path="avaliacoes" element={<Reviews />} />
          <Route path="contacto" element={<ContactPage />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </BrowserRouter>
  </StrictMode>
);
