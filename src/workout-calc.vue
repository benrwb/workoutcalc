<style>
    button.pagebtn {
        padding: 10px 0;
        margin-right: 5px;
        min-width: 51px;
    }
    button.activeBtn {
        background-color: #fe3;
    }
    div.exdiv {
        margin-left: 2px;
        position: relative; /* because div.leftline is position: absolute */
        display: inline-block; /* required otherwise the tooltip won't work (because of position: relative) */
    }



    div.app-container {
        /* Container for the whole app. 
           This uses flexbox is used to position the navbar above the rest of the content */
        display: flex;
        flex-direction: column;
        height: 100vh;
    }
    div.content-container {
        /* All of the app's content, with the exception of the navbar */
        flex-grow: 1;
        overflow-y: auto;
        padding: 8px;
    }
    div.top-nav-bar {
        height: 50px;
        background-color: #eee;
        border-bottom: solid 1px gray;
        display: flex;
        align-items: center;
        padding: 8px 18px 0px 18px;
        flex-shrink: 0;
    }
    button.top-nav-button {
        height: 30px;
        padding: 0 5px;
        vertical-align: middle;
    }
    .top-nav-button.selected {
        background-color: darkblue;
        color: white;
    }


    @media (max-width: 768px) {
        /* mobile */
        .hide-on-mobile {
            display: none !important;
        }
        div.content-container {
            padding-top: 15px; /* increase from 8px to 15px to add spacing below nav-bar */
        }
    }

    @media (min-width: 768px) {
        /* on desktop, position these divs side-by-side with other content */
        /* (but on mobile these rules don't apply, so they will appear one above another) */
        div.middle-div {
            float: right; 
            position: sticky; 
            top: 0;
        }
        div.right-div {
            float: right; 
            position: sticky; 
            top: 0;
        }
        .hide-on-desktop {
            display: none !important;
        }
    }
</style>

