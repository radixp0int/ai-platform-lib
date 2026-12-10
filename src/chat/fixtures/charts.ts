// Charts as an assistant writes them. A ```chart fence of JSON is drawn by the
// library's own charts: a heatmap, bars (one series, up to three stacked, a
// line over them, or on their side), lines (up to three), areas (one, or up
// to three stacked), a pie or donut, and a scatter plot. All but the pie name
// their axes with `x` and `y` titles. A ```mermaid
// xychart still draws too, as a plain picture. Shared by the ChartBlock,
// MermaidBlock and Heatmap stories, the Chat/Charts gallery and the canned
// chart turns, so they all show the same data.

import type { HeatmapSpec } from '../../components/chart-block'

/** One series of bars: `values`, named after the title. */
export const barChartSource = `{
  "type": "column",
  "title": "Tickets closed per week",
  "x": { "title": "Week" },
  "y": { "title": "Tickets closed" },
  "labels": ["W1", "W2", "W3", "W4", "W5", "W6"],
  "values": [92, 108, 87, 131, 120, 146],
  "unit": "tickets"
}`

/** The same weeks split by channel: each bar's series stack to its total. */
export const stackedBarChartSource = `{
  "type": "column",
  "title": "Tickets closed per week, by channel",
  "x": { "title": "Week" },
  "y": { "title": "Tickets closed" },
  "labels": ["W1", "W2", "W3", "W4", "W5", "W6"],
  "series": [
    { "name": "Email", "values": [48, 55, 41, 63, 57, 66] },
    { "name": "Chat", "values": [30, 36, 31, 46, 43, 54] },
    { "name": "Phone", "values": [14, 17, 15, 22, 20, 26] }
  ],
  "unit": "tickets"
}`

/** Bars, and a line over them on the same axis: the three-week average. */
export const barAndLineChartSource = `{
  "type": "column",
  "title": "Documents ingested, with the three-week average",
  "x": { "title": "Week" },
  "y": { "title": "Documents" },
  "labels": ["W1", "W2", "W3", "W4", "W5", "W6", "W7", "W8"],
  "name": "Documents",
  "values": [210, 340, 290, 410, 260, 380, 450, 300],
  "line": { "name": "Three-week average", "values": [210, 275, 280, 347, 320, 350, 363, 377] },
  "unit": "documents"
}`

/** Bars on their side: a ranking, each value written beside its bar. */
export const horizontalBarChartSource = `{
  "type": "column",
  "horizontal": true,
  "title": "Answers by source type",
  "labels": ["Policies", "Runbooks", "Contracts", "FAQs", "Tickets"],
  "values": [342, 261, 188, 120, 64],
  "unit": "answers"
}`

/** Two lines on one axis, told apart by their dash, and a target in green. */
export const lineChartSource = `{
  "type": "line",
  "title": "Time to first reply",
  "x": { "title": "Month" },
  "y": { "title": "Hours" },
  "labels": ["Jan", "Feb", "Mar", "Apr", "May", "Jun"],
  "series": [
    { "name": "Median", "values": [5.2, 4.6, 4.1, 3.4, 3.1, 2.6] },
    { "name": "Slowest tenth", "values": [11.8, 10.9, 9.6, 7.2, 6.8, 5.9] },
    { "name": "Target", "values": [4, 4, 4, 4, 4, 4], "color": "green" }
  ],
  "unit": "hours"
}`

/** One whole in parts: the largest first, each with its share in the key. */
export const pieChartSource = `{
  "type": "pie",
  "title": "Tickets by channel this month",
  "labels": ["Email", "Chat", "Phone", "Portal"],
  "values": [412, 318, 164, 96],
  "unit": "tickets"
}`

/** A ring with the total in the middle; past six parts, the smallest fold into Other. */
export const donutChartSource = `{
  "type": "donut",
  "title": "Answers by source",
  "labels": ["Policies", "Runbooks", "Contracts", "FAQs", "Tickets", "Wiki", "Slides", "Email"],
  "values": [342, 261, 188, 120, 64, 31, 12, 4],
  "unit": "answers"
}`

