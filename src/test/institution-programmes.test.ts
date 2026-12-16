import { describe, expect, it } from "vitest";
import { programmeYears, validProgrammeYear, seedStudents, exportRow, metrics } from "@/lib/institution";

const students = seedStudents(["visa-swe", "capone-ba", "swiggy-fft"], 6146, Date.UTC(2026, 11, 4));

describe("Institution programmes", () => {
  it("MBA lasts two years and its students span only Years 1 and 2", () => {
    expect(programmeYears("MBA")).toEqual([1, 2]);
    const mba = students.filter((s) => s.dept === "MBA");
    expect(mba.length).toBeGreaterThan(0);
    expect([...new Set(mba.map((s) => s.year))].sort()).toEqual([1, 2]);
  });
  it("BBA lasts three years and its students span only Years 1 to 3", () => {
    expect(programmeYears("BBA")).toEqual([1, 2, 3]);
    const bba = students.filter((s) => s.dept === "BBA");
    expect(bba.length).toBeGreaterThan(0);
    expect([...new Set(bba.map((s) => s.year))].sort()).toEqual([1, 2, 3]);
  });
  it("replaces Business without changing the 6,146 seeded student total", () => {
    expect(students).toHaveLength(6146);
    expect(students.some((s) => s.dept === "Business")).toBe(false);
  });
  it("clears incompatible year filters while preserving valid ones", () => {
    expect(validProgrammeYear("MBA", "3")).toBe("all");
    expect(validProgrammeYear("BBA", "4")).toBe("all");
    expect(validProgrammeYear("MBA", "2")).toBe("2");
    expect(validProgrammeYear("BBA", "3")).toBe("3");
    expect(programmeYears("all")).toEqual([1, 2, 3, 4]);
  });
  it("exports both programmes with the student's correct year", () => {
    for (const dept of ["MBA", "BBA"]) {
      const student = students.find((s) => s.dept === dept);
      if (!student) throw new Error(`Missing ${dept} demo student`);
      const row = exportRow({ ...student, m: metrics(student) });
      expect(row.Department).toBe(dept);
      expect(row.Year).toBe(student.year);
    }
  });
});