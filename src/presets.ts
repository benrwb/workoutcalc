
import { Preset, Exercise, GuideWeek, Guide, RecentWorkout, PresetExercise, Set, RirGuidance } from "./types/app";
import { _newExercise, _newSets } from './supportFunctions';
import * as moment from "moment";
import { _getRirGuidance } from "./guide";

/**
 * Parses the raw exercise number field into the base identifier, optional warm-up sets, and optional work sets.
 * Uses '/' as separator:
 *   - "1A 3/"  -> warmupSets = 3, workSets = undefined
 *   - "1A /2"  -> warmupSets = undefined, workSets = 2
 *   - "1A 3/2" -> warmupSets = 3, workSets = 2
 *   - "1A"     -> warmupSets = undefined, workSets = undefined
 */
function parseExerciseNumber(rawField: string): [string, number | undefined, number | undefined] {
    const trimmed = rawField.trim();
    const match = trimmed.match(/^(.*?)(?:\s+(\d*)\/(\d*))?$/);

    if (!match || !trimmed.includes("/")) {
        return [trimmed, undefined, undefined];
    }

    const exerciseNumber = (match[1] || "").trim();
    const warmupSets = match[2] ? parseInt(match[2], 10) : undefined;
    const workSets = match[3] ? parseInt(match[3], 10) : undefined;

    return [exerciseNumber, warmupSets, workSets];
}



// Note that at the moment, presets must be created 
// as tab-separated text, and saved as a text file "presets.txt"
// in the same folder as "workouts.json"

export function _parsePresets(str: string): Preset[] {
    var presets = [] as Preset[];

    if (!str) return [];

    var lines = str.split(/\r?\n/); // optional \r followed by \n (to handle both Unix \n and Windows \r\n newlines)
    for (var i = 0; i < lines.length; i++) {
        if (lines[i].startsWith('#')) continue; // ignore comments
        var parts = lines[i].split('\t');
        if (parts.length < 4) continue;

        var presetName = parts[0];
        var [exerciseNumber, warmupSets, workSets] = parseExerciseNumber(parts[1]);
        var exerciseGuide = parts[2];
        var exerciseName = parts[3];
        var exerciseTip = parts.length > 4 ? parts[4].replaceAll('\\n', '\n') : null;

        // Find existing preset, or create new one it doesn't exist
        var preset = presets.find(z => z.name == presetName);
        if (!preset) {
            preset = { name: presetName, exercises: [] };
            presets.push(preset);
        }

        // Add exercise to preset
        preset.exercises.push({
            number: exerciseNumber,
            guide: exerciseGuide,
            name: exerciseName,
            tip: exerciseTip,
            warmupSets,
            workSets
        });
    }

    return presets;
}

