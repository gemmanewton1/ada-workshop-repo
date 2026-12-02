import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import PostForm from "./PostForm";

test("can add multiple posts in a row", async () => {
  const onSubmit = jest.fn().mockResolvedValue(undefined);
  render(<PostForm onSubmit={onSubmit} />);

  const textarea = screen.getByLabelText(/add a post/i);

  fireEvent.change(textarea, { target: { value: "first" } });
  fireEvent.click(screen.getByRole("button", { name: /post/i }));
  await waitFor(() => expect(onSubmit).toHaveBeenCalledWith("first"));
  await waitFor(() => expect(textarea).toHaveValue(""));

  fireEvent.change(textarea, { target: { value: "second" } });
  fireEvent.click(screen.getByRole("button", { name: /post/i }));
  await waitFor(() => expect(onSubmit).toHaveBeenCalledWith("second"));

  expect(onSubmit).toHaveBeenCalledTimes(2);
});
