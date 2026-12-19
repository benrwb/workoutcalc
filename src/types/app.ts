export interface Set {
    weight: number;
    reps: number;
    gap: number;
    type: 'WU'|'WK';
    rir: number; // added Jan'25
}

export interface ExerciseBase {
    number: string; // e.g. 1/2/3, 1A/1B
    name: string;
    sets: Set[];
    ref1RM: number; // POSSIBLE TODO: rename this to `referenceWeight`?
                    // (because its meaning changes depending on the guide type,
                    //  i.e. if `guide.weightType == "1RM"` then it contains 1RM, 
                    //  but if `guide.weightType == "WORK"` then it contains the work weight).
    comments: string;
    etag: string; // `string` because it's a key into `tagList` object, e.g. "etag": "70" or "DL"
    guideType: string; // POSSIBLE TODO: rename to `guide`?
    warmUp: string|undefined; // applies to first exercise of workout only
    goal: string; // added March 2025
    next: string; // added June 2025
}

export interface Exercise extends ExerciseBase {
    // contains all fields from Exercise, plus extras below:
    // (this is what is used when the exercise is being edited)
    preset: PresetExercise; // added July 2026. Note this field is *not* saved.
}

export interface RecentWorkout extends ExerciseBase {
    // contains all fields from Exercise, plus extras below:
    // (this is what gets saved to the JSON file)
    id: number;
    date: string;
    blockStart: string; // date
    //weekNumber: number; // removed Oct'25
}


export interface RecentWorkoutSummary {
    idx: number;
    exercise: RecentWorkout; // `Exercise` plus some extra fields

    //warmUpWeight: number;
    //maxFor12: string; // string because it might be "-"
    //numSets12: number;
    //maxAttempted: string; // string because it might be "-"
    //maxAttemptedReps: string;

    headlineWeight: string;
    headlineReps: string; // might contain non-digit characters such as "-", e.g. "9-"
    headlineNumSets: number;
    //repRangeExceeded: boolean;

    totalVolume: number;

    //volumePerSet: number;
    //totalReps: number;
    //highestWeight: number;
    //maxEst1RM: number;

    daysSinceLastWorked: number;
    relativeDateString: string;
}

export interface TooltipData {
    //sets: Set[];
    totalVolume: number;
    //volumePerSet: number;
    //highestWeight: number;
    maxEst1RM: number;
    ref1RM: number;
    //totalReps: number;
    guideType: string;
    exercise: Exercise;
}

export interface RmTableRow {
    reps: number;
    weight: number;
    percentage: number;
}

export interface Guide {
    name: string; // e.g. "6-8"
    category: 'LOW'|'MEDIUM'|'HIGH'|'';
        // "category" is used for "Filter 2" in Recent Workouts Panel
        // to combine similar guides together, 
        // e.g. if the currently-selected guide is "8-10", 
        //      then it will show "8-12" as well
    weightType: '1RM'|'WORK'|''; // is reference weight 1RM or work sets weight?
    warmUp: number[],
    workSets: number[]
}

export interface PresetExercise {
    number: string; // can include text characters e.g. "1A"
    name: string;
    guide: string;
    tip: string;
    warmupSets: number | undefined;
    workSets: number | undefined;
}
export interface Preset {
    name: string;
    exercises: PresetExercise[];
}


export interface WeekTableCell {
    weight: number;
    reps: number;
    headlineString: string;
    singleSetOnly: boolean;
    idx: number;
    guideMiddle: number;
    value: number;
    isDeload: boolean;
}

export interface WeekTable {
    columnHeadings: string[];
    rows: WeekTableCell[][];
}

export interface WeekTable2Cell {
    total: number;
    values: number[];      // For averaging (e.g. rest gaps)
    dates: Set<string>;    // For unique workout counts
}



export interface GuideWeek {
    fromWeek: number; // e.g. `3`
    toWeek: number; // e.g. `4`
    guide: string; // e.g. "12-14"
}



export interface PrevTableRepItem {
    reps: number;
    rir: number;
    isDiffWeight: boolean;
}
export interface WorkoutRow {
    isMissedWeeksSpacer?: false;
    idx: number;
    date: string; // date in ISO format
    formattedDate: {
        monthDay: string; // just month and day
        ordinal: string; // shown in a smaller font size
    };
    load: number;
    reps: PrevTableRepItem[];
    volume: number;
    isDeload: boolean;
    weeksRounded: number;
    daysOffset: number;
    daysSinceLastWorked: number | null;
}

export interface MissedWeeksRow {
    isMissedWeeksSpacer: true; // Discriminant property
    missedWeeksCount: number;
}

// Union type: a PrevTableRow can be either a workout or a spacer
export type PrevTableRow = WorkoutRow | MissedWeeksRow;





export type IncrementType = 10 | 15 | 'combo'; // used by <lbs-to-kg>



export interface RirGuidance {
    targetRir: number | string; // e.g. 3, 2, or "1-2"
    message: string;            // e.g. "Week 1: Aim for ~3 RIR (leave 3 reps in reserve)"
    isDeload?: boolean;
}

export interface RirScheduleRow {
    weekNumber: number;
    weekStartDate: string; // e.g. "14 Dec"
    targetRir: string;
    isDeload: boolean;
    isCurrent: boolean;
}