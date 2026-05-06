import React from "react";
import { render, screen } from "@testing-library/react";
import App from "./App";

test("renders App Running text", () => {
  render(<App />);
  const el = screen.getByText(/app running/i);
  expect(el).toBeInTheDocument();
});
