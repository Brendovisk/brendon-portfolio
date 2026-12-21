import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { site } from "@/content/site";
import { Experience } from "./experience";

describe("Experience", () => {
  it("is the #experience anchor target", () => {
    render(<Experience />);
    expect(screen.getByRole("region", { name: "Experience" })).toHaveAttribute("id", "experience");
  });

  it("lists each job with role, company, period, place and summary, newest first", () => {
    render(<Experience />);
    const jobs = screen.getAllByRole("listitem");
    expect(jobs).toHaveLength(site.experience.length);

    site.experience.forEach((job, i) => {
      const row = within(jobs[i]);
      expect(row.getByRole("heading", { level: 3 })).toHaveTextContent(`${job.role}${job.company}`);
      expect(row.getByText(job.period)).toBeInTheDocument();
      expect(row.getByText(job.place)).toBeInTheDocument();
      expect(row.getByText(job.summary)).toBeInTheDocument();
    });
  });

  it("shows its negative through a lens hidden from assistive tech, without repeating the heading id", () => {
    const { container } = render(<Experience />);
    const lens = container.querySelector("[data-lens]")!;
    expect(lens).toHaveAttribute("aria-hidden", "true");
    expect(lens.firstElementChild).toHaveClass("bg-ink", "text-stock");
    expect(lens).toHaveTextContent(site.experience[0].summary);
    expect(container.querySelectorAll("#experience-title")).toHaveLength(1);
    expect(screen.getAllByRole("heading", { level: 2 })).toHaveLength(1);
  });

  it("draws its rules in the text colour, so they invert inside the lens", () => {
    render(<Experience />);
    screen.getAllByRole("listitem").forEach((job) => expect(job).toHaveClass("border-current"));
  });
});
