import { useState } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { parseProducerNumber, ProducerNumberField } from "@/features/casting/producer/number-field";

afterEach(cleanup);

describe("Producer calculator numeric entry", () => {
  it("allows clearing zero and typing 12 without a forced leading zero", () => {
    const update = vi.fn();
    function Field() {
      const [value, setValue] = useState(0);
      return <ProducerNumberField label="Смены" value={value} onChange={(next) => { setValue(next); update(next); }} />;
    }
    render(<Field />);
    const input = screen.getByLabelText("Смены") as HTMLInputElement;
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: "" } });
    expect(input.value).toBe("");
    fireEvent.change(input, { target: { value: "1" } });
    fireEvent.change(input, { target: { value: "12" } });
    expect(update).toHaveBeenLastCalledWith(12);
    expect(input.value).toBe("12");
  });

  it("accepts decimal amounts with a comma or a point", () => {
    expect(parseProducerNumber("12500,75")).toBe(12500.75);
    expect(parseProducerNumber("1.25")).toBe(1.25);
  });

  it("keeps unfinished decimals editable while sending valid numbers to calculations", () => {
    const update = vi.fn();
    render(<ProducerNumberField label="Часы" value={1} onChange={update} />);
    const input = screen.getByLabelText("Часы") as HTMLInputElement;
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: "1," } });
    expect(input.value).toBe("1,");
    expect(update).toHaveBeenLastCalledWith(1);
    fireEvent.change(input, { target: { value: "1,5" } });
    expect(update).toHaveBeenLastCalledWith(1.5);
  });

  it("rejects invalid and unsafe amounts instead of corrupting totals", () => {
    for (const raw of ["NaN", "Infinity", "-1", "1.2.3", "9007199254740992", "<script>"]) {
      expect(parseProducerNumber(raw)).toBeNull();
    }
  });
});