/** One series, shaded under its line. */
export const areaChartSource = `{
  "type": "area",
  "title": "Questions answered per day",
  "x": { "title": "Day" },
  "y": { "title": "Questions" },
  "labels": ["Dec 1", "Dec 2", "Dec 3", "Dec 4", "Dec 5", "Dec 6", "Dec 7"],
  "values": [162, 188, 201, 174, 190, 96, 84],
  "unit": "questions"
}`

/** The same days split by channel: the bands stack to the day's total. */
export const stackedAreaChartSource = `{
  "type": "area",
  "title": "Questions answered per day, by channel",
  "x": { "title": "Day" },
  "y": { "title": "Questions" },
  "labels": ["Dec 1", "Dec 2", "Dec 3", "Dec 4", "Dec 5", "Dec 6", "Dec 7"],
  "series": [
    { "name": "Chat", "values": [92, 104, 110, 98, 101, 52, 47] },
    { "name": "Email", "values": [46, 52, 57, 49, 56, 30, 26] },
    { "name": "Phone", "values": [24, 32, 34, 27, 33, 14, 11] }
  ],
  "unit": "questions"
}`

/** Two measures of the same teams: a point a team, named in its tooltip. */
export const scatterChartSource = `{
  "type": "scatter",
  "title": "Satisfaction against time to first reply, by team",
  "x": { "title": "First reply (hours)", "unit": "h" },
  "y": { "title": "Satisfaction", "unit": "%" },
  "points": [
    { "label": "Billing", "x": 1.2, "y": 94 },
    { "label": "Claims", "x": 3.8, "y": 81 },
    { "label": "Onboarding", "x": 2.1, "y": 90 },
    { "label": "Payments", "x": 5.6, "y": 72 },
    { "label": "Policies", "x": 0.8, "y": 96 },
    { "label": "Renewals", "x": 4.4, "y": 78 },
    { "label": "Support", "x": 2.9, "y": 86 },
    { "label": "Underwriting", "x": 6.7, "y": 69 }
  ]
}`

/** Three series of points, each its own colour and shape. */
export const groupedScatterChartSource = `{
  "type": "scatter",
  "title": "Answer quality against length, by model size",
  "x": { "title": "Answer length (words)", "unit": "words" },
  "y": { "title": "Graded quality", "unit": "%" },
  "series": [
    { "name": "Large", "points": [{ "x": 420, "y": 92 }, { "x": 610, "y": 95 }, { "x": 380, "y": 90 }, { "x": 720, "y": 94 }, { "x": 530, "y": 93 }] },
    { "name": "Medium", "points": [{ "x": 300, "y": 86 }, { "x": 450, "y": 88 }, { "x": 260, "y": 83 }, { "x": 510, "y": 87 }, { "x": 350, "y": 85 }] },
    { "name": "Small", "points": [{ "x": 180, "y": 74 }, { "x": 240, "y": 79 }, { "x": 150, "y": 71 }, { "x": 290, "y": 77 }, { "x": 210, "y": 76 }] }
  ]
}`

/** A share, on an axis narrowed by `domain` so a few points' change shows. */
export const percentLineChartSource = `{
  "type": "line",
  "title": "Answers that passed review",
  "x": { "title": "Week" },
  "y": { "title": "Pass rate" },
  "labels": ["W1", "W2", "W3", "W4", "W5", "W6", "W7", "W8"],
  "values": [86.5, 88.1, 87.4, 90.2, 91.8, 91.1, 93.4, 94.0],
  "unit": "%",
  "domain": [80, 100]
}`

export const mermaidBarChartSource = `xychart-beta
  title "Tickets closed per week"
  x-axis [W1, W2, W3, W4, W5, W6]
  y-axis "Tickets" 0 --> 160
  bar [92, 108, 87, 131, 120, 146]`

export const mermaidLineChartSource = `xychart-beta
  title "Median first reply"
  x-axis [Jan, Feb, Mar, Apr, May, Jun]
  y-axis "Hours" 0 --> 6
  line [5.2, 4.6, 4.1, 3.4, 3.1, 2.6]`

