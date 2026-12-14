/**
 * Điểm khởi động frontend: nạp CSS và gắn ứng dụng React vào phần tử #root trong index.html.
 * Bật React.StrictMode; giao diện và phiên đăng nhập được điều phối tiếp trong App.tsx.
 */
import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./styles.css";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
