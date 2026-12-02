import { render, screen, fireEvent } from "@testing-library/react";
import Auth from "./Auth";

const mockRegister = jest.fn();
const mockLogin = jest.fn();

jest.mock("react-router-dom", () => ({ useNavigate: () => jest.fn() }), { virtual: true });
jest.mock("../context/AuthContext", () => ({
  useAuth: () => ({ register: mockRegister, login: mockLogin }),
}));

beforeEach(() => {
  mockRegister.mockReset();
  mockLogin.mockReset();
});

test("short password is rejected client-side, not as 'username taken'", () => {
  render(<Auth />);

  fireEvent.click(screen.getByRole("button", { name: /create account/i })); // switch to register

  fireEvent.change(screen.getByLabelText(/username/i), { target: { value: "ada" } });
  fireEvent.change(screen.getByLabelText(/display name/i), { target: { value: "Ada" } });
  fireEvent.change(screen.getByLabelText(/password/i), { target: { value: "short" } });

  fireEvent.click(screen.getByRole("button", { name: /create account/i }));

  expect(screen.getByRole("alert")).toHaveTextContent(/password must be at least 8/i);
  expect(screen.queryByText(/username.*taken/i)).toBeNull();
  expect(mockRegister).not.toHaveBeenCalled();
});

test("server 422 is not shown as 'username taken'", async () => {
  mockRegister.mockRejectedValue({ response: { status: 422, data: { detail: "Password must be at least 8" } } });
  render(<Auth />);

  fireEvent.click(screen.getByRole("button", { name: /create account/i }));

  fireEvent.change(screen.getByLabelText(/username/i), { target: { value: "ada" } });
  fireEvent.change(screen.getByLabelText(/display name/i), { target: { value: "Ada" } });
  fireEvent.change(screen.getByLabelText(/password/i), { target: { value: "password123" } });

  fireEvent.click(screen.getByRole("button", { name: /create account/i }));

  expect(await screen.findByRole("alert")).toHaveTextContent(/password must be at least 8/i);
  expect(screen.queryByText(/username.*taken/i)).toBeNull();
});
