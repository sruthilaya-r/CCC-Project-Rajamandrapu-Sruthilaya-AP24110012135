# Job Scheduler — Deadline & Profit Maximizer

## 🌟 Visuals

### Dashboard — Job Scheduler Interface
![Dashboard](./assets/dashboard.png)

### Sample Dataset — Preloaded Jobs
![Sample](./assets/sample.png)

### Final Results — Optimized Job Scheduling
![Results](./assets/results1.png)
![Results](./assets/results2.png)

## 📌 Project Overview

Job Scheduler — Deadline & Profit Maximizer is a full-stack greedy algorithm
visualizer. A C++17 backend exposes a small REST API, runs the classic job
sequencing algorithm, and returns a detailed JSON trace. A vanilla HTML/CSS/JS
frontend lets users add jobs, load a sample dataset, run the scheduler, and
watch slots fill one by one.

The app uses:

- C++17 for the backend and scheduling logic
- cpp-httplib as the local HTTP server
- nlohmann/json for JSON parsing and serialization
- Vanilla JavaScript for state, API calls, animation, and validation
- Pure CSS for the responsive dark-themed GUI

## 🎯 Problem Statement

Given a set of jobs where each job has:

- a unique ID
- a deadline
- a profit

Each job takes exactly one unit of time. A job earns its profit only if it is
completed on or before its deadline. The goal is to choose and order jobs so
that the total profit is maximized.

## 🧠 Greedy Algorithm Explanation

The standard greedy strategy is:

1. Sort all jobs by descending profit.
2. Consider the most profitable remaining job first.
3. Place that job in the latest available slot at or before its deadline.
4. If no valid slot exists, skip the job.
5. Continue until every job has been considered.

### Greedy Choice Property

At each step, the algorithm chooses the highest-profit unscheduled job. Placing
it as late as possible preserves earlier slots for jobs with tighter deadlines.
This local choice is safe because a high-profit job should not be displaced by
a lower-profit job when both can fit into the available schedule.

### Why It Works (Proof Sketch)

Consider an optimal schedule. If the highest-profit job can be scheduled in a
free slot before its deadline, placing it in the latest such slot does not make
the schedule worse. If an optimal schedule places a lower-profit job where this
higher-profit job could go, swapping them keeps all deadlines valid and does
not reduce profit. Repeating this exchange argument for each greedy choice
produces a schedule with optimal profit.

### Time Complexity

The implemented version sorts jobs, then scans slots backward for each job.
With `n` jobs and at most `n` useful slots, the naive complexity is `O(n²)`
after sorting. A Union-Find optimization can find the latest available slot in
near constant time, giving `O(n log n)` overall due to sorting.

### Space Complexity

The algorithm stores the jobs, schedule slots, and trace output, so the space
complexity is `O(n)`.

## 📁 File Structure

```text
JobScheduler/
├── backend/
│   ├── main.cpp
│   ├── scheduler.h
│   ├── scheduler.cpp
│   ├── httplib.h
│   └── json.hpp
├── frontend/
│   ├── index.html
│   ├── style.css
│   └── app.js
├── Makefile
└── README.md
```

- `backend/main.cpp`: Starts the local HTTP server, enables CORS, serves the
  frontend, and defines the REST API routes.
- `backend/scheduler.h`: Declares the `Job`, `TraceStep`, and `JobScheduler`
  types.
- `backend/scheduler.cpp`: Implements job insertion, reset, greedy scheduling,
  trace generation, and JSON serialization.
- `backend/httplib.h`: Single-header cpp-httplib dependency.
- `backend/json.hpp`: Single-header nlohmann/json dependency.
- `frontend/index.html`: Single-page GUI structure.
- `frontend/style.css`: Dark responsive interface, panels, badges, timeline,
  trace log, stats, and toast styling.
- `frontend/app.js`: Frontend state, API calls, validation, rendering, and
  animations.
- `Makefile`: Build, run, clean, and dependency instruction targets.
- `README.md`: Full project documentation.

## ⚙️ Setup & Installation

### Step 1: Download dependencies

```bash
wget https://raw.githubusercontent.com/yhirose/cpp-httplib/master/httplib.h -O backend/httplib.h
wget https://raw.githubusercontent.com/nlohmann/json/develop/single_include/nlohmann/json.hpp -O backend/json.hpp
```

The project already includes these headers when delivered, but the commands
above can be used to refresh them.

### Step 2: Compile

```bash
make
```

This runs:

```bash
g++ -std=c++17 -pthread -o JobScheduler backend/main.cpp backend/scheduler.cpp
```

### Step 3: Run

```bash
make run
```

### Step 4: Open browser

Visit:

```text
http://localhost:8080
```

## 🖥️ GUI Features

### Header

The header shows the project title, a short description, and live counts for
jobs and timeline slots.

### Control Panel

The control panel contains fields for Job ID, Deadline, and Profit. The Add Job
button sends a new job to the C++ backend. Load Sample Dataset inserts the
eight predefined jobs. Run Scheduler executes the greedy algorithm. Reset clears
all jobs and results.

Screenshot description: a dark card on the left contains three stacked inputs
and action buttons with purple, blue, green, and gray states.

### Jobs Table Panel

The jobs table lists every added job with its deadline and profit. Before
scheduling, jobs are marked Pending. After scheduling, scheduled jobs receive a
green badge and skipped jobs receive a red badge.

Screenshot description: a wide table shows Job ID, Deadline, Profit, and Status
columns, with rows highlighting on hover.

### Timeline Visualization Panel

