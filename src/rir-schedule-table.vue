<style>
.rir-schedule-table {
    text-align: left;
}
.rir-schedule-heading {
    font-weight: 600;
    margin-bottom: 4px;
    font-size: 115%;
}
.rir-schedule-table table {
    border-collapse: collapse;
    width: 100%;
}
.rir-schedule-table th,
.rir-schedule-table td {
    border-bottom: 1px solid #e5e5e5;
    padding: 2px 6px;
}
.rir-schedule-table tr.current-week {
    background-color: #e8f4fd;
    font-weight: 600;
}
.rir-schedule-table tr.deload-week:not(.current-week) {
    color: #666;
    font-style: italic;
}
.you-are-here {
    color: #1976d2;
    margin-left: 2px;
}
</style>


<template>
    <div v-if="rows.length" class="rir-schedule-table">
        <div class="rir-schedule-heading">{{ guideHeading }}</div>
        <table>
            <thead>
                <tr>
                    <th>Wk</th>
                    <th v-if="hasDates">Start</th>
                    <th>RIR</th>
                </tr>
            </thead>
            <tbody>
                <tr v-for="row in rows"
                    :key="row.weekNumber"
                    :class="{
                        'current-week': row.isCurrent,
                        'deload-week': row.isDeload
                    }">
                    <td>
                        W{{ row.weekNumber }}
                        <span v-if="row.isCurrent" class="you-are-here" title="Current week">●</span>
                    </td>
                    <td v-if="hasDates">{{ row.weekStartDate }}</td>
                    <td>{{ row.targetRir }}</td>
                </tr>
            </tbody>
        </table>
    </div>
</template>

<script lang="ts">
import { defineComponent, computed } from "vue";
import { _getRirSchedule } from "./guide";

export default defineComponent({
    props: {
        guideName: { type: String, default: "" },
        currentWeek: { type: Number, default: null },
        blockStartDate: { type: String, default: "" }
    },
    setup(props) {
        const guideHeading = computed(() => {
            if (props.guideName == null) return "";
            const guideWords = props.guideName.split(" ");
            if (guideWords.includes("RIR")) {
                // remove rep range, e.g. "RIR 8-15 B" -> "RIR B"
                if (guideWords.includes("A")) return "RIR A";
                if (guideWords.includes("B")) return "RIR B";
                if (guideWords.includes("C")) return "RIR C";
            }
            return props.guideName; // unrecognised guide format, return unchanged
        });

        const rows = computed(() => {
            if (!props.guideName || !props.guideName.toUpperCase().startsWith("RIR ")) {
                return [];
            }
            return _getRirSchedule(
                props.guideName,
                props.currentWeek ?? 1,
                props.blockStartDate
            );
        });

        const hasDates = computed(() => rows.value.some(r => Boolean(r.weekStartDate)));

        return { guideHeading, rows, hasDates };
    }
});
</script>

