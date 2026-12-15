<style>
    .weekreps {
        background-color: #eee; /* so the background of the "set" column matches div.leftline.weekreps0 (defined in workout-calc) */
    }
    .weekreps1,
    .weekreps2,
    .weekreps3,
    .weekreps4,
    .weekreps5 {
        background-color: crimson;
        color: white;
    }
    .weekreps6,
    .weekreps7,
    .weekreps8 {
        background-color: purple;
        color: white;
    }
    .weekreps9,
    .weekreps10,
    .weekreps11 {
        background-color: orange;
        color: white;
    }
    .weekreps12,
    .weekreps13,
    .weekreps14 {
        background-color: #fff1ab
    }
    .weekreps15,
    .weekreps16,
    .weekreps17,
    .weekreps18,
    .weekreps19,
    .weekreps20 {
        background-color: #d5efda; /* #e0d694; */
    }





    .weekreps1-faded,
    .weekreps2-faded,
    .weekreps3-faded,
    .weekreps4-faded,
    .weekreps5-faded {
        background-color: rgba(220, 20, 60, 0.5); /* crimson, 50% opacity */
        color: white;
    }
    .weekreps6-faded,
    .weekreps7-faded,
    .weekreps8-faded {
        background-color: rgba(128, 0, 128, 0.5); /* purple, 50% opacity */
        color: white;
    }
    .weekreps9-faded,
    .weekreps10-faded,
    .weekreps11-faded {
        background-color: rgba(255, 165, 0, 0.5); /* orange, 50% opacity */
        color: white;
    }
    .weekreps12-faded,
    .weekreps13-faded,
    .weekreps14-faded {
        background-color: rgba(255, 241, 171, 0.3); /* #fff1ab, 30% opacity */
    }
    .weekreps15-faded,
    .weekreps16-faded,
    .weekreps17-faded,
    .weekreps18-faded,
    .weekreps19-faded,
    .weekreps20-faded {
        background-color: rgba(213, 239, 218, 0.3); /* #d5efda, 30% opacity */
    }




    .gap6 {
        background-color: crimson;
        color: white;
    }
    .gap5,
    .gap4 {
        background-color: purple;
        color: white;
    }
    .gap3 {
        background-color: orange;
        color: white;
    }
    .gap2 {
        background-color: #fff1ab
    }
    .gap1 {
        background-color: #d5efda;
    }

    .weektable td.deload {
        font-style: italic;
        /* background-image: linear-gradient(135deg, currentColor 0%, currentColor 50%, transparent 50%);
        background-size: 6px 7px;
        background-repeat: no-repeat;
        background-position: top left; */
    }
</style>

<template>
<div>

    <div style="text-align: left">
        <span>🔢</span>
        <label><input type="radio" v-model="valueToDisplay" value="weight" />Weight</label>
        <!-- <label><input type="radio" v-model="valueToDisplay" value="reps"   />Reps</label> -->
        <label><input type="radio" v-model="valueToDisplay" value="rir"    />RIR</label>
        <label><input type="radio" v-model="valueToDisplay" value="volume" />Volume</label>
        <label><input type="radio" v-model="valueToDisplay" value="Avg1RM" />Avg 1RM</label>
        <!-- <label><input type="radio" v-model="valueToDisplay" value="Max1RM" />Max 1RM</label> -->
        <br />

        <span>🎨</span>
        <label><input type="radio" v-model="colourCoding" value=""       />None</label>
        <label><input type="radio" v-model="colourCoding" value="guide"  />Guide</label>
        <label><input type="radio" v-model="colourCoding" value="actual" />Actual reps</label>
        <label><input type="radio" v-model="colourCoding" value="heatmap"/>Value</label>
    </div>

    <table border="1" class="weektable">
        <thead>
            <tr>
                <!-- Table heading -->
                <td></td>
                <td v-for="heading in table.columnHeadings"
                    style="width: 40px">
                    {{ heading }}
                </td>
            </tr>
        </thead>
        <tbody>
            <tr v-for="(row, rowIdx) in table.rows">
                <!-- Table body -->
                <td>{{ rowIdx + 1 }}</td>
                <td v-for="col in row"
                    v-bind:class="[
                        colourCoding == 'actual' ? ('weekreps' + col.reps) : '',
                        colourCoding == 'guide' ? ('weekreps' + col.guideMiddle) : '',
                        col.isDeload ? 'deload' : ''
                    ]"
                    v-bind:style="[
                        { 'opacity': col.singleSetOnly && colourCoding == 'actual' ? '0.5' : null },
                        colourCoding == 'heatmap' ? getHeatmapStyle(col.value) : null 
                    ]"
                    v-on:mousemove="showTooltip(col.idx, $event)" v-on:mouseout="hideTooltip">
                    {{ formatValue(col.value) }}
                </td><!-- v-bind:title="col.headlineString" -->
            </tr>
        </tbody>
    </table>

    <table v-if="colourCoding == 'guide' || colourCoding == 'actual'">
        <tbody>
            <tr>
                <td>KEY:</td>
                <td v-for="number in 15"
                    v-bind:class="'weekreps' + (16 - number)">{{ 16 - number }}</td>
            </tr>
        </tbody>
    </table>

