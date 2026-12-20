<style>
    .maintable {
        border-collapse: collapse;
        margin: 5px 0px;
    }
    .maintable td {
        text-align: right;
        border: none;
        padding-right: 5px;
    }
    .maintable td.border {
        border: solid 1px silver;
        padding-right: 0px;
    }
    .maintable td.score {
        color: gray;
        padding-right: 10px;
    }

    input.missing {
        background-color: #fee;
    }


    div.lastweekscomment-container {
        margin-top: 15px;
        margin-left: 15px;
        margin-bottom: 20px;
        font-size: 11px;
        color: #888;
    }
    .lastweekscomment-container + .lastweekscomment-container {
        /* reduce spacing between tip and comment */
        margin-top: -10px; 
    }
    div.lastweekscomment {
        background-color: #ddd; 
        color: #555; 
        width: 220px; 
        border-radius: 4px;
        padding: 4px 6px;
        vertical-align: top;
        display: inline-block;
    }
    div.lastweekscomment.tip {
        /* override some of lastweekscomment's values */
        background-color: #f0f0f0; 
        color: #777;
        white-space: pre-line;
    }
    span.lastweekscomment-label {
        display: inline-block;
        margin-top: 3px;
        margin-right: 4px;
    }


    /* .showonhover {
        opacity: 0;
    }
    .showonhover:hover {
        opacity: 1;
    } */

    .exercise-name-input {
        width: 225px;
    }
    .guide-label {
        width: 120px;
        display: inline-block;
        text-align: right;
    }
    .goal-input {
        width: 125px;
    }
    .comment-box { width: 300px; }
    .next-box { width: 140px; }

    @media (max-width: 768px) {
        /* reduce width of exercise-name-input on mobile */
        .exercise-name-input {
            width: 180px;
        }
        /* reduce amount of padding (width) of guide-label on mobile  */
        .guide-label {
            width: unset;
        }
        /* reduce width of goal-input on mobile */
        .goal-input {
            width: 102px;
        }
        /* reduce width of comment-box on mobile */
        .comment-box { width: 200px; }
        /* reduce width of next-box on mobile */
        .next-box { width: 120px; }
    }

    .deload-stripes {
        background-image: linear-gradient(
            135deg, 
            rgba(255, 255, 255, 0.4) 25%, 
            transparent 25%, 
            transparent 50%, 
            rgba(255, 255, 255, 0.4) 50%, 
            rgba(255, 255, 255, 0.4) 75%, 
            transparent 75%, 
            transparent
        );
        background-size: 30px 30px; /* Adjust this to change how thick the stripes are */
        background-blend-mode: overlay; /* This evens out the contrast */
        background-attachment: fixed; /* This forces the pattern to align across all elements */
    }

    div.leftline {
        width: 10px;
        left: -10px;
        top: 5px;
        height: calc(100% - 5px);
        position: absolute;
        z-index: -1;
    }
    div.leftline.weekreps0,
    div.header-highlight.weekreps0 {
        background-color: #eee; /* to make the background of a selected exercise
                                     gray instead of white (for exercises without a guide) */
    }

    .add-rir-to-goal-button {
        vertical-align: top;
        padding-top: 2px;
        padding-bottom: 2px;
        margin-left: 2px;
        border-radius: 4px;
        border-width: 1px;
        background-color: white;
        font-size: 12px;
    }
</style>