export function _applyPreset(preset: Preset, weekNumber: number, guides: Guide[], recentWorkouts: RecentWorkout[]): Exercise[] {
    return preset.exercises.map(function(preset): Exercise {
        let guideName = preset.guide; // e.g. a guide like "12-14"
        
        // Guide weeks (i.e. where the rep range varies according to `weekNumber`)
        // OLD // let guideWeeks = _getGuideWeeks(preset.guide);
        // OLD // let currentWeek = guideWeeks.find(z => weekNumber >= z.fromWeek && weekNumber <= z.toWeek);
        // OLD // if (currentWeek) {
        // OLD //     guideName = currentWeek.guide;
        // OLD // }

        // Expand guide name
        // e.g. if the preset says "D8-12",
        //      then expand this to "Double 8-12"
        guideName = guideName.replace(/^D/, "Double ");
        guideName = guideName.replace(/^W/, "Wave ");
        guideName = guideName.replace(/^L/, "Linear "); // not currently used but might be in future
        
        // isDeload?
        let isDeload = false;
        let previous = getPrevious_IfWasRecent(recentWorkouts, preset.name);
        if (previous?.next?.includes("Deload") || previous?.etag == "DN") { // DN = Deload next week
            isDeload = true;
        }

        // Handle RIR guides
        let goal = previous?.next || "";
        if (guideName.startsWith("R") && (guideName.endsWith("A") || guideName.endsWith("B") || guideName.endsWith("C"))) {
            // e.g. change "R8-12A" to "RIR 8-12 A"
            guideName = "RIR " + guideName.slice(1, -1) + " " + guideName.slice(-1);
            const guidance = _getRirGuidance(guideName, weekNumber, isDeload);
            goal = addRirToGoal(goal, guidance);
        }

        // Guide - used to determine number of sets (i.e. how many rows to create)
        //let guide = guides.find(g => g.name == guideName);
        //let exercise = _newExerciseFromGuide(guide, preset.number, preset.name, isDeload);
        //
        //exercise.name = preset.name;
        //exercise.guideType = guideName;
        //exercise.goal = previous?.next;
        //if (isDeload) {
        //    exercise.etag = "DL";
        //    exercise.next = previous?.goal; // deload: re-set previous goal for next time
        //}                                   // see also exercise-container / watch([guideType, etag]...
        //exercise.tip = preset.tip;
        //exercises.push(exercise);

        return {
            warmUp: undefined, // applies to first exercise of workout only
            number: preset.number,
            name: preset.name,
            guideType: guideName,
            goal: goal,
            ref1RM: 0,
            sets: [], // will be populated by `watch([guideType, etag])` in exercise-container (using `_newSetsFromGuide` below)
            comments: "",
            etag: (isDeload) ? "DL" : "", // exercise tag
            next: "", // note that on deload weeks, `next` will be set to the previous goal
                      // this will be populated by `watch([guideType, etag])` in exercise-container
            preset: preset // so that <exercise-container> can access `preset.tip` and `preset.warmupSets`
        };
    });
}

function addRirToGoal(goal: string, rirGuidance: RirGuidance|null) {
    const targetRir = rirGuidance?.targetRir;
    if (targetRir == null || targetRir === "") return goal;

    const rirText = `@ ${targetRir} RIR`;
    const current = (goal|| "").trim();

    if (/\bRIR\b/i.test(current)) return goal;

    return current ? `${current} ${rirText}` : rirText;
}



export function _newSetsFromGuide(guide: Guide|undefined, exerciseNumber: string, exerciseName: string, isDeload: boolean, preset: PresetExercise|undefined): Set[] {
    let sets;
    if (guide) {
        let warmupSets;
        if (preset && preset.warmupSets != null) {
            // preset contains details about number of warmup sets, e.g. "1A:5"
            warmupSets = preset.warmupSets;
        } else {
            // warmup sets not configured, fallback to default number:
            let includeWarmup = (exerciseNumber == "1" || exerciseNumber == "1A" || exerciseName.includes("machine"));
            warmupSets = (includeWarmup) ? guide.warmUp.length : 0;
        }
        let workSets;
        if (preset && preset.workSets != null) {
            // preset contains details about number of work sets, e.g. "1A ^2"
            workSets = preset.workSets;
        } else {
            // work sets not configured, fallback to default number:
            workSets = guide.workSets.length;
        }
        sets = _newSets(warmupSets, workSets);
    } else {
        // if guide isn't found (e.g. if the preset guide is blank),
        // then default to 3 work sets and 0 warmup sets
        sets = _newSets(0, 3);
    }
    if (isDeload) {
        sets.pop(); // e.g. reduce from work sets from 3 to 2 on deload weeks
    }
    return sets;
}

export function getPrevious_IfWasRecent(recentWorkouts: RecentWorkout[], exerciseName: string) {
    // See also <exercise-container> / previous
    let found = recentWorkouts.find(z => z.name == exerciseName);
    if (found) {
        let daysDiff = moment().diff(found.date, "days");
        if (daysDiff < 17) { // Oct'25: only apply the goal if the previous workout was less than 17 days ago
                             // (this matches the colour-coding in prev-table, where red is used if daysSinceLastWorked > 16)
                             // (see also "Suggested reductions in weight after a break from lifting" table below)
            return found;
        }
    }
    return null;
}

