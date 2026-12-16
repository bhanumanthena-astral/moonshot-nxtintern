import { noticesStore, type Notice } from "./demo-stores";
import { useStore } from "./store";

/** Notices meant for this student: everyone, or their tagged college. */
export const forCollege = (list: Notice[], college?: string) => list.filter((n) => !n.audience || n.audience === "all" || n.audience === college);
export function useStudentNotices() { const all = noticesStore.use(); const { student } = useStore(); return forCollege(all, student?.college); }
