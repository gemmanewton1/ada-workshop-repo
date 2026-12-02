import { render, screen, fireEvent } from "@testing-library/react";
import Onboarding from "./Onboarding";

// Jest 26 (react-scripts 5) can't resolve react-router-dom/axios ESM in tests.
jest.mock("react-router-dom", () => ({ useNavigate: () => () => {} }), { virtual: true });
jest.mock("../services/api", () => ({ __esModule: true, default: { post: jest.fn() } }));
jest.mock("../context/AuthContext", () => ({
  useAuth: () => ({ user: { displayName: "Ada" } }),
}));

beforeEach(() => {
  sessionStorage.clear();
});

test("cover greets the signed-in user", () => {
  render(<Onboarding />);

  expect(screen.getByRole("heading", { name: /hello, ada/i })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: /get started/i })).toBeInTheDocument();
});

test("step 1 has an accessible area field and rejects an empty area", () => {
  render(<Onboarding />);

  fireEvent.click(screen.getByRole("button", { name: /get started/i }));

  expect(screen.getByRole("heading", { name: /where are you, roughly/i })).toBeInTheDocument();
  expect(screen.getByLabelText(/area \/ town \/ postcode/i)).toBeInTheDocument();

  fireEvent.click(screen.getByRole("button", { name: /next/i }));

  expect(screen.getByRole("alert")).toHaveTextContent(/please enter your area/i);
});

test("back keeps the area the user already typed", () => {
  render(<Onboarding />);

  fireEvent.click(screen.getByRole("button", { name: /get started/i }));
  fireEvent.change(screen.getByLabelText(/area \/ town \/ postcode/i), {
    target: { value: "London, SE1" },
  });
  fireEvent.click(screen.getByRole("button", { name: /next/i }));
  fireEvent.click(screen.getByRole("button", { name: /back/i }));

  expect(screen.getByLabelText(/area \/ town \/ postcode/i)).toHaveValue("London, SE1");
});
