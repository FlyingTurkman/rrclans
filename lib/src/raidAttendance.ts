import type { RaidAttendanceStatus } from "@/types"

// Answers to a raid plan, in the order they are shown.
export const raidAttendanceStatuses = ["GOING", "MAYBE", "NOT_GOING"] as const satisfies readonly RaidAttendanceStatus[]
