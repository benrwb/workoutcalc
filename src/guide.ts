import { computed, Ref } from "vue";
import { Guide, RirGuidance, RirScheduleRow } from "./types/app";

export function _getGuides(): Guide[] {
    var guides = [] as Guide[];
    guides.push({
        name: "", // default (no guide)
        category: "",
        weightType: "",
        warmUp: [],
        workSets: [1, 1, 1] // default to 3 sets for exercises without a rep guide (used by _applyPreset)
    });
    // ========================================================

    // BEGIN Apr 2025
    guides.push({ name: "Double 5-8", category: "LOW", weightType: "WORK", warmUp: [0.50, 0.75], workSets: [1,1,1] });
    guides.push({ name: "Double 6-10", category: "LOW", weightType: "WORK", warmUp: [0.50, 0.75], workSets: [1,1,1] }); // added Jan'26
    // guides.push({ name: "Double 8-10", category: "MEDIUM", weightType: "WORK", warmUp: [0.50, 0.75], workSets: [1,1,1] }); // removed Aug'26 (too narrow) 
    guides.push({ name: "Double 8-12", category: "MEDIUM", weightType: "WORK", warmUp: [0.67], workSets: [1,1,1] });
    guides.push({ name: "Double 8-15", category: "MEDIUM", weightType: "WORK", warmUp: [0.67], workSets: [1,1,1] }); // added Aug'26 (wider range for easier progression with pin-loaded machines)
    // guides.push({ name: "Double 10-12", category: "MEDIUM", weightType: "WORK", warmUp: [0.67], workSets: [1,1,1] }); // removed Aug'26 (too narrow)
    guides.push({ name: "Double 10-15", category: "HIGH", weightType: "WORK", warmUp: [0.67], workSets: [1,1,1] }); // added Jan'26
    guides.push({ name: "Double 12-15", category: "HIGH", weightType: "WORK", warmUp: [], workSets: [1,1,1] });
    guides.push({ name: "Double 12-20", category: "HIGH", weightType: "WORK", warmUp: [], workSets: [1,1,1] });
    // guides.push({ name: "Double 15-20", category: "HIGH", weightType: "WORK", warmUp: [], workSets: [1,1,1] }); // added Jan'26, removed Aug'26 (not in use)
    guides.push({ name: "Wave 4-6", category: "LOW", weightType: "WORK", warmUp: [0.50, 0.70, 0.85], workSets: [1,1,1] });
    guides.push({ name: "Wave 6-8", category: "LOW", weightType: "WORK", warmUp: [0.50, 0.75], workSets: [1,1,1] });
    guides.push({ name: "Wave 8-10", category: "MEDIUM", weightType: "WORK", warmUp: [0.67], workSets: [1,1,1] });
    guides.push({ name: "Wave 8-12", category: "MEDIUM", weightType: "WORK", warmUp: [], workSets: [1,1,1] });
    guides.push({ name: "Wave 10-12", category: "MEDIUM", weightType: "WORK", warmUp: [], workSets: [1,1,1] });
    guides.push({ name: "12-15", category: "HIGH", weightType: "WORK", warmUp: [], workSets: [1,1,1] }); // added Jan'26 for bodyweight exercises that don't have "progression"
    guides.push({ name: "12-20", category: "HIGH", weightType: "WORK", warmUp: [], workSets: [1,1,1] }); // added Jan'26 for bodyweight exercises that don't have "progression"
    // possible todo: add Linear
    // END Apr 2025


    // RIR guides - December 2026
    //   A: Heavy free-weight compounds
    //   B: Supported compounds
    //   C: Isolation
    function addRirGuides(namePrefix: string, cat: "LOW"|"MEDIUM"|"HIGH") {
        guides.push({ name: namePrefix + " A", category: cat, weightType: "WORK", warmUp: [0.67], workSets: [1,1,1] });
        guides.push({ name: namePrefix + " B", category: cat, weightType: "WORK", warmUp: [0.67], workSets: [1,1,1] });
        guides.push({ name: namePrefix + " C", category: cat, weightType: "WORK", warmUp: [0.67], workSets: [1,1,1] });
    }
    addRirGuides("RIR 6-10", "LOW");
    addRirGuides("RIR 8-12", "MEDIUM");
    addRirGuides("RIR 8-15", "MEDIUM");
    addRirGuides("RIR 10-15", "HIGH");
    addRirGuides("RIR 12-20", "HIGH");
    // END RIR guides

    return guides;
}