The timeline displays one card per time slot. Assigned slots are green and show
the job ID and profit. Empty slots are gray and marked IDLE. When the scheduler
runs, the cards animate into view with a 400 ms delay between slots.

Screenshot description: horizontal cards labeled Slot 1, Slot 2, Slot 3, and
Slot 4 fill with jobs such as J8, J1, J7, and J6.

### Trace Log Panel

The trace log shows each greedy decision in sorted profit order. Green entries
represent assigned jobs, and yellow entries represent skipped jobs. Entries
appear one by one with a 300 ms delay.

Screenshot description: a scrolling log lists each step with a check or cross,
the job profit and deadline, and the final placement or skip reason.

### Stats Bar

The stats bar animates the total profit, number of scheduled jobs, and skipped
jobs after scheduling completes.

## 🔌 API Reference

All responses include a `success` boolean.

### POST `/api/jobs/add`

Adds one job.

Request:

```json
{
  "id": "J1",
  "deadline": 2,
  "profit": 100
}
```

Response:

```json
{
  "success": true,
  "message": "Job J1 added"
}
```

### POST `/api/jobs/load-sample`

Loads the hardcoded sample dataset and clears previous jobs.

Response:

```json
{
  "success": true,
  "count": 8
}
```

### GET `/api/jobs`

Returns all jobs.

Response:

```json
{
  "success": true,
  "jobs": [
    { "id": "J1", "deadline": 2, "profit": 100 }
  ]
}
```

### POST `/api/schedule`

Runs the greedy scheduler.

Response:

```json
{
  "success": true,
  "jobs": [
    { "id": "J1", "deadline": 2, "profit": 100 }
  ],
  "slots": [
    { "slot": 1, "jobId": "IDLE", "profit": 0 },
    { "slot": 2, "jobId": "J1", "profit": 100 }
  ],
  "trace": [
    {
      "step": 1,
      "jobId": "J1",
      "deadline": 2,
      "profit": 100,
      "triedSlot": 2,
      "assignedSlot": 2,
      "skipped": false,
      "reason": "Placed in the latest free slot before its deadline"
    }
  ],
  "totalProfit": 100,
  "scheduledCount": 1,
  "totalJobs": 1
}
```

### DELETE `/api/jobs/reset`

Clears all jobs and schedule results.

Response:

```json
{
  "success": true
}
```

## 📊 Sample Dataset & Expected Output

Sample jobs:

| Job | Deadline | Profit |
| --- | ---: | ---: |
| J1 | 2 | 100 |
| J2 | 1 | 19 |
| J3 | 2 | 27 |
| J4 | 1 | 25 |
| J5 | 3 | 15 |
| J6 | 4 | 45 |
| J7 | 3 | 63 |
| J8 | 2 | 75 |

Sorted by profit, the greedy order is:

```text
J1, J8, J7, J6, J3, J4, J2, J5
```

Expected schedule:

| Slot | Job | Profit |
| ---: | --- | ---: |
| 1 | J8 | 75 |
| 2 | J1 | 100 |
| 3 | J7 | 63 |
| 4 | J6 | 45 |

Expected total profit:

```text
75 + 100 + 63 + 45 = 283
```

Scheduled jobs: `4 / 8`

Skipped jobs: `4`

## 🔍 Algorithm Pseudocode

```text
function schedule(jobs):
    sort jobs by descending profit
    maxDeadline = maximum deadline in jobs
    slots = array of maxDeadline empty slots

    for job in jobs:
        for slot from min(job.deadline, maxDeadline) down to 1:
            if slots[slot] is empty:
                slots[slot] = job
                mark job as assigned
                break

        if job was not assigned:
            mark job as skipped

    return slots, trace, totalProfit
```

## 🧪 Test Cases

### Test Case 1: Sample Dataset

Input:

```text
J1(2,100), J2(1,19), J3(2,27), J4(1,25),
J5(3,15), J6(4,45), J7(3,63), J8(2,75)
```

Expected:

```text
Slot 1: J8
Slot 2: J1
Slot 3: J7
Slot 4: J6
Total Profit: 283
```

### Test Case 2: All Jobs Have Deadline 1

Input:

```text
A(1,10), B(1,50), C(1,30)
```

Expected:

```text
Slot 1: B
Total Profit: 50
Skipped: A, C
```

### Test Case 3: Empty Job List

Input:

```text
No jobs
```

Expected:

```text
No slots
Total Profit: 0
Scheduled: 0 / 0
```

### Test Case 4: Loose Deadlines

Input:

```text
A(3,20), B(2,15), C(1,10)
```

Expected:

```text
Slot 1: C
Slot 2: B
Slot 3: A
Total Profit: 45
```

## 📈 Complexity Analysis Table

| Version | Sorting | Slot Lookup | Total Time | Space |
| --- | ---: | ---: | ---: | ---: |
| Naive implemented version | O(n log n) | O(n²) | O(n²) | O(n) |
| Union-Find optimized version | O(n log n) | O(n α(n)) | O(n log n) | O(n) |

## 🚀 Possible Extensions

- Union-Find optimization for `O(n log n)`
- Export schedule as PDF
- Multi-machine scheduling
- Priority queue visualization
- Dark/light theme toggle
- Drag-and-drop job editing
- CSV import and export
- Save schedule history in a database

## 👤 Author

Created as an educational greedy algorithm project.

## 📄 License: MIT

MIT License

Copyright (c) 2026

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files, to deal in the Software
without restriction, including without limitation the rights to use, copy,
modify, merge, publish, distribute, sublicense, and/or sell copies of the
Software, and to permit persons to whom the Software is furnished to do so,
subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
