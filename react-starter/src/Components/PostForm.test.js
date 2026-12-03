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

test("reply mode uses its own label and can be cancelled", () => {
  const onCancel = jest.fn();
  render(
    <PostForm
      onSubmit={jest.fn()}
      label="Reply to Ada"
      submitLabel="Reply"
      onCancel={onCancel}
    />
  );

  expect(screen.getByLabelText(/reply to ada/i)).toBeInTheDocument();
  expect(screen.getByRole("button", { name: /^reply$/i })).toBeInTheDocument();

  fireEvent.click(screen.getByRole("button", { name: /cancel/i }));
  expect(onCancel).toHaveBeenCalled();
});

test("multiple forms on a page get unique field ids", () => {
  render(
    <>
      <PostForm onSubmit={jest.fn()} label="First form" />
      <PostForm onSubmit={jest.fn()} label="Second form" />
    </>
  );

  const first = screen.getByLabelText(/first form/i);
  const second = screen.getByLabelText(/second form/i);

  expect(first.id).not.toBe(second.id);
});
