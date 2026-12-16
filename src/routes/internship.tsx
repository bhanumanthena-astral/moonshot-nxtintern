import { createFileRoute } from "@tanstack/react-router";
import { RequireStudent } from "@/components/RequireStudent";
import { MyInternship } from "@/components/internship/MyInternship";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/internship")({
  head: () => pageHead("My internship", "Your college's internship credit in one place: log your weekly hours, upload documents, get your mentor's confirmation and send it to your college."),
  component: () => <RequireStudent><MyInternship /></RequireStudent>,
});