<template>
    <div class="app-container">
    <div class="top-nav-bar hide-on-desktop">
        <button class="top-nav-button"
                @click="changeMobileView(1)" 
                :class="{ 'selected': showWorkout }">Workout</button>
        <button class="top-nav-button"
                @click="changeMobileView(2)" 
                :class="{ 'selected': showPreviousTable }">History</button>
        <button class="top-nav-button"
                @click="changeMobileView(3)" 
                :class="{ 'selected': showCalculator }">Calc</button>
        <button class="top-nav-button" 
                @click="changeMobileView(4)" 
                :class="{ 'selected': showTables }">Tables</button>
        <button class="top-nav-button" 
                @click="changeMobileView(5)" 
                :class="{ 'selected': showSettings }">⚙️</button>
    </div>

    <div class="content-container" ref="contentContainerRef">
        <div class="right-div"
             style="font-size: smaller; text-align: right">

            <div v-show="showSettings">
                <span>One Rep Max Formula
                    <select v-model="oneRmFormula">
                        <option>Brzycki/Epley</option>
                        <option>Brzycki</option>
                        <option>Brzycki 12+</option>
                        <option>McGlothin</option>
                        <option>Epley</option>
                        <option>Wathan</option>
                        <option>Mayhew et al.</option>
                        <option>O'Conner et al.</option>
                        <option>Lombardi</option>
                    </select>
                    <br />
                </span>
                
                <label>
                    <input type="checkbox" v-model="globalState.includeRirInEst1RM" />
                    Include RIR
                </label>
                <br /><br />
                
                <div>
                    <label>
                        <input type="checkbox" v-model="showVolume" /> Show volume
                    </label>
                </div>
            
                <br />

                <!-- <div style="float: left">
                    <guide-info-table :week-number="weekNumber"
                                      :current-exercise-name="currentExercise.name" 
                                      :presets="presets"
                                      :workout-preset="lastUsedPreset" />
                </div> -->

                Block start date<br />
                <input type="text" style="width: 80px" v-model="blockStartDate" 
                        placeholder="YYYY-MM-DD" />

                <br /><br />

                <div style="display: inline-block; text-align: left">
                    Workout date<br />
                    <input type="text" style="width: 80px" v-model="workoutDate" />
                </div>

                <br /><br />

                Week number<br />
                <template v-if="wk.weekNumber != null">
                    <b>W{{ wk.weekNumber }}</b><span style="color: silver">.D{{ wk.dayNumber }}</span>
                </template>
                <template v-else>
                    Invalid date
                </template>
                <br /><br />
            </div><!-- /showSettings -->
            
            
            <div v-if="currentExercise?.guideType?.includes('RIR')"
                 class="hide-on-mobile" style="text-align: right"
                 :style="{ 'margin-bottom': showRirSchedule ? '-10px' : '10px' }">
                <label>
                    <input type="checkbox" v-model="showRirSchedule" />
                    Show RIR schedule
                </label>
            </div>

            <div v-if="showRirSchedule && currentExercise" style="clear: both">
                <rir-schedule-table :guide-name="currentExercise.guideType"
                                    :current-week="wk.weekNumber"
                                    :block-start-date="blockStartDate" />
                <br />
            </div>

            <div class="hide-on-mobile" style="text-align: right">
                <label>
                    <input type="checkbox" v-model="showTables" />
                    Show tables
                </label>
            </div>

            <div v-show="showTables">
                <div style="float: left">{{ currentExercise.name }}</div>
                <div style="clear: both"></div>

                <week-table v-if="currentExercise.name"
                            :recent-workouts="recentWorkouts"
                            :current-exercise-name="currentExercise.name"
                            :one-rm-formula="oneRmFormula"
                            @show-tooltip="showTooltip"
                            @hide-tooltip="hideTooltip" />
                <br />
                <week-table-2 :recent-workouts="recentWorkouts"
                              :current-workout="exercises"
                              :workout-date="workoutDate" />
            </div><!-- /showTables -->            
        </div>

        <div class="middle-div">

            <button v-if="!showWorkout || !showSettings"
                    class="hide-on-mobile"
                    @click="resetView"
            >Reset view</button>

            <div class="hide-on-mobile"
                 style="font-size: smaller; text-align: right">
                <label>
                    <input type="checkbox" v-model="showPreviousTable" />
                    Show previous
                </label>
                <label>
                    <input type="checkbox" v-model="showCalculator" />
                    Show calculators
                </label>
            </div>

            <div v-show="showCalculator">             
                <br />
                <rm-calc-2d :one-rm-formula="oneRmFormula"
                            :guide-type="currentExercise.guideType"
                            :current-exercise-name="currentExercise.name"
                ></rm-calc-2d>

                <br />
                <lbs-to-kg :current-exercise-name="currentExercise.name"
                ></lbs-to-kg>
                
                <br />
                <rm-table :one-rm-formula="oneRmFormula"
                          :guide-type="currentExercise.guideType"
                ></rm-table>

                <div class="hide-on-mobile"
                    style="font-size: smaller; text-align: left; margin: 10px 0">
                    <label>
                        <input type="checkbox" v-model="showCalculator2" />
                        Show second calculator
                    </label>
                </div>

                <rm-table v-show="showCalculator2"
                          :one-rm-formula="oneRmFormula"
                          :ref1-r-m="currentExercise.ref1RM"
                          :guide-type="currentExercise.guideType"
                          v-model="globalState.calc1RM"
                ></rm-table>
            </div>

            <prev-table v-show="showPreviousTable"
                        :recent-workouts="recentWorkouts"
                        :current-exercise-name="currentExercise.name" 
                        @show-tooltip="showTooltip"
                        @hide-tooltip="hideTooltip" />
                        
            <!-- <relative-intensity :one-rm-formula="oneRmFormula"
                                :current-exercise-name="currentExercise.name"
            ></relative-intensity> -->

            <!-- <br />
            <rm-calc :one-rm-formula="oneRmFormula"
                     :guide-type="currentExercise.guideType"
            ></rm-calc>-->
        </div>

        <div v-show="showWorkout">
            <!-- <div style="display: inline-block; min-width: 298px">
                <button v-for="(exercise, idx) in exercises"
                        @click="gotoPage(idx)"
                        class="pagebtn"
                        :class="{ activeBtn: curPageIdx == idx }">
                    {{ exercise.number }}
                </button>
                <button @click="addExercise">+</button>
            </div> -->

            <button style="padding: 8.8px 3px 9.5px 3px; margin-right: 5px"
                    @click="copyWorkoutToClipboard"
                    :disabled="totalScore == 0"
            >📋Copy</button>
            
            <button class="pagebtn"
                    @click="clear"
                    style="padding: 2px; vertical-align: top; height: 40px"
            >{{ totalScore > 0 ? "💾 Save + " : "❌" }}Clear</button>

            <!-- Note: sometimes the <select> closes immediately after opening.
                 To reproduce:
                   1. Scroll the page to the top (using the scroll wheel)
                   2. Immediately open the <select>
                   3. It will appear briefly then disappear
                 The reason for this seems to be because the mouse
                 continues to send scroll events for a short
                 while longer than it should, and when the
                 <select> receives a "scroll" event it closes. 
                 (I tested this by creating a blank HTML page containing
                 nothing but a <select> element and lots of <br>'s,
                 which confirmed the problem wasn't caused by this app.
                 The problem also occured on a different computer
                 with a different app) -->
            <select style="height: 40.5px"
                    @change="startNewWorkout"
                    :disabled="presets.length == 0">
                <option style="display: none">📄New...</option>
                <option v-for="preset in presets">
                    {{ preset.name }}
                </option>
            </select>

            <br />

            <!-- <select style="height: 40.5px"
                    @change="clearAndNew">
                <option style="display: none">Clear</option>
                <option>Blank</option>
                <option v-for="preset in presets">
                    {{ preset.name }}
                </option>
            </select> -->
            
            <datalist id="exercise-names">
                <option v-for="exerciseName in exerciseNamesAutocomplete"
                        :value="exerciseName"></option>
            </datalist>


            <!-- Warm up (stored in 1st exercise `comments` field)-->
            <div v-if="exercises.length > 0"
                style="display: inline-block; border-top: solid 2px #eee; border-bottom: solid 2px #eee; padding: 20px 0; margin-top: 20px">
                Warm up: 
                <textarea style="width: 272px; height: 50px; vertical-align: top; resize: none"
                        v-model="exercises[0].warmUp"
                        onfocus="this.placeholder = ['Zone 1 = 88-105 bpm', 'Zone 2 = 105-123 bpm', 'Start in Z1 then work up to Z2.'].join('\n')"
                        onblur="this.placeholder = ''"
                ></textarea>
            </div>

            <div v-for="(exercise, exIdx) in exercises" >
                <div class="exdiv"
                    ><!-- v-show="exIdx == curPageIdx"  -->
                    <exercise-container :exercise
                                        :recent-workouts
                                        :show-volume
                                        :guides
                                        :one-rm-formula="oneRmFormula"
                                        :week-number="wk.weekNumber"
                                        :exercise-is-selected="exIdx == curPageIdx"
                                        @select-exercise="gotoPage(exIdx)"
                                        :get-next-exercise-number
                                        :exercise-names-autocomplete
                    ></exercise-container>
                </div>
            </div><!-- /foreach exercise -->

            <button @click="addExercise">+</button>
        </div><!-- /showWorkout -->
        
        <br />
    
        <!-- vvv Possible todo: Make this visible on mobile
                 by replacing `class="hide-on-mobile"` with `v-show="showPreviousTable"`
                 (but would need to reduce the table width first) -->
        <recent-workouts-panel class="hide-on-mobile"
                               :show-volume="showVolume"
                               :one-rm-formula="oneRmFormula"
                               :recent-workouts="recentWorkouts"
                               :current-exercise-name="currentExercise.name"
                               :current-exercise1-r-m="currentExercise.ref1RM"
                               :current-exercise-guide="currentExercise.guideType"
                               :guides="guides"
                               @show-tooltip="showTooltip"
                               @hide-tooltip="hideTooltip"
                               ref="recentWorkoutsPanel">
        </recent-workouts-panel>


        <br /><br />
        <div v-show="showSettings">
            <dropbox-sync ref="dropbox"
                          filename="json/workouts.json"
                          :data-to-sync="recentWorkouts"
                          @sync-complete="dropboxSyncComplete">
            </dropbox-sync>
            <dropbox-loader filename="json/presets.txt"
                            @loaded="presets = parsePresets($event)">
            </dropbox-loader>
        </div><!-- /showSettings -->
        <br /><br />

        <tool-tip 
            :recent-workouts="recentWorkouts"
            :show-volume="showVolume"
            :one-rm-formula="oneRmFormula"
            :guides="guides"
            ref="tooltip"
        ></tool-tip>

    </div>
    </div>
