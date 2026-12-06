import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./styles/base.css";
import "./styles/nav.css";
import "./styles/hero.css";
import "./styles/about.css";
import "./styles/portfolio.css";
import "./styles/gallery.css";
import "./styles/contact.css";
import "./styles/responsive.css";
import App from "./App";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
  </StrictMode>
);