//function extractGoalFromPreviousComment(recentWorkouts: RecentWorkout[], exerciseName: string) {
//    // See also <exercise-container> / lastWeeksComment
//    // See also <exercise-container> / goalNumbers
//    // See also <exercise-container> / getNextWeight
//    
//    let found = recentWorkouts.find(z => z.name == exerciseName);
//    if (found) {
//        let daysDiff = moment().diff(found.date, "days");
//        if (daysDiff < 17) { // Oct'25: only apply the goal if the previous workout was less than 17 days ago
//                             // (this matches the colour-coding in prev-table, where red is used if daysSinceLastWorked > 16)
//                             // (see also "Suggested reductions in weight after a break from lifting" table below)
//            if (found.next) {
//                return found.next; // 22/06/25 added new field `next` to use instead of `comments`
//            } else if (found.etag == "DL" && found.goal) {
//                // if previous week was a deload, then re-use last week's goal
//                return found.goal;
//            }
//        }
//    }
//    return null;
//}

// Suggested reductions in weight after a break from lifting:
// -----------------------------------------------------------------------------------------------------------------
// Time Off       | Effect on Strength                              | Recommendation
// ---------------|-------------------------------------------------|-----------------------------------------------
// Up to 1 week   | Minimal loss (neural adaptations remain intact) | Resume as normal or slightly under previous load
// 1–2 weeks      | Slight decline in performance                   | Drop weight by ~5–10%, ramp up within a week
// 2–4 weeks      | Noticeable strength/endurance loss              | Reduce weight by ~10–20%, fewer sets initially
// 4+ weeks       | Significant detraining, loss in strength & form | Return at ~50–70% of previous weight, rebuild over 2–4 weeks
// -----------------------------------------------------------------------------------------------------------------