<template>
<div>
    <div class="leftline"
        :class="highlightClasses">
    </div>

    <div style="display: inline-block; border-bottom: solid 2px #ddd"
         v-on:click="divClicked">
         
        <div class="header-highlight"
            :class="highlightClasses"><!-- to highlight the selected exercise -->

            <div style="padding-top: 10px; margin-top: 5px; margin-bottom: 2px; font-weight: bold">
                Exercise
                <input type="text" v-model="exercise.number" style="width: 30px; font-weight: bold" />:
                <input type="text" v-model="exercise.name"   class="exercise-name-input"
                       list="exercise-names" autocapitalize="off" />
            </div>

            <div style="padding-bottom: 5px; margin-bottom: 10px; font-size: 14px">
                <!-- Guide -->
                <span>
                    <label class="guide-label">Guide:&nbsp;</label>
                    <select v-model="exercise.guideType"
                            style="max-width: 100px">
                            <option v-for="guide in guides"
                                    v-bind:key="guide.name"
                                    v-bind:value="guide.name"
                                    v-bind:style="{ 'color': guide.weightType == '1RM' ? 'dodgerblue' : '' }">
                                {{ guide.name + (isDigit(guide.name[0]) ? " reps" : "") }}
                            </option>
                    </select>
                </span>

                <!-- Reference -->
                <span v-if="false"><!-- v-if="currentExerciseGuide.weightType" -->

                    <template v-if="currentExerciseGuide.weightType == 'WORK'">
                        <label style="margin-left: 20px">Work weight:
                        </label>
                        <span v-if="unroundedWorkWeight"
                            style="position: absolute; margin-top: 30px; width: 69px; text-align: right; color: pink">
                            {{ unroundedWorkWeight.toFixed(2) }}
                        </span>
                        <number-input v-model="roundedWorkWeight" style="width: 65px" class="verdana"
                                    v-bind:class="{ 'missing': enterWeightMessage }" /> kg
                    </template>

                    <template v-if="currentExerciseGuide.weightType == '1RM'">
                        <label style="margin-left: 20px">1RM: 
                        </label>
                        <number-input v-model="exercise.ref1RM" style="width: 65px" class="verdana"
                                    v-bind:class="{ 'missing': enterWeightMessage }" /> kg
                    </template>

                    <!-- <button style="padding: 3px 5px"
                            v-on:mousedown.prevent="guessWeight"
                            v-on:contextmenu.prevent
                            >Guess</button> -->
                            <!-- hidden feature: different mouse button = different target
                                                * left = average of last 10
                                                * middle = midpoint between average and max
                                                * right = max of last 10 -->
                    <span v-if="currentExerciseGuide.weightType == 'WORK' && exercise.ref1RM"
                        style="color: pink"> 1RM = {{ exercise.ref1RM.toFixed(1) }}</span>
                </span>
                
                <!-- Goal -->
                <label style="margin-left: 11px">Goal:&nbsp;</label>
                <input type="text" class="goal-input" v-model="exercise.goal" />
            </div>
        </div><!-- /headerHighlightClass -->

        <div v-if="rirGuidance"
            class="lastweekscomment-container">
            <span class="lastweekscomment-label">🎯 RIR guide:</span>
            <div class="lastweekscomment tip">{{ rirGuidance.message }}</div>
            <button v-if="!/\brir\b/i.test(exercise.goal || '')"
                    @click="addRirToGoal"
                    class="add-rir-to-goal-button"
                    type="button">Add to goal</button>
        </div>

        <div v-if="exercise.preset?.tip"
             class="lastweekscomment-container">
            <span class="lastweekscomment-label">💡Tip:</span>
            <div class="lastweekscomment tip">{{ exercise.preset?.tip }}</div>
        </div>

        <div v-if="previous"
             class="lastweekscomment-container"> 
                <span class="lastweekscomment-label">🗨 Previous comment: ({{ previous.date }})</span><br />
                <div class="lastweekscomment" 
                     style="margin-left: 38px;">{{ previous.comment }}</div>
                <!-- <button v-if="!exercise.goal"
                        v-bind:disabled="goalNumbers.length != 2"
                        style="margin-left: 5px"
                        v-on:click="getNextWeight">Apply</button> -->
        </div>
        
        <div v-if="enterWeightMessage"
                style="background-color: pink; padding: 10px 20px; color: crimson; display: inline-block; border-radius: 5px; margin-left: 88px; margin-bottom: 20px">
            {{ enterWeightMessage }}
        </div>

        <div v-show="!enterWeightMessage" >
            <table class="maintable">
                <thead>
                    <tr>
                        <th v-if="currentExerciseGuide.weightType == '1RM'" class="smallgray">%1RM</th>
                        <th>Set</th>
                        <!-- <th v-if="show1RM && showGuide">Guide</th> -->
                        <th>Weight</th>
                        <th>Reps</th>
                        <th>RIR</th>
                        <th>Rest</th>
                        <th class="smallgray" style="min-width: 45px">
                            <!-- {{ showRI ? "%RI" : "Est 1RM" }} -->
                            Est 1RM
                        </th>
                        <th v-if="showVolume" class="smallgray">Volume</th>
                    </tr>
                </thead>
                <tbody>
                    <grid-row v-for="(set, setIdx) in exercise.sets"
                        v-bind:set="set" 
                        v-bind:set-idx="setIdx"
                        v-bind:show-volume="showVolume"
                        v-bind:ref1-r-m="exercise.ref1RM"
                        v-bind:read-only="false"
                        v-bind:one-rm-formula="oneRmFormula"
                        v-bind:guide-name="exercise.guideType"
                        v-bind:guide="currentExerciseGuide"
                        v-bind:exercise="exercise"
                        v-bind:rest-timer="restTimers.length <= setIdx ? 0 : restTimers[setIdx]"
                        v-on:reps-entered="setRestTimeCurrentSet(setIdx + 1)"
                        v-bind:goal-work-set-reps="goalWorkSetReps"
                        v-bind:goal-work-set-weight="referenceWeightForGridRow"
                        v-bind:goal-target-rir="goalTargetRir || rirGuidance?.targetRir?.toString() || ''"
                        @delete-set="deleteSet($event)"
                        >
                   <!-- v-bind:reference-weight="referenceWeightForGridRow" -->
                   <!-- v-model:show-r-i="showRI" -->
                    </grid-row>
                    <tr>
                        <!-- <td v-if="show1RM"></td> -->
                        <td style="vertical-align: top; padding-top: 3px;">
                            <button v-on:click="addSet">+</button>
                        </td>
                        <td colspan="5" class="verdana"
                            style="text-align: left">

                            <button v-on:click="showNotes = !showNotes"
                                    style="margin-right: 5px">📝</button>
                                    
                            <span v-if="exercise.goal || exercise.next || showNotes || guideParts.hasProgression"
                                  style="display: inline-block; padding-top: 15px">
                                <span style="font-size: 12.5px">Next: </span>
                                <input type="text" v-model="exercise.next" 
                                       class="next-box" style="font-size: smaller"
                                       placeholder="weight x reps or @ RIR" />
                                <!-- <button v-if="!exercise.next"
                                        @click="guessNext">Guess</button> -->
                            </span>
                        </td>
                    </tr>
                    <tr v-if="showNotes">
                        <td colspan="6">
                            <!-- <span style="font-size: smaller">Comment:</span> -->
                            <input type="text" v-model="exercise.comments" 
                                    class="comment-box"
                                    style="font-size: smaller"
                                    placeholder="Comment" />
                            
                            <span style="font-size: smaller">&nbsp;&nbsp;Tag:</span>
                            <!-- (this helps put the workout "headlines" in context) -->
                            <select v-model="exercise.etag"
                                    style="vertical-align: top; min-height: 25px; margin-bottom: 1px; width: 45px">
                                <option v-bind:value="0"></option>
                                <option v-for="(value, key) in tagListExceptHidden"
                                        v-bind:value="key"
                                    >{{ value.emoji }} - {{ value.description }}</option>
                            </select>
                        </td>
                    </tr>
                    <tr v-if="showVolume">
                        <td></td>
                        <td colspan="5"
                            style="text-align: left; padding-left: 40px">
                            <span v-if="showVolume"
                                class="smallgray"
                                style="padding-right: 10px">
                                    Total volume: {{ totalVolume }}
                            </span>
                            <!-- Headline -->
                            <!-- <span v-show="showNotes"
                                style="padding: 0 5px; font-size: 11px"
                                v-bind:style="{ 'opacity': currentExerciseHeadline.numSets <= 1 ? '0.5' : null,
                                            'font-weight': currentExerciseHeadline.numSets >= 3 ? 'bold' : null }"
                                v-bind:class="'weekreps' + currentExerciseHeadline.reps"
                                >Headline: {{ currentExerciseHeadline.headline }}
                            </span> -->
                        </td>
                    </tr>
                    <tr>
                        <td style="padding-bottom: 7px"></td>
                    </tr>
                </tbody>
            </table>
        </div>
    </div>
