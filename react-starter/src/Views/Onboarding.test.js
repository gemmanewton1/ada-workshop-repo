import { render, screen } from "@testing-library/react";
import Onboarding from "./Onboarding";

// Jest 26 (react-scripts 5) can't resolve react-router-dom/axios ESM in tests.
jest.mock("react-router-dom", () => ({ useNavigate: () => () => {} }), { virtual: true });
jest.mock("../services/api", () => ({ __esModule: true, default: { post: jest.fn() } }));

test("renders onboarding step 1 with accessible area field", () => {
  render(<Onboarding />);

  expect(screen.getByText(/1\. Your area/i)).toBeInTheDocument();
  expect(screen.getByLabelText(/area \/ town \/ postcode/i)).toBeInTheDocument();
  expect(screen.getByRole("button", { name: /next/i })).toBeInTheDocument();
});
