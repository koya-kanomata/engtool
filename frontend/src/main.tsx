import { lazy, Suspense } from "react";
const Admin = lazy(() => import("./admin/Admin"));
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";
import { Site } from "./layouts/Site";
import "./styles/base.css";
createRoot(document.getElementById("root")!).render(
  <BrowserRouter>
    {window.location.pathname.replace(/\/$/, "") === "/admin" ? (
      <Suspense fallback="読み込み中…">
        <Admin />
      </Suspense>
    ) : (
      <Site />
    )}
  </BrowserRouter>,
);
