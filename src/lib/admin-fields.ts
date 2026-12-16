import type { Field } from "@/components/EntityDialog";
import type { College } from "./seed";

export const COLLEGE_FIELDS: Field<College>[] = [
  { key: "name", label: "College name", required: true }, { key: "city", label: "City", required: true }, { key: "state", label: "State", required: true },
  { key: "domain", label: "Student email domain (e.g. srmap.edu.in)", required: true }, { key: "plan", label: "Plan", type: "select", options: ["Pilot", "Paid", "Free"] },
  { key: "students", label: "Total students on campus", type: "number" },
];