<button @click="maxColumnsToShow++"" :disabled="!moreAvailable">Show more</button>
<button @click="maxColumnsToShow--"" :disabled="maxColumnsToShow <= 6">Show less</button>


</div>
</template>

<script lang="ts">
import { defineComponent, PropType, ref, Ref, computed } from "vue"
import { RecentWorkout, Set, WeekTableCell, WeekTable } from './types/app'
import { _volumeForSet, _calculateMax1RM, _calculateAvg1RM, _getWeekNumber } from "./supportFunctions"
import { _getHeadline } from "./headline";
import * as moment from "moment";

export default defineComponent({
    props: {
        recentWorkouts: Array as PropType<RecentWorkout[]>,
        currentExerciseName: String,
        oneRmFormula: String
    },
    setup: function (props, context) {

        const valueToDisplay = ref("weight");
        const colourCoding = ref("actual");

        function showTooltip(recentWorkoutIdx: number, e: MouseEvent) {
            context.emit("show-tooltip", recentWorkoutIdx, e);
        }
        function hideTooltip() {
            context.emit("hide-tooltip");
        }


        function guideMiddleNumber(guide: string) {
            // e.g. "6-8" --> 7
            //      "12-14" --> 13
            // (used to map guides to `weekreps` styles, for colour-coding)
            if (!guide) return 0;
            const regex = /(\d+)-(\d+)/; // Regular expression to match the pattern of numbers before and after the dash
            const match = guide.match(regex);
            if (match) {
                const guideLowReps = parseInt(match[1]);
                const guideHighReps = parseInt(match[2]);
                return Math.round(guideHighReps - ((guideHighReps - guideLowReps) / 2));
            }
            return 0;
        }

        // MINMAX // let maxValue = 0;
        // MINMAX // let minValue = 999999;
        const sortedDatasetValues = ref([]) as Ref<number[]>;
        // ^^^ This is used for colour-coding values.
        //     The reason for storing all values as opposed to just min/max
        //     is so that outlier values don't distort the colour-coding

        const maxColumnsToShow = ref(6);
        const moreAvailable = ref(false);

        const table = computed(() => {
            // MINMAX // maxValue = 0;
            // MINMAX // minValue = 999999;
            const allValues = [] as number[]; // Local array to collect values during this evaluation
            moreAvailable.value = false;

            function getHeadline(exerciseIdx: number): WeekTableCell {
                let exercise = props.recentWorkouts[exerciseIdx];

                let [headlineReps,repsDisplayString,headlineNumSets,headlineWeight] = _getHeadline(exercise);
                
                let workSets = exercise.sets.filter(z => z.type == "WK");
                let volume = workSets.reduce((acc, set) => acc + _volumeForSet(set), 0);

                return {
                    weight: headlineWeight,
                    reps: headlineReps,
                    headlineString: headlineWeight + " x " + repsDisplayString,
                    singleSetOnly: headlineNumSets == 1,
                    idx: exerciseIdx, // for tooltip
                    guideMiddle: guideMiddleNumber(exercise.guideType),
                    value: valueToDisplay.value == "volume" ? volume
                         : valueToDisplay.value == "weight" ? headlineWeight
                         : valueToDisplay.value == "Avg1RM" ? _calculateAvg1RM(exercise.sets, props.oneRmFormula)
                         : valueToDisplay.value == "Max1RM" ? _calculateMax1RM(exercise.sets, props.oneRmFormula)
                         : valueToDisplay.value == "reps"   ? headlineReps
                         : valueToDisplay.value == "rir"    ? calculateAvgRIR(exercise.sets)
                         : 0,
                    isDeload: exercise.etag == "DL"
                };
            }


            var columnHeadings = [] as string[];
            var tableRows = [] as WeekTableCell[][];

            function merge(rowIdx: number, colIdx: number, exerciseIdx: number) {
                var headline = getHeadline(exerciseIdx);
                if (!tableRows[rowIdx][colIdx]) {
                    // create new cell
                    tableRows[rowIdx][colIdx] = headline;
                } else {
                    // overwrite existing cell if weight is higher
                    if (headline.weight > tableRows[rowIdx][colIdx].weight) {
                        tableRows[rowIdx][colIdx] = headline;
                    }
                    // ~~append to existing cell~~
                    // tableRows[rowIdx][colIdx] = { 
                    //     value: tableRows[rowIdx][colIdx].value + "/" + headline.value,
                    //     tooltip: tableRows[rowIdx][colIdx].tooltip + "/" + headline.tooltip
                    // }
                }
                // MINMAX // // update max value
                // MINMAX // if (headline.value > maxValue) {
                // MINMAX //     maxValue = headline.value;
                // MINMAX // }
                // MINMAX // if (headline.value < minValue) {
                // MINMAX //     minValue = headline.value;
                // MINMAX // }
                // Instead of min/max logic, just collect every valid number:
                if (headline.value !== null && headline.value !== undefined) {
                    allValues.push(headline.value);
                }
            }

            function emptyCell(): WeekTableCell { return { weight: 0, reps: 0, headlineString: "", singleSetOnly: false, idx: -1, guideMiddle: 0, value: null } }

            // idea // var oneYearAgo = moment().add(-1, "years");
            props.recentWorkouts.forEach(function (exercise, exerciseIdx) {
                if (exercise.name == "DELETE") return;
                if (exercise.name != props.currentExerciseName) return;
               // if (exerciseIdx > 1000) return; // stop condition #1: over 1000 exercises scanned

                let { weekNumber } = _getWeekNumber(exercise.blockStart, exercise.date);
                if (weekNumber) {
                    if (columnHeadings.indexOf(exercise.blockStart) == -1) { // column does not exist
                        // idea // if (oneYearAgo.isAfter(exercise.blockStart)) { // stop condition idea: next block is over a year ago
                        // idea //     return;
                        // idea // }
                        if (columnHeadings.length == maxColumnsToShow.value) {
                            moreAvailable.value = true;
                            return; // stop condition #2: don't add more than 6 columns to the table
                        }
                        columnHeadings.push(exercise.blockStart); // add new column
                    }
                    var colIdx = columnHeadings.indexOf(exercise.blockStart);
                    var rowIdx = weekNumber - 1; // e.g. week 1 is [0]

                    while (tableRows.length <= rowIdx)
                        tableRows.push([]); // create rows as necessary
                    while (tableRows[rowIdx].length < colIdx)
                        //tableRows[rowIdx].push({ value: "", tooltip: "" }); // create cells as necessary
                        tableRows[rowIdx].push(emptyCell()); // create cells as necessary

                    // merge() - if more than 1 occurence for the same week
                    //           then show multiple values
                    merge(rowIdx, colIdx, exerciseIdx)
                }
            });

            // Make sure that every row contains the same
            // number of columns (this needs to be done 
            // before reversing, otherwise the numbers
            // won't line up properly)
            tableRows.forEach(function (row) {
                while (row.length < columnHeadings.length) {
                    //row.push({ value: "", tooltip: "" }); // create cells as necessary
                    row.push(emptyCell()); // create cells as necessary
                }
            });
            // Reverse the order of the columns
            // so that the earliest date is on the left
            columnHeadings.reverse();
            for (var i = 0; i < tableRows.length; i++) {
                tableRows[i].reverse();
            }

            // Sort the collected values ascendingly (for colour-coding)
            sortedDatasetValues.value = allValues.sort((a, b) => a - b);

            return {
                columnHeadings: columnHeadings,
                rows: tableRows
            };
        });

        function calculateAvgRIR(sets: Set[]): number {
            let rirs = sets.filter(set => set.type == "WK") // work sets only
                .map(set => set.rir)
                .filter(rir => rir != null);
            if (rirs.length == 0) return null;
            let average = _arrayAverage(rirs);
            return Math.round(average * 10) / 10; // round to 1 d.p.
        }

        // MINMAX // function getHeatmapStyle(value: number) {
        // MINMAX //     if (value == null || maxValue == null) return null;
        // MINMAX //     let divideBy = maxValue - minValue;
        // MINMAX //     if (divideBy == 0) return null; // avoid returning NaN
        // MINMAX //     // 👇Colour:
        // MINMAX //     //let hue = ((value - minValue) * 220) / divideBy;
        // MINMAX //     //return `hsl(${hue},100%,50%)`;
        // MINMAX //     // 👇Greyscale:
        // MINMAX //     // let brightness = ((value - minValue) * 150) / divideBy;
        // MINMAX //     // brightness = 255 - brightness;
        // MINMAX //     // return `rgb(${brightness},${brightness},${brightness})`
        // MINMAX //     // 👇Red:
        // MINMAX //     //let gb = ((value - minValue) * 5.5) / divideBy; // (5.5 because `Math.exp(5.5)` is 244.69, which is just under 255)
        // MINMAX //     //gb = 255 - Math.exp(gb); // scale exponentially and invert
        // MINMAX //     // 👇Red (attempt 2)
        // MINMAX // 
        // MINMAX //     // Scale the input value into a 0–1 range relative to min and max
        // MINMAX //     let normalizedValue = (value - minValue) / divideBy;
        // MINMAX // 
        // MINMAX //     // invert
        // MINMAX //     if (valueToDisplay.value == "reps" || valueToDisplay.value == "rir") {
        // MINMAX //         // for "reps", invert the colour-coding so that *lower* numbers are highlighted
        // MINMAX //         normalizedValue = 1 - normalizedValue;
        // MINMAX //     }
        // MINMAX // 
        // MINMAX //     // Apply a non-linear curve to emphasize higher values
        // MINMAX //     // (`intensity` will still be in the range 0-1)
        // MINMAX //     let intensity = Math.pow(normalizedValue, 2.2);
        // MINMAX //     //                                       ^^^^^^
        // MINMAX //     // The higher this number, the more difference there is between 
        // MINMAX //     // high and low values. 
        // MINMAX // 
        // MINMAX //     // Convert intensity into a green/blue channel value (inverted from 255 for shading)
        // MINMAX //     let gb = 255 - Math.round(intensity * 255);
        // MINMAX // 
        // MINMAX //     return {
        // MINMAX //         'background-color': `rgb(255,${gb},${gb})`,
        // MINMAX //         'color': gb < 150 ? 'white' : 'black'
        // MINMAX //     };
        // MINMAX // }

        function getHeatmapStyle(value: number) {
            const dataset = sortedDatasetValues.value;
            if (value == null || !dataset || dataset.length === 0) return null;

            // Find where this value sits in the dataset
            let firstIndex = dataset.indexOf(value);
            let lastIndex = dataset.lastIndexOf(value);
            
            if (firstIndex === -1) return null;

            // Handle duplicates by averaging their positions
            let rankIndex = (firstIndex + lastIndex) / 2;
            
            // Safety check for single-item tables
            let normalizedValue = dataset.length > 1 ? rankIndex / (dataset.length - 1) : 1;

            // Invert the layout for specific metrics where lower is better
            if (valueToDisplay.value == "reps" || valueToDisplay.value == "rir") {
                normalizedValue = 1 - normalizedValue;
            }

            // Apply a gentle curve to emphasize high-rank steps
            let intensity = Math.pow(normalizedValue, 1.5);

            let gb = 255 - Math.round(intensity * 255);

            return {
                'background-color': `rgb(255,${gb},${gb})`,
                'color': gb < 150 ? 'white' : 'black'
            };
        }

        function formatValue(colValue: number) {
            // format value (e.g. rounding) depending on what is being shown
            return colValue == null ? ""
                : valueToDisplay.value == 'Avg1RM' ? colValue.toFixed(1) /* 1 d.p. */
                : valueToDisplay.value == 'Max1RM' ? colValue.toFixed(1) /* 1 d.p. */
                : valueToDisplay.value == 'volume' ? colValue.toLocaleString() /* thousands separator */
                : colValue;
        }

        return { valueToDisplay, colourCoding, table, getHeatmapStyle,
            showTooltip, hideTooltip, formatValue, 
            maxColumnsToShow, moreAvailable };
    }
});
</script>