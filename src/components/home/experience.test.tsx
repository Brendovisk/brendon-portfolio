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
});