// OLD //export function _getGuideWeeks(presetType: string): GuideWeek[] {
// OLD //    // used by _applyPreset (above) and by workout-calc.vue/guideInformationTable
// OLD //    if (presetType == "MAIN") { // Main lift, rep range depends on week
// OLD //        return [
// OLD //            // { fromWeek: 1, toWeek: 2, guide: "15-20" },
// OLD //            // { fromWeek: 3, toWeek: 4, guide: "12-14" },
// OLD //            // { fromWeek: 5, toWeek: 6, guide: "9-11" },
// OLD //            // { fromWeek: 7, toWeek: 8, guide: "6-8" },
// OLD //            // { fromWeek: 9, toWeek: 99, guide: "15-20" },
// OLD //
// OLD //            // Weekly undulating periodization:
// OLD //            // { fromWeek: 1, toWeek: 1, guide: "15-20" },
// OLD //            // { fromWeek: 2, toWeek: 2, guide: "12-14" },
// OLD //            // { fromWeek: 3, toWeek: 3, guide: "9-11" },
// OLD //            // { fromWeek: 4, toWeek: 4, guide: "6-8" },
// OLD //            // { fromWeek: 5, toWeek: 5, guide: "15-20" },
// OLD //            // { fromWeek: 6, toWeek: 6, guide: "12-14" },
// OLD //            // { fromWeek: 7, toWeek: 7, guide: "9-11" },
// OLD //            // { fromWeek: 8, toWeek: 8, guide: "6-8" },
// OLD //            // { fromWeek: 9, toWeek: 99, guide: "15-20" },
// OLD //
// OLD //            // Weekly undulating periodization, pyramid:
// OLD //            //{ fromWeek: 1, toWeek: 1, guide: "15-20" },
// OLD //            //{ fromWeek: 2, toWeek: 2, guide: "12-14" },
// OLD //            //{ fromWeek: 3, toWeek: 3, guide: "9-11" },
// OLD //            //{ fromWeek: 4, toWeek: 4, guide: "6-8" },
// OLD //            //{ fromWeek: 5, toWeek: 5, guide: "9-11" },
// OLD //            //{ fromWeek: 6, toWeek: 99, guide: "12-14" }
// OLD //            ////{ fromWeek: 7, toWeek: 99, guide: "15-20" }
// OLD //            
// OLD //            // MAIN
// OLD //            { fromWeek: 1, toWeek: 2, guide: "12-14" },
// OLD //            { fromWeek: 3, toWeek: 4, guide: "9-11" },
// OLD //            { fromWeek: 5, toWeek: 6, guide: "6-8" },
// OLD //            { fromWeek: 7, toWeek: 99, guide: "12-14" }
// OLD //        ];
// OLD //    }
// OLD //    if (presetType == "ACES") { // Accessory lift, rep range depends on week
// OLD //        return [
// OLD //            //{ fromWeek: 1, toWeek: 2, guide: "15-20" },
// OLD //            //{ fromWeek: 3, toWeek: 5, guide: "12-14" },
// OLD //            //{ fromWeek: 6, toWeek: 99, guide: "9-11" },
// OLD //
// OLD //            // { fromWeek: 1, toWeek: 1, guide: "15-20" },
// OLD //            // { fromWeek: 2, toWeek: 2, guide: "15-20" },
// OLD //            // { fromWeek: 3, toWeek: 3, guide: "12-14" },
// OLD //            // { fromWeek: 4, toWeek: 4, guide: "9-11" },
// OLD //            // { fromWeek: 5, toWeek: 5, guide: "15-20" },
// OLD //            // { fromWeek: 6, toWeek: 6, guide: "15-20" },
// OLD //            // { fromWeek: 7, toWeek: 7, guide: "12-14" },
// OLD //            // { fromWeek: 8, toWeek: 8, guide: "9-11" },
// OLD //            // { fromWeek: 9, toWeek: 99, guide: "15-20" },
// OLD //
// OLD //            // Weekly undulating periodization, pyramid:
// OLD //            //{ fromWeek: 1, toWeek: 1, guide: "15-20" },
// OLD //            //{ fromWeek: 2, toWeek: 2, guide: "12-14" },
// OLD //            //{ fromWeek: 3, toWeek: 3, guide: "9-11" },
// OLD //            //{ fromWeek: 4, toWeek: 4, guide: "6-8" },
// OLD //            //{ fromWeek: 5, toWeek: 5, guide: "9-11" },
// OLD //            //{ fromWeek: 6, toWeek: 99, guide: "12-14" }
// OLD //            ////{ fromWeek: 7, toWeek: 99, guide: "15-20" }
// OLD //
// OLD //            // ACES
// OLD //            { fromWeek: 1, toWeek: 3, guide: "12-14" },
// OLD //            { fromWeek: 4, toWeek: 6, guide: "9-11" },
// OLD //            { fromWeek: 7, toWeek: 99, guide: "12-14" }
// OLD //        ]
// OLD //    }
// OLD //    if (presetType == "M129") { // 12- and 9- rep ranges; deload every 4 weeks (main)
// OLD //        return [
// OLD //            { fromWeek: 1, toWeek: 2, guide: "12-14" },
// OLD //            { fromWeek: 3, toWeek: 4, guide: "9-11" },
// OLD //            { fromWeek: 5, toWeek: 5, guide: "Deload" },
// OLD //            { fromWeek: 6, toWeek: 7, guide: "12-14" },
// OLD //            { fromWeek: 8, toWeek: 9, guide: "9-11" },
// OLD //            { fromWeek: 10, toWeek: 99, guide: "Deload" },
// OLD //        ]
// OLD //    }
// OLD //    if (presetType == "A129") { // 12- and 9- rep ranges; deload every 4 weeks (accessory)
// OLD //        return [
// OLD //            { fromWeek: 1, toWeek: 3, guide: "12-14" },
// OLD //            { fromWeek: 4, toWeek: 4, guide: "9-11" },
// OLD //            { fromWeek: 5, toWeek: 5, guide: "Deload" },
// OLD //            { fromWeek: 6, toWeek: 8, guide: "12-14" },
// OLD //            { fromWeek: 9, toWeek: 9, guide: "9-11" },
// OLD //            { fromWeek: 10, toWeek: 99, guide: "Deload" },
// OLD //        ]
// OLD //    }
// OLD //    return []; // unknown preset type
// OLD //}