import { fireEvent, render, screen } from "@testing-library/react";
import CustomerForm from "./Components/CustomerForm";

test("shows a validation error when the customer form is submitted empty", () => {
  render(<CustomerForm onAddCustomer={jest.fn()} />);

  fireEvent.click(screen.getByRole("button", { name: /add/i }));

  expect(
    screen.getByText(/please fill in all fields before submitting/i)
  ).toBeInTheDocument();
});