export function _getGuidePercentages (exerciseNumber: string, guide: Guide): number[] {
    // used by <grid-row>
    var percentages = [] as number[];
    var warmUp = exerciseNumber == "1" || exerciseNumber == "1A";
    //           ^^^ see also supportFunctions.ts / _newExercise()
    if (warmUp) {
        percentages = percentages.concat(guide.warmUp);
    }
    percentages = percentages.concat(guide.workSets);
    return percentages;
}


export function _useGuideParts(guideType: Ref<string>) {
    // e.g. `guideType.value == "12-14"` --> { guideLowReps: 12, guideHighReps: 14 }
    return computed(() => {
        if (guideType.value) {
            // Regular expression to match the pattern of numbers before and after the dash
            const regex = /(\d+)-(\d+)/;
            const match = guideType.value.match(regex);
            if (match) {
                return {
                    guideLowReps: parseInt(match[1]),
                    guideHighReps: parseInt(match[2]),
                    hasProgression: /^[a-zA-Z]/.test(guideType.value) // true if `guideType` starts with a letter
                }
            }
        }
        return {
            guideLowReps: 0,
            guideHighReps: 0,
            hasProgression: false
        }
    });
}





export function _getRirGuidance(guideName: string, weekNumber?: number, isDeloadFlag: boolean = false): RirGuidance | null {
    if (!guideName || (!weekNumber && !isDeloadFlag)) {
        return null;
    }

    if (weekNumber !== undefined && (weekNumber < 1 || weekNumber > 8)) {
        return null;
    }

    // Guide name must end in A, B or C (case-insensitive)
    const category = guideName.trim().slice(-1).toUpperCase();

    const schemes/*: Record<string, (number | string)[]>*/ = {
        A: [4, "3-4", 3, 3, "2-3", "2-3", 2, "5+"],
        B: [4, 3, 3, "2-3", 2, 2, "1-2", "5+"],
        C: [4, 3, "2-3", 2, 2, "1-2", "0-1", "5+"]
    };

    const labels/*: Record<string, string>*/ = {
        A: "Heavy free-weight compounds",
        B: "Supported compounds",
        C: "Isolation"
    };

    const rirScheme = schemes[category];
    if (!rirScheme) return null;

    const isDeload = isDeloadFlag || weekNumber === 8;
    const targetRir = isDeload ? "5+" : rirScheme[(weekNumber ?? 1) - 1];

    const rirText = typeof targetRir === "number"
        ? `${targetRir}`
        : targetRir.replace("-", "–");

    const weekLabel = weekNumber ? `Week ${weekNumber}` : "Deload";

    return {
        targetRir,
        message: isDeload
            ? `${weekLabel} (Deload): Aim for 5+ RIR`
            : `${weekLabel} (${labels[category]}): Aim for ${rirText} RIR`,
        ...(isDeload && { isDeload: true })
    };
}



export function _getRirSchedule(guideName: string, currentWeek: number, blockStartDate?: string | Date): RirScheduleRow[] {
    if (!guideName) return [];

    const totalWeeks = Math.max(8, currentWeek);
    const start = blockStartDate ? new Date(blockStartDate) : null;
    const rows = [] as RirScheduleRow[];

    for (let week = 1; week <= totalWeeks; week++) {
        const guidance = _getRirGuidance(guideName, week, false);
        if (!guidance) continue;

        let weekStartDate = "";
        if (start && !isNaN(start.getTime())) {
            const d = new Date(start);
            d.setDate(start.getDate() + (week - 1) * 7);
            weekStartDate = d.toLocaleDateString("en-GB", {
                day: "numeric",
                month: "short"
            });
        }

        rows.push({
            weekNumber: week,
            weekStartDate,
            targetRir: String(guidance.targetRir).replace("-", "–"),
            isDeload: week === 8,
            isCurrent: week === currentWeek
        });
    }

    return rows;
}