</div>
</template>

<script lang="ts">
    import { defineComponent, PropType, computed, watch, onMounted, onBeforeUnmount, ref, toRef, Ref } from "vue";
    import { Exercise, RecentWorkout, Guide, Preset } from './types/app';
    import { _getHeadline } from "./headline";
    import { _newSet, _volumeForSet, _calculateMax1RM, _oneRmToRepsWeight, _roundGuideWeight, _calculateAvg1RM, _arrayAverage, _getIncrement } from './supportFunctions'
    import { globalState } from "./globalState";
    import { _useGuideParts, _getRirGuidance } from "./guide";
    import { _newSetsFromGuide, getPrevious_IfWasRecent } from "./presets";

    export default defineComponent({
        props: {
            exercise: { 
                type: Object as PropType<Exercise>, 
                required: true 
            },
            recentWorkouts: { 
                type: Array as PropType<RecentWorkout[]>,
                required: true
            },
            showVolume: Boolean,
            guides: {
                type: Array as PropType<Guide[]>,
                required: true
            },
            oneRmFormula: String,
            weekNumber: Number,
            getNextExerciseNumber: Function,
            exerciseIsSelected: Boolean,
            exerciseNamesAutocomplete: Array as PropType<string[]>
        },
        setup(props, context) {
            
            // See also presets.ts / extractGoalFromPreviousComment
            const previous = computed(() => {
                let found = props.recentWorkouts.find(z => z.name == props.exercise.name);
                if (found && found.comments) {
                    return {
                        comment: found.comments,
                        date: moment(found.date).fromNow()
                    }
                } else {
                    return null;
                }
            });

            // WORK IN PROGRESS //function getLastWeeksGoal() {
            // WORK IN PROGRESS //    let found = props.recentWorkouts.find(z => z.name == props.exercise.name);
            // WORK IN PROGRESS //    if (found && found.goal) {
            // WORK IN PROGRESS //        return found.goal;
            // WORK IN PROGRESS //    } else {
            // WORK IN PROGRESS //        return null;
            // WORK IN PROGRESS //    }
            // WORK IN PROGRESS //}
            // See also presets.ts / extractGoalFromPreviousComment
            const parsedGoal = computed(() => {
                const raw = (props.exercise.goal || "").trim();
                if (!raw) {
                    return { 
                        weight: undefined, // as number | undefined, 
                        reps: 0, 
                        rir: "" 
                    };
                }

                // Check for RIR goal first, e.g. "30 @ 3 RIR" or "30 @ 2-3 RIR"
                const rirMatch = raw.match(/^(.*?)\s*@\s*(\d+(?:\s*[-–]\s*\d+)?\+?)\s*RIR\b/i);
                if (rirMatch) {
                    const weightVal = parseFloat(rirMatch[1].trim());
                    return {
                        weight: Number.isNaN(weightVal) ? undefined : weightVal,
                        reps: 0,
                        rir: rirMatch[2].replace(/\s+/g, "")
                    };
                }

                // Otherwise check for rep goal, e.g. "30 x 10"
                const repMatch = raw.match(/^(.*?)\s*x\s*(\d+)/i);
                if (repMatch) {
                    const weightVal = parseFloat(repMatch[1].trim());
                    return {
                        weight: Number.isNaN(weightVal) ? undefined : weightVal,
                        reps: parseInt(repMatch[2], 10),
                        rir: ""
                    };
                }

                // Fallback: just a weight number, e.g. "30"
                const weightOnly = parseFloat(raw);
                return {
                    weight: Number.isNaN(weightOnly) ? undefined : weightOnly,
                    reps: 0,
                    rir: ""
                };
            });

            const goalWorkSetReps = computed(() => parsedGoal.value.reps);
            const goalTargetRir = computed(() => parsedGoal.value.rir);

            const referenceWeightForGridRow = computed(() => {
                // This depends on the guide type:
                // * For "1RM" guide type, this is the 1RM, and <grid-row> calculates
                //   the guide weight as a percentage of this (e.g. 60% for 12-15 reps).
                // * For the "WORK" guide type, this is the weight used
                //   for the work sets. (So work sets will be 100% of this).
                if (currentExerciseGuide.value.weightType == "1RM") {
                    return props.exercise.ref1RM;
                }
                else if (currentExerciseGuide.value.weightType == "WORK") {
                    if (parsedGoal.value.weight !== undefined) {
                        return parsedGoal.value.weight;
                    } else {
                        // Old "enter work weight" box
                        return roundedWorkWeight.value;
                    }
                }
            });


            // See also presets.ts / extractGoalFromPreviousComment
            //function getNextWeight() {
            //    if (goalNumbers.value.length == 2) {
            //        roundedWorkWeight.value = globalState.calcWeight = goalNumbers.value[0];
            //        props.exercise.goal = goalNumbers.value[0] + " x " + goalNumbers.value[1];
            //    }
            //}

            function addSet() {
                //if (confirm("Are you sure you want to add a new set?")) {
                    props.exercise.sets.push(_newSet("WK"));
                //}
            }

            function deleteSet(setIdx: number) {
                props.exercise.sets.splice(setIdx, 1);
            }

            const currentExerciseHeadline = computed(() => {
                let [headlineReps,repsDisplayString,headlineNumSets,headlineWeight] = _getHeadline(props.exercise);
                return {
                    headline: headlineNumSets == 0 ? "None" 
                            : headlineWeight + " x " + repsDisplayString,
                    numSets: headlineNumSets,
                    reps: headlineReps
                };
            });

            const currentExerciseGuide = computed(() => {
                let found = props.guides.find(g => g.name == props.exercise.guideType);
                return found || props.guides[0]; // fallback to default (empty) guide if not found
            });


            const enterWeightMessage = computed(() =>  {
                return ""; // TODO maybe base this on "Goal" instead?
                if (totalVolume.value == 0) {
                    // ^^^ only show this message when the exercise is empty
                    //    (to avoid showing it after a page refresh
                    //     when the exercise is populated
                    //     but the work weight is cleared)
                    if (currentExerciseGuide.value.weightType == "1RM"
                        && !props.exercise.ref1RM) {
                        return "Enter 1RM";
                    }
                    else if (currentExerciseGuide.value.weightType == "WORK"
                        && !roundedWorkWeight.value) {
                        return "Enter a work weight";
                    }
                }
                return ""; // false when evaluated as a boolean (falsy)
            });

            function isDigit (str: string): boolean {
                if (!str) return false;
                return str[0] >= '0' && str[0] <= '9';
            }

            const totalVolume = computed(() => {
                return props.exercise.sets.reduce(function(acc, set) { return acc + _volumeForSet(set) }, 0);
            });

            function divClicked() {
                context.emit("select-exercise"); // handled by <workout-calc> (parent component)
                // ^^^ note this will cause `props.exerciseIsSelected` to change to true,
                //     triggering the watcher below to update the global calculators:
            }

            // Update calculators
            // (only if exercise selection changes)
            watch(() => props.exerciseIsSelected, thisIsSelected => {
                if (thisIsSelected) {
                    // BEGIN update calculators
                    if (currentExerciseGuide.value.weightType == "1RM") {
                        globalState.calc1RM = props.exercise.ref1RM;
                        globalState.calcWeight = convert1RMtoWorkSetWeight(props.exercise.ref1RM);
                    }
                    else if (currentExerciseGuide.value.weightType == "WORK") {
                        globalState.calc1RM = props.exercise.ref1RM;
                        globalState.calcWeight = referenceWeightForGridRow.value; // roundedWorkWeight.value;
                    }
                    else {
                        globalState.calcWeight = 0;
                        globalState.calc1RM = 0;
                    }
                    // END update calculators
                }
            });

            watch([() => props.exercise.guideType, // watch for guide changes
                   () => props.exercise.etag, // and for deload (to remove a set)
                   () => props.exercise // also fire when the entire `exercise` object is replaced (e.g. when starting a new workout)
                ], () => {
                if (totalVolume.value == 0) {
                    // populate `sets`:
                    //   guide changed and the exercise is empty, so reset it
                    //   (i.e. add the appropriate number/type of sets, depending on the selected guide)
                    let guide = props.guides.find(g => g.name == props.exercise.guideType);
                    props.exercise.sets = _newSetsFromGuide(guide, props.exercise.number, props.exercise.name, props.exercise.etag == "DL", props.exercise.preset);
                    // populate "next":
                    props.exercise.next = "";
                    if (props.exercise.etag == "DL") {
                        let prev = getPrevious_IfWasRecent(props.recentWorkouts, props.exercise.name);
                        props.exercise.next = prev?.goal || ""; // deload: re-set previous goal for next time
                    }                                           // (see also presets.ts / _applyPreset)
                }
            }, { immediate: true });

            // BEGIN rest timer
            let referenceTime = 0; // the time the previous set was completed
            let currentSet = 0; // current index into `restTimers` array, updated when <grid-row> emits `reps-entered` event
            function setRestTimeCurrentSet(setIdx: number) {
                currentSet = setIdx;
                referenceTime = new Date().getTime();
            }
            const restTimers = ref([]) as Ref<number[]>; // array of rest times (in seconds) for each set
            function everySecond() {
                while(restTimers.value.length <= currentSet)
                    restTimers.value.push(0); // add extra items to array as required
                restTimers.value[currentSet] = (new Date().getTime() - referenceTime) / 1000; // calculate difference between `referenceTime` and current time
            }
            let timerId = 0;
            onMounted(() => {
                timerId = setInterval(everySecond, 1000);
            });
            onBeforeUnmount(() => {
                clearInterval(timerId);
            });
            function shouldShowNotes() { 
                return !!props.exercise.comments // show if comments have been written... (e.g. on page refresh)
                    || !!props.exercise.etag
                // OLD ////|| (lastWeeksComment.value || "").toLowerCase().startsWith("next:"); // ...or if there was a "next:" comment last week
                // OLD //|| props.exercise.guideType.startsWith("Double") // show the box to remind the...
                // OLD //|| props.exercise.guideType.startsWith("Wave"); // ...user to set a goal for next time
            }
            const showNotes = ref(shouldShowNotes());
            watch(() => props.exercise, () => {
                // exercise changed (e.g. new workout started),
                // so clear rest times
                restTimers.value = [];
                currentSet = 0;
                unroundedWorkWeight.value = 0;
                roundedWorkWeight.value = 0;
                showNotes.value = shouldShowNotes();
            });
            // END rest timer

            const unroundedWorkWeight = ref(0);
            const roundedWorkWeight = ref(0);

            function convert1RMtoWorkSetWeight(averageMax1RM: number) {
                // a similar method is used in <grid-row> component 
                let percentage = currentExerciseGuide.value.workSets[0]; // e.g. 0.60 = 60% of 1RM
                let unrounded = averageMax1RM * percentage;
                let rounded = _roundGuideWeight(unrounded, props.exercise.name); // rounded to nearest 2 or 2.5
                return rounded;
            }

            // function calculateTop3(arr: number[]) {
            //     // Calculate the average of the top 3 values in an array
            //     arr.sort((a, b) => b - a); // sort descending
            //     return calculateAverage(arr.slice(0, 3));
            // }

            //function calculateMidpoint(arr: number[]) {
            //    // Calculate the mid-point between the average and the maximum value
            //    let average = _arrayAverage(arr);
            //    let maxValue = Math.max(...arr);
            //    return average + ((maxValue - average) / 2);
            //}


           
            //function guessWeight(event: MouseEvent) {
            //    let prevMaxes = []; // maximum 1RMs
            //    let count = 0;
            //    unroundedWorkWeight.value = 0;
            //    roundedWorkWeight.value = 0;
            //    
            //    // Get last 10 Max1RM's for this exercise
            //    for (const exercise of props.recentWorkouts) {
            //        if (exercise.name == props.exercise.name) {
            //            prevMaxes.push(_calculateMax1RM(exercise.sets, props.oneRmFormula));
            //            count++;
            //        }
            //        if (count == 10) break; // look at previous 10 attempts at this exercise only
            //    }
            //
            //    // Get the 1RM
            //    // (using the *maximum* value, because many of the previous
            //    //  workouts will deliberately be below 100% intensity
            //    //  and therefore the 1RM values will be lower than the true 1RM.)
            //    let oneRM = props.exercise.ref1RM = globalState.calc1RM = Math.max(...prevMaxes);
            //
            //    // Calculate relative 1RM
            //    let button = event.button;
            //    let relative1RM = 
            //        //---- button 0 = left button ----
            //        button == 0 ? oneRM * 0.8625 // Moderate+ = 86.25% of 1RM (for most work sets)
            //        //---- button 1 = middle button + shift key ----
            //        : button == 1 && event.shiftKey ? oneRM * 0.9313 // Half way between left and right buttons
            //        //---- button 1 = middle button ----
            //        : button == 1 ? oneRM * 0.775 // Deload = 77.5% of 1RM
            //        //---- button 2 = right button ----
            //        : oneRM * 1; // Heavy = 100% of 1RM (for 1RM tests)
            //    relative1RM = Math.round(relative1RM * 10) / 10; // round to nearest 1 d.p.
            //
            //    // Populate "1RM" or "Work weight" box:
            //    if (currentExerciseGuide.value.weightType == "1RM") {
            //        // For "1RM" guides, the `oneRM` value can be used directly.
            //        // Note that `relative1RM` is not used here, this is because
            //        // the percentage of 1RM is built into the guide itself,
            //        // (e.g. the "12-15" guide uses 60% of 1RM), so there is
            //        // no need to apply the percentage reduction of `relative1RM` here.
            //        globalState.calcWeight = convert1RMtoWorkSetWeight(oneRM);
            //    }
            //    else if (currentExerciseGuide.value.weightType == "WORK") {
            //        // For "working weight" guides, the value needs to be converted:
            //        // Convert the `relative1RM` value into a working weight for this rep range
            //        // (e.g. if 1RM is 40kg and rep range is ~10, then working weight will be ~30kg)
            //        let guideParts = props.exercise.guideType.split('-');
            //        if (guideParts.length == 2) {
            //            let guideLowReps = Number(guideParts[0]); // min (e.g. "8-10" -> 8)
            //            unroundedWorkWeight.value = _oneRmToRepsWeight(relative1RM, guideLowReps, props.oneRmFormula); // precise weight (not rounded)
            //            roundedWorkWeight.value = globalState.calcWeight = _roundGuideWeight(unroundedWorkWeight.value, props.exercise.name); // rounded to nearest 2 or 2.5
            //        }
            //    }
            //}


           




            const guideParts = _useGuideParts(toRef(() => props.exercise.guideType));

            // currently hidden // function guessNext() {
            // currently hidden //     // guess what the goal will be for next time, 
            // currently hidden //     // based on the current goal and rep range
            // currently hidden //     // (then set this as the comment)
            // currently hidden //     if (!props.exercise.goal) {
            // currently hidden //         alert("Goal not set");
            // currently hidden //         return;
            // currently hidden //     }
            // currently hidden //     if (props.exercise.guideType.startsWith("Double")) {
            // currently hidden //         // BEGIN DOUBLE PROGRESSION
            // currently hidden //         // WORK IN PROGRESS //let isDeloadWeek = goal.toLower().includes("deload") || tag == "DL"
            // currently hidden //         // WORK IN PROGRESS //if (isDeload) {
            // currently hidden //         // WORK IN PROGRESS //   let goal = getLastWeeksGoal();
            // currently hidden //         // WORK IN PROGRESS //   if (goal) {
            // currently hidden //         // WORK IN PROGRESS //       let goalParts = getGoalParts(goal);
            // currently hidden //         // WORK IN PROGRESS //       if (goalParts) {
            // currently hidden //         // WORK IN PROGRESS //           let nextWeight = goalParts[0];
            // currently hidden //         // WORK IN PROGRESS //           let nextReps = goalParts[1];
            // currently hidden //         // WORK IN PROGRESS //}
            // currently hidden //         let nextWeight = referenceWeightForGridRow.value; // same weight as currently (this is derived from `goal`)
            // currently hidden //         let nextReps = goalWorkSetReps.value + 1; // one more rep
            // currently hidden //         let suffix = "";
            // currently hidden //         if ((props.weekNumber+1) % 4 == 0) {
            // currently hidden //             // Deload every 4 weeks
            // currently hidden //             // (need to use weekNumber+1 because we're setting a goal for *next* time,
            // currently hidden //             //  so the `+1` is required to see what week number it will be *next* week,
            // currently hidden //             //  i.e. if next week is the 4th week then it will be a deload.)
            // currently hidden //             nextReps = guideParts.value.guideLowReps;
            // currently hidden //             suffix = " x 2 (Deload)"; // 2 sets instead of 3
            // currently hidden //         }
            // currently hidden //         else if (nextReps > guideParts.value.guideHighReps) {
            // currently hidden //             // Top of rep range: increase weight
            // currently hidden //             nextWeight = _smallIncrement(nextWeight, props.exercise.name);
            // currently hidden //             nextReps = guideParts.value.guideLowReps;
            // currently hidden //         }
            // currently hidden //         props.exercise.next = nextWeight + " x " + nextReps + suffix;
            // currently hidden //         // END DOUBLE PROGRESSION
            // currently hidden //     } else if (props.exercise.guideType.startsWith("Wave")) {
            // currently hidden //         // BEGIN WAVE LOADING
            // currently hidden //         if ((guideParts.value.guideHighReps - guideParts.value.guideLowReps) != 2) {
            // currently hidden //             alert("Only works with guides 2 reps apart, e.g. 4-6");
            // currently hidden //             return;
            // currently hidden //         }
            // currently hidden //         let nextReps = goalWorkSetReps.value - 1; // reduce reps 
            // currently hidden //         let nextWeight = _smallIncrement(referenceWeightForGridRow.value, props.exercise.name); // increase weight
            // currently hidden //         let suffix = "";
            // currently hidden //         if (nextReps < guideParts.value.guideLowReps) {
            // currently hidden //             // end of cycle
            // currently hidden //             if (!props.exercise.goal.includes("Deload")) {
            // currently hidden //                 // haven't done a deload yet, so program one:
            // currently hidden //                 nextReps = guideParts.value.guideLowReps;
            // currently hidden //                 for (let i = 0; i < 3; i++) { // reduce weight 3 times, to get it back to the same weight...
            // currently hidden //                     nextWeight = _smallDecrement(nextWeight, props.exercise.name); // ...used at the start of this cycle
            // currently hidden //                 }
            // currently hidden //                 suffix = " x 2 (Deload)"; // 2 sets instead of 3
            // currently hidden //             }
            // currently hidden //             else {
            // currently hidden //                 // have already done a deload, so start the next cycle:
            // currently hidden //                 nextReps = guideParts.value.guideHighReps;
            // currently hidden //             }
            // currently hidden //         }
            // currently hidden //         props.exercise.next = nextWeight + " x " + nextReps + suffix;
            // currently hidden //         // END WAVE LOADING
            // currently hidden //     } else {
            // currently hidden //         if (!props.exercise.guideType)
            // currently hidden //             alert("No guide selected");
            // currently hidden //         else
            // currently hidden //             alert("Unknown progression strategy for guide '" + props.exercise.guideType + "'");
            // currently hidden //     }
            // currently hidden // }

            // BEGIN Auto-number feature
            watch(() => props.exercise.sets, () => {
                if (props.exercise.number == "A" 
                    && totalVolume.value > 0 // don't auto-number when exercise is first populated (after choosing a preset)
                    && props.getNextExerciseNumber) {
                    // call `getNextExerciseNumber` function (in <workout-calc>)
                    props.exercise.number = props.getNextExerciseNumber();
                }
            }, { deep: true });
            // END Auto-number

            // Background highlight
            const highlightClasses = computed(() => {
                let classes = [];
                if (props.exerciseIsSelected) {
                    classes.push('weekreps' + guideParts.value.guideHighReps);
                    if (props.exercise.etag == "DL") {
                        classes.push("deload-stripes");
                    }
                }
                return classes;
            });

            const tagListExceptHidden = computed(() => {
                // `globalState.tagList` is an object not an array
                // which makes it slighly more complicated to filter:
                //   1. `Object.entries` turns it into an array, 
                //   2. it is then filtered 
                //   3. and turned back into an object (by `Object.fromEntries`)
                let objectAsArray = Object.entries(globalState.tagList);
                let filtered = objectAsArray.filter(([key, value]) => !value.hidden);
                return Object.fromEntries(filtered);
            });

            const rirGuidance = computed(() => {
                return _getRirGuidance(
                    props.exercise.guideType,
                    props.weekNumber,
                    props.exercise.etag == "DL"
                );
            });

           function addRirToGoal() {
                const targetRir = rirGuidance.value?.targetRir;
                if (targetRir == null || targetRir === "") return;

                const rirText = `@ ${targetRir} RIR`;
                const current = (props.exercise.goal || "").trim();

                if (/\bRIR\b/i.test(current)) return;

                props.exercise.goal = current ? `${current} ${rirText}` : rirText;
            }
            
            return { 
                previous, addSet, currentExerciseHeadline, currentExerciseGuide, 
                enterWeightMessage, isDigit, totalVolume, divClicked, 
                restTimers, setRestTimeCurrentSet, /*guessWeight,*/ unroundedWorkWeight, roundedWorkWeight,
                showNotes, referenceWeightForGridRow, /*showRI*/ 
                //goalNumbers, getNextWeight, 
                goalWorkSetReps, deleteSet, highlightClasses, guideParts,
                // currently hidden // guessNext
                tagListExceptHidden,
                goalTargetRir, rirGuidance, addRirToGoal
            };
        }
    });
</script>