export const mermaidBarAndLineChartSource = `xychart-beta
  title "Documents ingested, with the three-week average"
  x-axis [W1, W2, W3, W4, W5, W6, W7, W8]
  y-axis "Documents" 0 --> 500
  bar [210, 340, 290, 410, 260, 380, 450, 300]
  line [210, 275, 280, 347, 320, 350, 363, 377]`

export const mermaidHorizontalBarChartSource = `xychart-beta horizontal
  title "Answers by source type"
  x-axis [Policies, Runbooks, Contracts, FAQs, Tickets]
  y-axis "Answers" 0 --> 400
  bar [342, 261, 188, 120, 64]`

/** A kind Mermaid knows but beautiful-mermaid can't draw: shown as source. */
export const mermaidPieChartSource = `pie title Tickets by channel
  "Email" : 46
  "Chat" : 31
  "Phone" : 23`

/** A ```chart fence's body: one row of values a line, the way a model writes it. */
export const heatmapChartSource = `{
  "type": "heatmap",
  "title": "Tickets opened by weekday and hour",
  "x": { "title": "Hour of day" },
  "y": { "title": "Weekday" },
  "rows": ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
  "columns": ["00:00", "02:00", "04:00", "06:00", "08:00", "10:00", "12:00", "14:00", "16:00", "18:00", "20:00", "22:00"],
  "values": [
    [2, 1, 1, 3, 16, 34, 28, 28, 18, 10, 5, 3],
    [2, 1, 1, 3, 15, 37, 30, 24, 22, 8, 6, 3],
    [2, 1, 1, 3, 13, 32, 29, 23, 18, 8, 4, 3],
    [2, 1, 1, 3, 13, 28, 29, 24, 16, 9, 5, 3],
    [2, 1, 1, 2, 11, 27, 20, 19, 12, 8, 4, 2],
    [1, 0, 0, 1, 4, 8, 8, 7, 4, 2, 1, 1],
    [0, 0, 0, 1, 3, 7, 5, 5, 3, 2, 1, 1]
  ],
  "unit": "tickets"
}`

/** The same heatmap, as data. */
export const ticketHeatmap = JSON.parse(heatmapChartSource) as HeatmapSpec

/** Every hour of the week: more columns than fit a label each. */
export const hourlyTickets = {
  rows: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
  columns: Array.from({ length: 24 }, (_, h) => String(h).padStart(2, '0')),
  values: [
    [1, 1, 0, 0, 1, 2, 7, 15, 28, 38, 33, 30, 26, 32, 30, 20, 16, 11, 7, 6, 5, 3, 2, 1],
    [1, 1, 0, 0, 1, 2, 7, 11, 26, 34, 36, 31, 24, 25, 21, 21, 14, 9, 7, 5, 4, 3, 2, 1],
    [1, 1, 0, 0, 1, 2, 6, 11, 21, 27, 34, 31, 24, 25, 20, 17, 14, 9, 8, 4, 3, 3, 2, 1],
    [1, 1, 0, 0, 1, 2, 5, 11, 19, 31, 30, 28, 22, 22, 24, 21, 16, 10, 7, 5, 3, 3, 2, 1],
    [1, 1, 0, 0, 1, 2, 5, 11, 20, 23, 23, 20, 17, 18, 19, 17, 13, 8, 6, 4, 3, 3, 2, 1],
    [0, 0, 0, 0, 0, 1, 2, 3, 5, 9, 8, 6, 5, 6, 6, 5, 3, 3, 2, 1, 1, 1, 0, 0],
    [0, 0, 0, 0, 0, 0, 1, 2, 4, 6, 6, 6, 4, 5, 4, 4, 3, 2, 1, 1, 1, 1, 0, 0],
  ],
}

/** A share out of 100, with two suites a prompt version never ran. */
export const evalPassRates = {
  rows: ['Prompt v1', 'Prompt v2', 'Prompt v3'],
  columns: ['Refunds', 'Policies', 'Escalations', 'Tone', 'Citations'],
  values: [
    [71, 78, 64, 88, 59],
    [84, 86, 77, 91, null],
    [93, 95, 89, 94, null],
  ],
}