</template>

<script lang="ts">
import { _newWorkout, _newSet, _volumeForSet, _newExercise, _generateExerciseText, _generateWorkoutText, _getWeekNumber } from './supportFunctions';
import { _getGuides } from './guide';
import { _applyPreset, _parsePresets } from './presets';
import RecentWorkoutsPanel from './recent-workouts-panel.vue';
import RmTable from './rm-table.vue';
import WeekTable from './week-table.vue';
import NumberInput from './number-input.vue';
import { Exercise, RecentWorkout, Guide, GuideWeek, Preset } from './types/app';
import { defineComponent, PropType, nextTick } from "vue";
import * as moment from "moment";
import DropboxSync from './dropbox-sync.vue';
import ExerciseContainer from './exercise-container.vue';
import ToolTip from "./tool-tip.vue";
import { globalState } from "./globalState";

export default defineComponent({
    components: {
        RecentWorkoutsPanel,
        RmTable,
        DropboxSync,
        WeekTable,
        NumberInput,
        ExerciseContainer,
    },
    data: function () {

        var exercises = _newWorkout();
        if (localStorage["currentWorkout"]) {
            exercises = JSON.parse(localStorage["currentWorkout"]);
        }

        var recentWorkouts = [] as RecentWorkout[];
        if (localStorage["recentWorkouts"]) {
            recentWorkouts = JSON.parse(localStorage["recentWorkouts"]);
        }

        // exerciseNamesAutocomplete
        const uniqueNames = new Set();
        const limit = Math.min(100, recentWorkouts.length); // 100 = about 5 weeks
        for (let i = 0; i < limit; i++) {
            uniqueNames.add(recentWorkouts[i].name);
        }
        const exerciseNamesAutocomplete = Array.from(uniqueNames).sort();

        const isDesktop = window.matchMedia('(min-width: 768px)').matches;

        return {
            curPageIdx: 0,
            exercises: exercises,
            recentWorkouts: recentWorkouts,

            showVolume: false,
            oneRmFormula: 'Brzycki/Epley',

            showWorkout: true,
            showPreviousTable: isDesktop,
            showCalculator: false,
            showCalculator2: false,
            showTables: isDesktop,
            showRirSchedule: false,
            showSettings: isDesktop,
            savedScrollPosition: 0, // used when switching to the "workout" tab on mobile

            blockStartDate: "", // will be updated by dropboxSyncComplete()
            workoutDate: moment().format("YYYY-MM-DD"), // will be updated by startNewWorkout()
            // ^^^ POSSIBLE FUTURE TODO: save workoutDate to localStorage 

            guides: _getGuides(),
            presets: [] as Preset[], // will be loaded by <dropbox-loader>
            lastUsedPreset: sessionStorage.getItem("lastUsedPreset") || "",
            
            exerciseNamesAutocomplete: exerciseNamesAutocomplete,
            globalState: globalState
        }
    },
    mounted: function () { 
        this.saveCurrentWorkoutToLocalStorage();
        this.syncWithDropbox();
    },
    methods: {
        syncWithDropbox: function () { 
            var dropbox = this.$refs.dropbox as InstanceType<typeof DropboxSync>;
            dropbox.syncWithDropbox(); // note this is an async function (so will return immediately)
        },
        dropboxSyncComplete: function (dropboxData: RecentWorkout[]) {
            this.recentWorkouts = dropboxData; // update local data with dropbox data
            localStorage["recentWorkouts"] = JSON.stringify(dropboxData); // save to local storage
            if (this.recentWorkouts.length > 0) {
                this.blockStartDate = this.recentWorkouts[0].blockStart;
            }
        },

        gotoPage: function (idx: number) {
            this.curPageIdx = idx;
        },
        clear: function () {
            let warning = moment().isSame(this.workoutDate, 'day')
                ? "" : "* * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * *\nWARNING: WORKOUT DATE IS NOT TODAY'S DATE\n* * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * *\n";
            const clearForm = () => {
                // helper function: "clear" actions common to both conditions below
                this.curPageIdx = 0;
                this.exercises = _newWorkout();
                globalState.calc1RM = 0;
                globalState.calcWeight = 0;
                let recentWorkoutsPanel = this.$refs.recentWorkoutsPanel as InstanceType<typeof RecentWorkoutsPanel>;
                recentWorkoutsPanel.filterType = "nofilter";
                this.lastUsedPreset = "";
            }
            if (this.totalScore == 0) {
                // nothing to save, so just clear the form
                clearForm();
            }
            else if (confirm(warning + "Save current workout and clear form?")) {
                // save current workout and clear form
                this.saveCurrentWorkoutToHistory();
                clearForm();
                this.syncWithDropbox();
            }
        },
        // clearAndNew: function (event: any) {
        //     if (confirm("Are you sure you want to clear the whole form?")) {
        //         this.saveCurrentWorkoutToHistory();

        //         var presetName = event.target.value;
        //         if (presetName == "Blank") {
        //             this.exercises = _newWorkout();
        //         } else {
        //             var preset = this.presets.find(z => z.name == presetName);
        //             this.exercises = _applyPreset(preset, this.weekNumber);
        //         }
        //         this.curPageIdx = 0;
        //         this.syncWithDropbox();
        //     }
        //     event.target.value = "Clear"; // reset selection
        // },
        startNewWorkout: function (event: any) {
            if (this.totalScore > 0) {
                alert("Please clear the current workout before starting a new one.");
            } else {
                this.workoutDate = moment().format("YYYY-MM-DD"); // update workout date
                let presetName = event.target.value;
                let preset = this.presets.find(z => z.name == presetName);
                this.exercises = _applyPreset(preset, this.wk.weekNumber, this.guides, this.recentWorkouts);
                this.curPageIdx = 0;
                this.lastUsedPreset = presetName; // save to sessionStorage
            }
            event.target.selectedIndex = 0; // select the first option in the list ("New")
        },

        addExercise: function () {
            var exerciseNumber = prompt("Enter exercise number", this.getNextExerciseNumber());
            if (exerciseNumber != null) {
                this.exercises.push(_newExercise(exerciseNumber));
                this.curPageIdx = this.exercises.length - 1;
            }
        },
        
        saveCurrentWorkoutToLocalStorage: function () {
            localStorage["currentWorkout"] = JSON.stringify(this.exercises); // save to local storage
        },

        copyWorkoutToClipboard: function () {
            var text = _generateWorkoutText(this.exercises);
            navigator.clipboard.writeText(text).then(function () {
                //alert("success");
            }, function () {
                alert("failed to copy");
            });
        },

        saveCurrentWorkoutToHistory: function () {
            var idSeed = Math.round(new Date().getTime() / 1000); // no. seconds since Jan 1, 1970
            var self = this;
            this.exercises.forEach(function (exercise) {
                var setsWithScore = exercise.sets.filter(function (set) { return _volumeForSet(set) > 0 });
                if (setsWithScore.length > 0) {
                    // Add exercise to this.recentWorkouts
                    self.recentWorkouts.unshift({
                        id: idSeed++,
                        date: self.workoutDate,
                        blockStart: self.blockStartDate,
                        //weekNumber: self.weekNumber, // removed Oct'25
                        name: exercise.name,
                        number: exercise.number,
                        sets: setsWithScore,
                        guideType: exercise.guideType,
                        ref1RM: exercise.ref1RM,
                        comments: exercise.comments,
                        goal: exercise.goal,
                        next: exercise.next, // goal for next time (orginally stored in comments, moved to its own field 22/06/25)
                        etag: exercise.etag,
                        warmUp: exercise.warmUp // applies to first exercise of workout only
                    });
                }
            });
            localStorage["recentWorkouts"] = JSON.stringify(this.recentWorkouts); // save to local storage
        },

        showTooltip: function(recentWorkoutIdx: number, e: MouseEvent) {
            let tooltip = this.$refs.tooltip as InstanceType<typeof ToolTip>;
            tooltip.show(recentWorkoutIdx, e);
        },
        hideTooltip: function() {
            let tooltip = this.$refs.tooltip as InstanceType<typeof ToolTip>;
            tooltip.hide();
        },
        parsePresets: _parsePresets,
        changeMobileView: function(tab: number) {
            // used on mobile to show one part of the UI at a time
            // (instead of them all being visible at once, as on desktop)

            // 1. Get a reference to the content panel (the area of the page which scrolls)
            const scrollPanel = this.$refs.contentContainerRef as HTMLElement;

            // 2. Save current scroll position from the PANEL (not the window)
            if (this.showWorkout && tab != 1 && scrollPanel) {
                // switching away from "Workout" to another tab - save scroll position
                this.savedScrollPosition = scrollPanel.scrollTop;
            }

            // 3. Switch to different tab
            this.showWorkout = tab == 1;
            this.showPreviousTable = tab == 2;
            this.showCalculator = tab == 3;
            this.showTables = tab == 4;
            this.showRirSchedule = tab == 5;
            this.showSettings = tab == 5;

            // 4. Update scroll position of the PANEL after Vue updates the DOM
            nextTick(() => { 
                if (scrollPanel) {
                    if (tab == 1) {
                        // switching back to "Workout" from another tab - restore scroll position
                        scrollPanel.scrollTop = this.savedScrollPosition;
                    } else {
                        // switching to any other tab - scroll to top
                        scrollPanel.scrollTop = 0;
                    }
                }
            });
        },
        resetView: function () {
            this.showWorkout = true;
            this.showCalculator = false;
            this.showPreviousTable = true;
            this.showTables = true;
            this.showSettings = true;
        },

        getNextExerciseNumber: function() {
            // For Auto-number feature (see <exercise-container>)
            let max = 0;
            for (const exercise of this.exercises) {
                const n = parseInt(exercise.number, 10);
                if (!Number.isNaN(n)) {
                    max = Math.max(max, n);
                }
            }
            return String(max + 1);
        }
    },
    computed: {
        currentExercise: function() {
            return this.exercises[this.curPageIdx];
        },
        //currentExerciseGuide: function (): Guide {
        //    let found = this.guides.find(g => g.name == this.currentExercise.guideType);
        //    return found || this.guides[0]; // fallback to default (empty) guide if not found
        //},


        wk: function () {
            // Returns { weekNumber, dayNumber }
            return _getWeekNumber(this.blockStartDate, this.workoutDate);
        },

        totalScore: function () { // used by `startNewWorkout` and `clear`
            let totalScore = 0;
            this.exercises.forEach(exercise => {
                exercise.sets.forEach(set => {
                    totalScore += _volumeForSet(set);
                });
            });
            return totalScore;
        },
        
    },
    watch: {
        exercises: {
            handler: function () { 
                // save current workout to localStorage
                this.saveCurrentWorkoutToLocalStorage(); 
            },
            deep: true
        },
        lastUsedPreset: function (newValue) {
            // save the last-used preset into sessionStorage,
            // so that it's persisted between page reloads
            // (this is used by <guide-info-table>)
            sessionStorage.setItem("lastUsedPreset", newValue);
        }
    }
});
</script>